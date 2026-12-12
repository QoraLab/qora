// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {QoraFactory} from "../src/QoraFactory.sol";
import {QoraReceipt} from "../src/QoraReceipt.sol";
import {QoraVault} from "../src/QoraVault.sol";
import {WotsVerifier} from "../src/WotsVerifier.sol";
import {FeeToken, FixedMetadataToken, ReentrantToken} from "./mocks/Tokens.sol";

contract QoraVaultTest is Test {
    string private constant VECTORS = "../packages/sdk/test/vectors/vectors.json";

    address private constant VAULT = 0x00000000000000000000000000000000000000AA;
    address private constant TOKEN = 0x55d398326f99059fF775485246999027B3197955;
    address private constant TO = 0x00000000000000000000000000000000000000bb;
    address private constant RECOVERY = 0x00000000000000000000000000000000000000cc;
    address private constant OWNER = address(0xA11CE);
    address private constant OTHER = address(0xB0B);
    uint64 private constant INACTIVITY = 180 days;
    uint256 private constant DEPOSIT = 1_000e18;
    uint256 private constant AMOUNT = 250e18;
    uint64 private constant EXPIRY = 2_000_000_000;

    string private json;
    QoraVault private vault;
    QoraFactory private factory;
    bytes32 private opsRoot;
    bytes32 private voucherRoot;
    bytes32 private pubSeed;
    bytes32 private voucherPubSeed;

    function setUp() public {
        vm.chainId(97);
        vm.warp(1_700_000_000);
        json = vm.readFile(VECTORS);

        opsRoot = vm.parseJsonBytes32(json, ".ops.root");
        voucherRoot = vm.parseJsonBytes32(json, ".vouchers.root");
        pubSeed = vm.parseJsonBytes32(json, ".ops.pubSeed");
        voucherPubSeed = vm.parseJsonBytes32(json, ".vouchers.pubSeed");

        factory = new QoraFactory(INACTIVITY);
        QoraVault implementation = new QoraVault(address(factory), INACTIVITY);
        vm.etch(VAULT, address(implementation).code);

        vault = QoraVault(VAULT);
        vault.initialize(OWNER, opsRoot, voucherRoot, pubSeed, voucherPubSeed, address(0xDDD));

        FixedMetadataToken tokenImplementation = new FixedMetadataToken();
        vm.etch(TOKEN, address(tokenImplementation).code);
        FixedMetadataToken(TOKEN).mint(OWNER, DEPOSIT);
    }

    function _signature(uint256 index) private view returns (WotsVerifier.Signature memory signature) {
        string memory base = string.concat(".actions[", vm.toString(index), "].signature");
        bytes32[] memory wots = vm.parseJsonBytes32Array(json, string.concat(base, ".wots"));
        require(wots.length == 67, "wots length");
        for (uint256 i; i < 67; ++i) signature.wots[i] = wots[i];
        signature.authPath = vm.parseJsonBytes32Array(json, string.concat(base, ".authPath"));
    }

    function _voucherSignature(uint256 index) private view returns (WotsVerifier.Signature memory signature) {
        string memory base = string.concat(".voucherSignatures[", vm.toString(index), "].signature");
        bytes32[] memory wots = vm.parseJsonBytes32Array(json, string.concat(base, ".wots"));
        require(wots.length == 67, "wots length");
        for (uint256 i; i < 67; ++i) signature.wots[i] = wots[i];
        signature.authPath = vm.parseJsonBytes32Array(json, string.concat(base, ".authPath"));
    }

    function _voucher(uint256 leaf) private pure returns (QoraVault.Voucher memory) {
        return QoraVault.Voucher({token: TOKEN, recipient: TO, amount: 5e18, expiry: EXPIRY, leaf: uint32(leaf)});
    }

    function _deposit(uint256 amount) private {
        vm.startPrank(OWNER);
        IERC20(TOKEN).approve(VAULT, amount);
        vault.deposit(TOKEN, amount);
        vm.stopPrank();
    }

    function testVaultFlow() public {
        _deposit(DEPOSIT);

        address receipt = vault.receiptOf(TOKEN);
        assertTrue(receipt != address(0), "receipt not deployed");
        assertEq(vault.balanceOf(TOKEN), DEPOSIT);
        assertEq(QoraReceipt(receipt).totalSupply(), DEPOSIT);
        assertEq(QoraReceipt(receipt).balanceOf(OWNER), DEPOSIT);
        assertEq(vault.nextLeaf(), 0);

        vm.startPrank(OWNER);
        vault.withdraw(TOKEN, AMOUNT, _signature(0));
        vault.send(TOKEN, TO, AMOUNT, _signature(1));
        vault.fundVouchers(TOKEN, AMOUNT, EXPIRY, _signature(2));
        vault.setRecovery(RECOVERY, _signature(3));
        vm.stopPrank();

        assertEq(vault.balanceOf(TOKEN), 500e18);
        assertEq(vault.voucherBudget(TOKEN), 250e18);
        assertEq(QoraReceipt(receipt).totalSupply(), 250e18);
        assertEq(QoraReceipt(receipt).balanceOf(OWNER), 250e18);
        assertEq(IERC20(TOKEN).balanceOf(OWNER), 250e18);
        assertEq(IERC20(TOKEN).balanceOf(TO), 250e18);
        assertEq(vault.recovery(), RECOVERY);
        assertEq(vault.nextLeaf(), 4);

        vm.prank(OTHER);
        vault.claimVoucher(_voucher(0), _voucherSignature(0));

        assertEq(IERC20(TOKEN).balanceOf(TO), 255e18);
        assertEq(vault.voucherBudget(TOKEN), 245e18);
        assertEq(vault.balanceOf(TOKEN), 495e18);
        assertEq(QoraReceipt(receipt).totalSupply(), 250e18);
        assertEq(vault.balanceOf(TOKEN), QoraReceipt(receipt).totalSupply() + vault.voucherBudget(TOKEN));

        vm.prank(OTHER);
        vm.expectRevert(QoraVault.VoucherAlreadyClaimed.selector);
        vault.claimVoucher(_voucher(0), _voucherSignature(0));

        vm.warp(uint256(EXPIRY) + 1);
        vm.prank(OTHER);
        vm.expectRevert(QoraVault.VoucherExpired.selector);
        vault.claimVoucher(_voucher(1), _voucherSignature(1));

        vm.prank(OWNER);
        vault.rekey(opsRoot, voucherRoot, pubSeed, voucherPubSeed, _signature(4));

        assertEq(vault.generation(), 1);
        assertEq(vault.nextLeaf(), 0);
        assertEq(vault.voucherGeneration(), 0x80000001);
        assertEq(vault.opsRoot(), opsRoot);
        assertEq(vault.voucherRoot(), voucherRoot);

        uint256 recoveryAt = uint256(vault.lastActivity()) + INACTIVITY + 1;
        vm.warp(recoveryAt);

        address[] memory tokens = new address[](1);
        tokens[0] = TOKEN;

        vm.prank(OTHER);
        vault.recover(tokens);

        assertEq(IERC20(TOKEN).balanceOf(VAULT), 0);
        assertEq(IERC20(TOKEN).balanceOf(RECOVERY), 495e18);
        assertEq(QoraReceipt(receipt).totalSupply(), 0);
        assertEq(vault.voucherBudget(TOKEN), 0);
    }

    function testLeafReuseRejected() public {
        _deposit(DEPOSIT);

        vm.startPrank(OWNER);
        vault.withdraw(TOKEN, AMOUNT, _signature(0));
        vm.expectRevert(QoraVault.InvalidSignature.selector);
        vault.withdraw(TOKEN, 1e18, _signature(0));
        vm.stopPrank();
    }

    function testChainReplayRejected() public {
        _deposit(DEPOSIT);

        vm.chainId(56);
        vm.prank(OWNER);
        vm.expectRevert(QoraVault.InvalidSignature.selector);
        vault.withdraw(TOKEN, AMOUNT, _signature(0));
        vm.chainId(97);
    }

    function testCrossVaultReplayRejected() public {
        QoraFactory otherFactory = new QoraFactory(INACTIVITY);
        vm.prank(OWNER);
        address otherVault = otherFactory.createVault(opsRoot, voucherRoot, pubSeed, voucherPubSeed, OWNER);

        vm.startPrank(OWNER);
        IERC20(TOKEN).approve(otherVault, DEPOSIT);
        QoraVault(otherVault).deposit(TOKEN, DEPOSIT);

        vm.expectRevert(QoraVault.InvalidSignature.selector);
        QoraVault(otherVault).withdraw(TOKEN, AMOUNT, _signature(0));
        vm.stopPrank();
    }

    function testVoucherBudgetExceeded() public {
        vm.prank(OTHER);
        vm.expectRevert(QoraVault.VoucherBudgetExceeded.selector);
        vault.claimVoucher(_voucher(0), _voucherSignature(0));
    }

    function testRecoverBeforeInactivityReverts() public {
        _deposit(DEPOSIT);

        address[] memory tokens = new address[](1);
        tokens[0] = TOKEN;

        vm.expectRevert(QoraVault.InactivityNotReached.selector);
        vault.recover(tokens);
    }

    function testNoKeysLeftAt1024() public {
        _deposit(DEPOSIT);

        // Slot 7 packs generation (0), nextLeaf (4), voucherGeneration (8),
        // lastActivity (12) and deployBlock (20).
        uint256 word = uint256(vm.load(VAULT, bytes32(uint256(7))));
        word = (word & ~(uint256(0xffffffff) << 32)) | (uint256(1024) << 32);
        vm.store(VAULT, bytes32(uint256(7)), bytes32(word));

        assertEq(vault.nextLeaf(), 1024);

        vm.prank(OWNER);
        vm.expectRevert(QoraVault.NoKeysLeft.selector);
        vault.withdraw(TOKEN, 1e18, _signature(0));
    }

    function testFeeOnTransferDeposit() public {
        QoraFactory feeFactory = new QoraFactory(INACTIVITY);
        vm.prank(OWNER);
        address feeVault = feeFactory.createVault(
            bytes32(uint256(1)), bytes32(uint256(2)), bytes32(uint256(3)), bytes32(uint256(4)), OWNER
        );

        FeeToken fee = new FeeToken();
        fee.mint(OWNER, DEPOSIT);

        vm.startPrank(OWNER);
        fee.approve(feeVault, DEPOSIT);
        QoraVault(feeVault).deposit(address(fee), DEPOSIT);
        vm.stopPrank();

        address receipt = QoraVault(feeVault).receiptOf(address(fee));
        assertEq(fee.balanceOf(feeVault), 990e18);
        assertEq(QoraReceipt(receipt).totalSupply(), 990e18);
        assertEq(QoraVault(feeVault).balanceOf(address(fee)), 990e18);
    }

    function testReentrantTokenBlocked() public {
        QoraFactory reentrantFactory = new QoraFactory(INACTIVITY);
        vm.prank(OWNER);
        address reentrantVault = reentrantFactory.createVault(
            bytes32(uint256(1)), bytes32(uint256(2)), bytes32(uint256(3)), bytes32(uint256(4)), OWNER
        );

        ReentrantToken token = new ReentrantToken();
        token.mint(OWNER, DEPOSIT);

        vm.startPrank(OWNER);
        token.approve(reentrantVault, DEPOSIT);
        QoraVault(reentrantVault).deposit(address(token), DEPOSIT);
        vm.stopPrank();

        address[] memory tokens = new address[](1);
        tokens[0] = address(token);
        token.setAttack(reentrantVault, abi.encodeCall(QoraVault.recover, (tokens)));

        vm.warp(uint256(QoraVault(reentrantVault).lastActivity()) + INACTIVITY + 1);

        vm.expectRevert(bytes("reentry blocked"));
        QoraVault(reentrantVault).recover(tokens);
    }
}
