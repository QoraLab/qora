// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console2} from "forge-std/Script.sol";

import {QoraFactory} from "../src/QoraFactory.sol";

/// @notice Deploys the Qora factory on BNB Smart Chain mainnet.
/// @dev The factory deploys its vault implementation in the constructor.
///      Reads DEPLOYER_PRIVATE_KEY from the environment; never commit it.
contract DeployMainnet is Script {
    function run() external {
        uint256 privateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(privateKey);

        vm.startBroadcast(privateKey);
        QoraFactory factory = new QoraFactory(180 days);
        vm.stopBroadcast();

        console2.log("chainId", block.chainid);
        console2.log("deployer", deployer);
        console2.log("factory", address(factory));
        console2.log("vaultImplementation", factory.vaultImplementation());
        console2.log("inactivityPeriod", factory.inactivityPeriod());
    }
}
