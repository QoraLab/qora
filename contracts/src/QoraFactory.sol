// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {QoraVault} from "./QoraVault.sol";

/// @title QoraFactory
/// @notice Deploys one deterministic EIP-1167 vault clone per owner. The factory
///         has no admin powers over existing vaults.
contract QoraFactory is ReentrancyGuard {
    error VaultExists();
    error ZeroAddress();

    address public immutable vaultImplementation;
    uint64 public immutable inactivityPeriod;

    mapping(address owner => address vault) public vaultOf;
    mapping(address vault => bool) public isVault;

    event VaultCreated(address indexed owner, address vault);

    /// @param inactivityPeriod_ Seconds without owner activity before recovery opens.
    constructor(uint64 inactivityPeriod_) {
        inactivityPeriod = inactivityPeriod_;
        vaultImplementation = address(new QoraVault(address(this), inactivityPeriod_));
    }

    /// @notice Deploys the caller's vault. One vault per owner, CREATE2 salt = owner.
    function createVault(
        bytes32 opsRoot,
        bytes32 voucherRoot,
        bytes32 pubSeed,
        bytes32 voucherPubSeed,
        address recovery
    ) external nonReentrant returns (address vault) {
        if (vaultOf[msg.sender] != address(0)) revert VaultExists();
        if (recovery == address(0)) revert ZeroAddress();

        vault = Clones.cloneDeterministic(vaultImplementation, bytes32(uint256(uint160(msg.sender))));
        vaultOf[msg.sender] = vault;
        isVault[vault] = true;

        QoraVault(vault).initialize(msg.sender, opsRoot, voucherRoot, pubSeed, voucherPubSeed, recovery);

        emit VaultCreated(msg.sender, vault);
    }
}
