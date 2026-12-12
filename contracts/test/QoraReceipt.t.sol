// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";

import {QoraReceipt} from "../src/QoraReceipt.sol";
import {MockERC20} from "./mocks/Tokens.sol";

contract QoraReceiptTest is Test {
    address private constant ALICE = address(0xA11CE);
    address private constant BOB = address(0xB0B);

    QoraReceipt private receipt;
    MockERC20 private token;

    function setUp() public {
        token = new MockERC20("Mock Token", "MOCK", 18);
        receipt = new QoraReceipt(address(token), "Qora Mock Token", "qMOCK", 18, address(this));
    }

    function testMetadata() public view {
        assertEq(receipt.name(), "Qora Mock Token");
        assertEq(receipt.symbol(), "qMOCK");
        assertEq(receipt.decimals(), 18);
        assertEq(receipt.vault(), address(this));
        assertEq(receipt.underlying(), address(token));
    }

    function testMintAndBurnOnlyVault() public {
        receipt.mint(ALICE, 100);
        assertEq(receipt.balanceOf(ALICE), 100);
        assertEq(receipt.totalSupply(), 100);

        receipt.burn(ALICE, 40);
        assertEq(receipt.balanceOf(ALICE), 60);
        assertEq(receipt.totalSupply(), 60);

        vm.prank(BOB);
        vm.expectRevert(QoraReceipt.NotVault.selector);
        receipt.mint(BOB, 1);

        vm.prank(BOB);
        vm.expectRevert(QoraReceipt.NotVault.selector);
        receipt.burn(ALICE, 1);
    }

    function testNonTransferable() public {
        receipt.mint(ALICE, 100);

        vm.startPrank(ALICE);
        vm.expectRevert(QoraReceipt.NonTransferable.selector);
        receipt.transfer(BOB, 1);

        vm.expectRevert(QoraReceipt.NonTransferable.selector);
        receipt.approve(BOB, 1);

        vm.expectRevert(QoraReceipt.NonTransferable.selector);
        receipt.transferFrom(ALICE, BOB, 1);
        vm.stopPrank();

        assertEq(receipt.allowance(ALICE, BOB), 0);
        assertEq(receipt.balanceOf(ALICE), 100);
    }
}
