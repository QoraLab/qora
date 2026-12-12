// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Initializable} from "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {QoraReceipt} from "./QoraReceipt.sol";
import {WotsVerifier} from "./WotsVerifier.sol";

/// @title QoraVault
/// @notice One user's vault. Every outbound action needs the owner wallet and a
///         one-time WOTS+ signature verified against `opsRoot`.
contract QoraVault is Initializable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    error NotOwner();
    error ZeroAddress();
    error ZeroAmount();
    error UnsupportedToken();
    error NoKeysLeft();
    error InvalidSignature();
    error InsufficientReceipt();
    error VoucherAlreadyClaimed();
    error VoucherExpired();
    error VoucherBudgetExceeded();
    error InactivityNotReached();

    /// @notice A ColdNote voucher. The code and ABI keep the `voucher` name.
    struct Voucher {
        address token;
        address recipient;
        uint256 amount;
        uint64 expiry;
        uint32 leaf;
    }

    bytes32 private constant ACTION_TAG = keccak256("QORA/ACTION/V1");
    bytes32 private constant VOUCHER_TAG = keccak256("QORA/VOUCHER/V1");
    uint32 private constant VOUCHER_GENERATION_FLAG = 0x80000000;
    uint32 private constant TREE_SIZE = 1024;

    uint8 private constant ACTION_WITHDRAW = 1;
    uint8 private constant ACTION_SEND = 2;
    uint8 private constant ACTION_FUND_VOUCHERS = 3;
    uint8 private constant ACTION_REKEY = 4;
    uint8 private constant ACTION_SET_RECOVERY = 5;

    address public owner;
    address public recovery;
    bytes32 public opsRoot;
    bytes32 public voucherRoot;
    bytes32 public pubSeed;
    bytes32 public voucherPubSeed;
    uint32 public generation;
    uint32 public nextLeaf;
    uint32 public voucherGeneration;
    uint64 public lastActivity;
    uint64 public deployBlock;

    address public immutable factory;
    uint64 public immutable inactivityPeriod;

    mapping(address token => uint256 amount) public voucherBudget;
    mapping(address token => address receipt) public receiptOf;
    mapping(uint32 generation => mapping(uint256 word => uint256 bits)) private _claimed;

    event Deposited(address indexed token, uint256 amount);
    event Withdrawn(address indexed token, address indexed to, uint256 amount, uint8 action, uint32 leaf);
    event VouchersFunded(address indexed token, uint256 amount, uint64 expiry, uint32 leaf);
    event VoucherClaimed(address indexed token, address indexed recipient, uint256 amount, uint32 leaf);
    event Rekeyed(uint32 generation, uint32 leaf);
    event RecoverySet(address indexed recovery, uint32 leaf);
    event Recovered(address indexed to, address indexed caller);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /// @param factory_ The factory that deployed this implementation.
    /// @param inactivityPeriod_ Seconds of inactivity before recovery opens.
    constructor(address factory_, uint64 inactivityPeriod_) {
        if (factory_ == address(0)) revert ZeroAddress();
        factory = factory_;
        inactivityPeriod = inactivityPeriod_;
        _disableInitializers();
    }

    /// @notice Sets up a clone. Callable once, by the factory.
    function initialize(
        address owner_,
        bytes32 opsRoot_,
        bytes32 voucherRoot_,
        bytes32 pubSeed_,
        bytes32 voucherPubSeed_,
        address recovery_
    ) external initializer {
        if (owner_ == address(0) || recovery_ == address(0)) revert ZeroAddress();

        owner = owner_;
        recovery = recovery_;
        opsRoot = opsRoot_;
        voucherRoot = voucherRoot_;
        pubSeed = pubSeed_;
        voucherPubSeed = voucherPubSeed_;
        generation = 0;
        nextLeaf = 0;
        voucherGeneration = VOUCHER_GENERATION_FLAG;
        lastActivity = uint64(block.timestamp);
        deployBlock = uint64(block.number);
    }

    /// @notice Deposits a BEP-20 token and mints a non-transferable receipt.
    /// @dev Balance-delta accounting: fee-on-transfer tokens credit only what arrives.
    function deposit(address token, uint256 amount) external onlyOwner nonReentrant {
        if (token == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        IERC20 erc20 = IERC20(token);
        uint256 before = erc20.balanceOf(address(this));
        erc20.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = erc20.balanceOf(address(this)) - before;
        if (received == 0) revert UnsupportedToken();

        lastActivity = uint64(block.timestamp);
        _receiptFor(token).mint(msg.sender, received);

        emit Deposited(token, received);
    }

    /// @notice Withdraws to the owner. Action 1.
    function withdraw(address token, uint256 amount, WotsVerifier.Signature calldata signature)
        external
        onlyOwner
        nonReentrant
    {
        if (token == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        uint32 leaf = _verifyAction(ACTION_WITHDRAW, token, address(0), amount, bytes32(0), signature);
        lastActivity = uint64(block.timestamp);
        _burnReceipt(token, amount);
        IERC20(token).safeTransfer(owner, amount);

        emit Withdrawn(token, owner, amount, ACTION_WITHDRAW, leaf);
    }

    /// @notice Sends to another address. Action 2.
    function send(address token, address to, uint256 amount, WotsVerifier.Signature calldata signature)
        external
        onlyOwner
        nonReentrant
    {
        if (token == address(0) || to == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        uint32 leaf = _verifyAction(ACTION_SEND, token, to, amount, bytes32(0), signature);
        lastActivity = uint64(block.timestamp);
        _burnReceipt(token, amount);
        IERC20(token).safeTransfer(to, amount);

        emit Withdrawn(token, to, amount, ACTION_SEND, leaf);
    }

    /// @notice Sets aside a ColdNote budget. Action 3; the expiry is bound in `extra`.
    function fundVouchers(address token, uint256 amount, uint64 expiry, WotsVerifier.Signature calldata signature)
        external
        onlyOwner
        nonReentrant
    {
        if (token == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        if (expiry <= block.timestamp) revert VoucherExpired();

        bytes32 extra = bytes32(uint256(expiry));
        uint32 leaf = _verifyAction(ACTION_FUND_VOUCHERS, token, address(0), amount, extra, signature);

        lastActivity = uint64(block.timestamp);
        _burnReceipt(token, amount);
        voucherBudget[token] += amount;

        emit VouchersFunded(token, amount, expiry, leaf);
    }

    /// @notice Claims a ColdNote. Anyone may submit a valid voucher signature.
    function claimVoucher(Voucher calldata voucher, WotsVerifier.Signature calldata signature) external nonReentrant {
        if (voucher.token == address(0) || voucher.recipient == address(0)) revert ZeroAddress();
        if (voucher.amount == 0) revert ZeroAmount();
        if (voucher.leaf >= TREE_SIZE) revert InvalidSignature();
        if (voucher.expiry < block.timestamp) revert VoucherExpired();
        if (_isClaimed(voucher.leaf)) revert VoucherAlreadyClaimed();

        bytes32 digest = keccak256(
            abi.encode(
                VOUCHER_TAG,
                block.chainid,
                address(this),
                voucherGeneration,
                voucher.leaf,
                voucher.token,
                voucher.recipient,
                voucher.amount,
                voucher.expiry
            )
        );

        if (
            WotsVerifier.rootFromSignature(digest, signature, voucherPubSeed, voucherGeneration, voucher.leaf)
                != voucherRoot
        ) revert InvalidSignature();

        if (voucherBudget[voucher.token] < voucher.amount) revert VoucherBudgetExceeded();

        _setClaimed(voucher.leaf);
        voucherBudget[voucher.token] -= voucher.amount;
        IERC20(voucher.token).safeTransfer(voucher.recipient, voucher.amount);

        emit VoucherClaimed(voucher.token, voucher.recipient, voucher.amount, voucher.leaf);
    }

    /// @notice Changes the recovery address. Action 5.
    function setRecovery(address newRecovery, WotsVerifier.Signature calldata signature)
        external
        onlyOwner
        nonReentrant
    {
        if (newRecovery == address(0)) revert ZeroAddress();

        uint32 leaf = _verifyAction(ACTION_SET_RECOVERY, address(0), newRecovery, 0, bytes32(0), signature);
        recovery = newRecovery;
        lastActivity = uint64(block.timestamp);

        emit RecoverySet(newRecovery, leaf);
    }

    /// @notice Installs a new key tree. Action 4; the extra binds every new value.
    function rekey(
        bytes32 newOpsRoot,
        bytes32 newVoucherRoot,
        bytes32 newPubSeed,
        bytes32 newVoucherPubSeed,
        WotsVerifier.Signature calldata signature
    ) external onlyOwner nonReentrant {
        bytes32 extra = keccak256(abi.encode(newOpsRoot, newVoucherRoot, newPubSeed, newVoucherPubSeed));
        uint32 usedLeaf = _verifyAction(ACTION_REKEY, address(0), address(0), 0, extra, signature);

        opsRoot = newOpsRoot;
        voucherRoot = newVoucherRoot;
        pubSeed = newPubSeed;
        voucherPubSeed = newVoucherPubSeed;
        generation += 1;
        voucherGeneration += 1;
        nextLeaf = 0;
        lastActivity = uint64(block.timestamp);

        emit Rekeyed(generation, usedLeaf);
    }

    /// @notice Sweeps every listed token to the fixed recovery address after inactivity.
    function recover(address[] calldata tokens) external nonReentrant {
        if (block.timestamp < uint256(lastActivity) + inactivityPeriod) revert InactivityNotReached();
        if (recovery == address(0)) revert ZeroAddress();

        for (uint256 i; i < tokens.length; ++i) {
            address token = tokens[i];
            uint256 balance = IERC20(token).balanceOf(address(this));
            voucherBudget[token] = 0;
            _burnAllReceipt(token);
            if (balance > 0) IERC20(token).safeTransfer(recovery, balance);
        }

        emit Recovered(recovery, msg.sender);
    }

    /// @notice Vault balance of a token.
    function balanceOf(address token) external view returns (uint256) {
        return IERC20(token).balanceOf(address(this));
    }

    function _verifyAction(
        uint8 action,
        address token,
        address to,
        uint256 amount,
        bytes32 extra,
        WotsVerifier.Signature calldata signature
    ) private returns (uint32 leaf) {
        leaf = nextLeaf;
        if (leaf >= TREE_SIZE) revert NoKeysLeft();

        bytes32 digest = keccak256(
            abi.encode(ACTION_TAG, block.chainid, address(this), generation, leaf, action, token, to, amount, extra)
        );
        if (WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf) != opsRoot) {
            revert InvalidSignature();
        }

        nextLeaf = leaf + 1;
    }

    function _receiptFor(address token) private returns (QoraReceipt receipt) {
        address existing = receiptOf[token];
        if (existing != address(0)) return QoraReceipt(existing);

        (string memory name, string memory symbol, uint8 decimals) = _metadata(token);
        receipt =
            new QoraReceipt(token, string.concat("Qora ", name), string.concat("q", symbol), decimals, address(this));
        receiptOf[token] = address(receipt);
    }

    function _metadata(address token) private view returns (string memory name, string memory symbol, uint8 decimals) {
        name = "Token";
        symbol = "TOKEN";
        decimals = 18;

        try IERC20Metadata(token).name() returns (string memory value) {
            if (bytes(value).length > 0) name = value;
        } catch {}
        try IERC20Metadata(token).symbol() returns (string memory value) {
            if (bytes(value).length > 0) symbol = value;
        } catch {}
        try IERC20Metadata(token).decimals() returns (uint8 value) {
            decimals = value;
        } catch {}
    }

    function _burnReceipt(address token, uint256 amount) private {
        address receipt = receiptOf[token];
        if (receipt == address(0)) revert InsufficientReceipt();

        QoraReceipt token_ = QoraReceipt(receipt);
        if (token_.balanceOf(owner) < amount) revert InsufficientReceipt();
        token_.burn(owner, amount);
    }

    function _burnAllReceipt(address token) private {
        address receipt = receiptOf[token];
        if (receipt == address(0)) return;

        QoraReceipt token_ = QoraReceipt(receipt);
        uint256 balance = token_.balanceOf(owner);
        if (balance > 0) token_.burn(owner, balance);
    }

    function _isClaimed(uint32 leaf) private view returns (bool) {
        uint256 word = leaf >> 8;
        uint256 bit = 1 << (leaf & 0xff);
        return _claimed[voucherGeneration][word] & bit != 0;
    }

    function _setClaimed(uint32 leaf) private {
        uint256 word = leaf >> 8;
        uint256 bit = 1 << (leaf & 0xff);
        _claimed[voucherGeneration][word] |= bit;
    }
}
