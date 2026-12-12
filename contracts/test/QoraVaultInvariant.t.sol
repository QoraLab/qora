// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";

import {QoraFactory} from "../src/QoraFactory.sol";
import {QoraReceipt} from "../src/QoraReceipt.sol";
import {QoraVault} from "../src/QoraVault.sol";
import {MockERC20} from "./mocks/Tokens.sol";

contract VaultHandler is Test {
    QoraVault public immutable vault;
    MockERC20 public immutable token;

    constructor(QoraFactory factory, MockERC20 token_) {
        token = token_;
        vault = QoraVault(
            factory.createVault(
                bytes32(uint256(1)), bytes32(uint256(2)), bytes32(uint256(3)), bytes32(uint256(4)), address(this)
            )
        );
    }

    function deposit(uint256 amount) external {
        amount = bound(amount, 1, 1e24);
        token.mint(address(this), amount);
        token.approve(address(vault), amount);
        vault.deposit(address(token), amount);
    }

    function checkInvariant() external view {
        address receipt = vault.receiptOf(address(token));
        uint256 supply = receipt == address(0) ? 0 : QoraReceipt(receipt).totalSupply();
        require(
            token.balanceOf(address(vault)) >= supply + vault.voucherBudget(address(token)),
            "balance below receipts plus budget"
        );
    }
}

contract QoraVaultInvariantTest is Test {
    VaultHandler private handler;

    function setUp() public {
        QoraFactory factory = new QoraFactory(180 days);
        MockERC20 token = new MockERC20("Mock Token", "MOCK", 18);
        handler = new VaultHandler(factory, token);
        targetContract(address(handler));
    }

    function invariant_balanceCoversReceipts() public view {
        handler.checkInvariant();
    }
}
