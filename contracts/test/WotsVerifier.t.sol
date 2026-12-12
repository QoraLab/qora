// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";

import {WotsVerifier} from "../src/WotsVerifier.sol";

contract WotsHarness {
    function verify(
        bytes32 digest,
        WotsVerifier.Signature calldata signature,
        bytes32 pubSeed,
        uint32 generation,
        uint32 leaf
    ) external pure returns (bytes32) {
        return WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf);
    }
}

/// @notice Cross-language tests: the SDK writes the vectors, Solidity verifies them.
contract WotsVerifierTest is Test {
    string private constant VECTORS = "../packages/sdk/test/vectors/vectors.json";

    string private json;

    function setUp() public {
        json = vm.readFile(VECTORS);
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

    function testActionVectors() public view {
        bytes32 opsRoot = vm.parseJsonBytes32(json, ".ops.root");
        bytes32 pubSeed = vm.parseJsonBytes32(json, ".ops.pubSeed");
        uint32 generation = uint32(vm.parseJsonUint(json, ".ops.generation"));

        for (uint256 i; i < 5; ++i) {
            string memory base = string.concat(".actions[", vm.toString(i), "]");
            bytes32 digest = vm.parseJsonBytes32(json, string.concat(base, ".digest"));
            uint32 leaf = uint32(vm.parseJsonUint(json, string.concat(base, ".leaf")));
            WotsVerifier.Signature memory signature = _signature(i);

            assertEq(
                WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf), opsRoot, "action root"
            );
        }
    }

    function testVoucherVectors() public view {
        bytes32 voucherRoot = vm.parseJsonBytes32(json, ".vouchers.root");
        bytes32 pubSeed = vm.parseJsonBytes32(json, ".vouchers.pubSeed");
        uint32 generation = uint32(vm.parseJsonUint(json, ".vouchers.generation"));

        for (uint256 i; i < 2; ++i) {
            string memory base = string.concat(".voucherSignatures[", vm.toString(i), "]");
            bytes32 digest = vm.parseJsonBytes32(json, string.concat(base, ".digest"));
            uint32 leaf = uint32(vm.parseJsonUint(json, string.concat(base, ".leaf")));
            WotsVerifier.Signature memory signature = _voucherSignature(i);

            assertEq(
                WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf),
                voucherRoot,
                "voucher root"
            );
        }
    }

    function testTamperedVectorsFail() public view {
        bytes32 opsRoot = vm.parseJsonBytes32(json, ".ops.root");
        bytes32 pubSeed = vm.parseJsonBytes32(json, ".ops.pubSeed");
        uint32 generation = uint32(vm.parseJsonUint(json, ".ops.generation"));

        for (uint256 i; i < 3; ++i) {
            string memory base = string.concat(".tampered[", vm.toString(i), "]");
            uint256 fromAction = vm.parseJsonUint(json, string.concat(base, ".fromAction"));
            bytes32 digest = vm.parseJsonBytes32(json, string.concat(base, ".digest"));
            uint32 leaf = uint32(vm.parseJsonUint(json, string.concat(base, ".leaf")));
            WotsVerifier.Signature memory signature = _signature(fromAction);

            assertTrue(
                WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf) != opsRoot,
                "tampered signature accepted"
            );
        }
    }

    function testRejectsMalformedAuthPath() public {
        WotsHarness harness = new WotsHarness();
        WotsVerifier.Signature memory signature;
        bytes32[] memory path = new bytes32[](9);
        signature.authPath = path;

        vm.expectRevert(WotsVerifier.InvalidSignatureLength.selector);
        harness.verify(bytes32(0), signature, bytes32(0), 0, 0);
    }

    function testRejectsLeafOutOfRange() public {
        WotsHarness harness = new WotsHarness();
        WotsVerifier.Signature memory signature;
        bytes32[] memory path = new bytes32[](10);
        signature.authPath = path;

        vm.expectRevert(WotsVerifier.LeafOutOfRange.selector);
        harness.verify(bytes32(0), signature, bytes32(0), 0, 1024);
    }

    function testVerificationGas() public {
        bytes32 opsRoot = vm.parseJsonBytes32(json, ".ops.root");
        bytes32 pubSeed = vm.parseJsonBytes32(json, ".ops.pubSeed");
        uint32 generation = uint32(vm.parseJsonUint(json, ".ops.generation"));
        bytes32 digest = vm.parseJsonBytes32(json, ".actions[0].digest");
        uint32 leaf = uint32(vm.parseJsonUint(json, ".actions[0].leaf"));
        WotsVerifier.Signature memory signature = _signature(0);

        uint256 before = gasleft();
        bytes32 root = WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf);
        uint256 used = before - gasleft();

        assertEq(root, opsRoot);
        assertLt(used, 350_000, "verification gas above target");
        emit log_named_uint("verification gas", used);
    }

    function testFuzzFlippedChainByte(uint8 chainIndex, uint8 bit) public view {
        chainIndex = uint8(bound(chainIndex, 0, 66));
        bit = uint8(bound(bit, 0, 255));

        bytes32 opsRoot = vm.parseJsonBytes32(json, ".ops.root");
        bytes32 pubSeed = vm.parseJsonBytes32(json, ".ops.pubSeed");
        uint32 generation = uint32(vm.parseJsonUint(json, ".ops.generation"));
        bytes32 digest = vm.parseJsonBytes32(json, ".actions[0].digest");
        uint32 leaf = uint32(vm.parseJsonUint(json, ".actions[0].leaf"));
        WotsVerifier.Signature memory signature = _signature(0);

        signature.wots[chainIndex] ^= bytes32(uint256(1) << bit);

        assertTrue(
            WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf) != opsRoot,
            "flipped chain byte accepted"
        );
    }

    function testFuzzFlippedAuthNode(uint8 level, uint8 bit) public view {
        level = uint8(bound(level, 0, 9));
        bit = uint8(bound(bit, 0, 255));

        bytes32 opsRoot = vm.parseJsonBytes32(json, ".ops.root");
        bytes32 pubSeed = vm.parseJsonBytes32(json, ".ops.pubSeed");
        uint32 generation = uint32(vm.parseJsonUint(json, ".ops.generation"));
        bytes32 digest = vm.parseJsonBytes32(json, ".actions[0].digest");
        uint32 leaf = uint32(vm.parseJsonUint(json, ".actions[0].leaf"));
        WotsVerifier.Signature memory signature = _signature(0);

        signature.authPath[level] ^= bytes32(uint256(1) << bit);

        assertTrue(
            WotsVerifier.rootFromSignature(digest, signature, pubSeed, generation, leaf) != opsRoot,
            "flipped auth node accepted"
        );
    }
}
