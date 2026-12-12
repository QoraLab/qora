// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console2} from "forge-std/Script.sol";

import {QoraFactory} from "../src/QoraFactory.sol";
import {FeeToken, MockERC20} from "../test/mocks/Tokens.sol";

/// @notice Deploys the Qora factory and the BSC testnet mock tokens.
/// @dev Reads DEPLOYER_PRIVATE_KEY from the environment. Testnet only.
contract Deploy is Script {
    function run() external {
        uint256 privateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(privateKey);

        vm.txGasPrice(1 gwei);
        vm.startBroadcast(privateKey);

        QoraFactory factory = new QoraFactory(180 days);
        MockERC20 tUSDT = new MockERC20("Test Tether USD", "tUSDT", 18);
        MockERC20 tUSDC = new MockERC20("Test USD Coin", "tUSDC", 18);
        FeeToken tFEE = new FeeToken();

        tUSDT.mint(deployer, 1_000_000e18);
        tUSDC.mint(deployer, 1_000_000e18);
        tFEE.mint(deployer, 1_000_000e18);

        vm.stopBroadcast();

        console2.log("deployer", deployer);
        console2.log("factory", address(factory));
        console2.log("vaultImplementation", factory.vaultImplementation());
        console2.log("tUSDT", address(tUSDT));
        console2.log("tUSDC", address(tUSDC));
        console2.log("tFEE", address(tFEE));
    }
}
