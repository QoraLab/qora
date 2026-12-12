// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";

import {QoraFactory} from "../src/QoraFactory.sol";
import {QoraVault} from "../src/QoraVault.sol";

contract QoraFactoryTest is Test {
    uint64 private constant INACTIVITY = 180 days;
    address private constant OWNER = address(0xA11CE);
    address private constant OTHER = address(0xB0B);
    address private constant RECOVERY = address(0xCC);

    QoraFactory private factory;

    function setUp() public {
        factory = new QoraFactory(INACTIVITY);
    }

    function _create(address owner_) private returns (address vault) {
        vm.prank(owner_);
        vault = factory.createVault(
            bytes32(uint256(1)), bytes32(uint256(2)), bytes32(uint256(3)), bytes32(uint256(4)), RECOVERY
        );
    }

    function testCreateVault() public {
        address vault = _create(OWNER);

        assertTrue(vault != address(0));
        assertEq(factory.vaultOf(OWNER), vault);
        assertTrue(factory.isVault(vault));
        assertEq(factory.vaultImplementation(), factory.vaultImplementation());
        assertTrue(factory.vaultImplementation() != address(0));

        QoraVault clone = QoraVault(vault);
        assertEq(clone.owner(), OWNER);
        assertEq(clone.factory(), address(factory));
        assertEq(clone.recovery(), RECOVERY);
        assertEq(clone.opsRoot(), bytes32(uint256(1)));
        assertEq(clone.voucherRoot(), bytes32(uint256(2)));
        assertEq(clone.pubSeed(), bytes32(uint256(3)));
        assertEq(clone.voucherPubSeed(), bytes32(uint256(4)));
        assertEq(clone.generation(), 0);
        assertEq(clone.nextLeaf(), 0);
        assertEq(clone.voucherGeneration(), 0x80000000);
        assertEq(clone.inactivityPeriod(), INACTIVITY);
        assertEq(clone.deployBlock(), block.number);
    }

    function testOneVaultPerOwner() public {
        _create(OWNER);

        vm.prank(OWNER);
        vm.expectRevert(QoraFactory.VaultExists.selector);
        factory.createVault(
            bytes32(uint256(1)), bytes32(uint256(2)), bytes32(uint256(3)), bytes32(uint256(4)), RECOVERY
        );
    }

    function testTwoOwnersGetDifferentVaults() public {
        address first = _create(OWNER);
        address second = _create(OTHER);

        assertTrue(first != second);
        assertEq(factory.vaultOf(OWNER), first);
        assertEq(factory.vaultOf(OTHER), second);
    }

    function testRejectsZeroRecovery() public {
        vm.prank(OWNER);
        vm.expectRevert(QoraFactory.ZeroAddress.selector);
        factory.createVault(
            bytes32(uint256(1)), bytes32(uint256(2)), bytes32(uint256(3)), bytes32(uint256(4)), address(0)
        );
    }
}
