// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title WotsVerifier
/// @notice Recomputes the Merkle root claimed by a Qora WOTS+ signature.
/// @dev Mirrors `packages/sdk/src/wots.ts` exactly: same tags, same byte layout,
///      same tree indexing. The vault compares the returned root with `opsRoot`.
library WotsVerifier {
    error InvalidSignatureLength();
    error LeafOutOfRange();

    /// @notice A WOTS+ signature and its Merkle authentication path.
    /// @param wots 67 chain values, 32 bytes each.
    /// @param authPath 10 sibling hashes, leaf level first.
    struct Signature {
        bytes32[67] wots;
        bytes32[] authPath;
    }

    uint256 internal constant LEN = 67;
    uint256 internal constant W = 16;
    uint256 internal constant TREE_HEIGHT = 10;
    uint256 internal constant TREE_SIZE = 1 << TREE_HEIGHT;

    bytes32 private constant TAG_CHAIN = bytes32("QORA/CHAIN");
    bytes32 private constant TAG_LEAF = bytes32("QORA/LEAF");
    bytes32 private constant TAG_NODE = bytes32("QORA/NODE");

    /// @notice Computes the root that `signature` proves for `digest`.
    /// @param digest 32-byte action or ColdNote digest.
    /// @param signature WOTS+ chains and authentication path.
    /// @param pubSeed Public seed of the tree generation.
    /// @param generation Tree generation, `0, 1, ...` or `0x80000000 + n`.
    /// @param leaf Leaf index inside the tree.
    /// @return root Reconstructed Merkle root.
    function rootFromSignature(
        bytes32 digest,
        Signature memory signature,
        bytes32 pubSeed,
        uint32 generation,
        uint32 leaf
    ) internal pure returns (bytes32 root) {
        if (signature.authPath.length != TREE_HEIGHT) revert InvalidSignatureLength();
        if (leaf >= TREE_SIZE) revert LeafOutOfRange();

        uint8[67] memory digits = _digits(digest);

        // One buffer, reused for every hash. 2153 bytes is the leaf hash input.
        bytes memory scratch = new bytes(2153);
        uint256 ptr;
        assembly {
            ptr := add(scratch, 0x20)
        }

        bytes32 leafRoot = _leafRoot(signature, pubSeed, generation, leaf, digits, ptr);
        root = _fold(leafRoot, signature.authPath, leaf, ptr);
    }

    /// @dev 64 digest nibbles plus the 3-nibble checksum, high nibble first.
    function _digits(bytes32 digest) private pure returns (uint8[67] memory digits) {
        uint256 digestWord = uint256(digest);
        uint256 checksum = 0;

        unchecked {
            for (uint256 i; i < 64; ++i) {
                uint8 digit = uint8((digestWord >> (252 - i * 4)) & 0x0f);
                digits[i] = digit;
                checksum += 15 - digit;
            }
            digits[64] = uint8((checksum >> 8) & 0x0f);
            digits[65] = uint8((checksum >> 4) & 0x0f);
            digits[66] = uint8(checksum & 0x0f);
        }
    }

    /// @dev Rebuilds every WOTS+ public key element, then hashes the 67-element key.
    function _leafRoot(
        Signature memory signature,
        bytes32 pubSeed,
        uint32 generation,
        uint32 leaf,
        uint8[67] memory digits,
        uint256 ptr
    ) private pure returns (bytes32 root) {
        bytes32 chainTag = TAG_CHAIN;
        bytes32 leafTag = TAG_LEAF;
        bytes32[67] memory pk;

        for (uint256 i; i < LEN; ++i) {
            bytes32 value = signature.wots[i];
            uint256 start = digits[i];

            assembly {
                mstore(ptr, chainTag)
                mstore(add(ptr, 10), pubSeed)
                mstore(add(ptr, 42), shl(224, generation))
                mstore(add(ptr, 46), shl(224, leaf))
                mstore(add(ptr, 50), shl(240, i))
            }

            for (uint256 j = start; j < W - 1; ++j) {
                assembly {
                    mstore8(add(ptr, 52), j)
                    mstore(add(ptr, 53), value)
                    value := keccak256(ptr, 85)
                }
            }
            pk[i] = value;
        }

        assembly {
            mstore(ptr, leafTag)
        }
        for (uint256 i; i < LEN; ++i) {
            assembly {
                mstore(add(add(ptr, 9), mul(i, 32)), mload(add(pk, mul(i, 32))))
            }
        }
        assembly {
            root := keccak256(ptr, 2153)
        }
    }

    /// @dev Folds the authentication path; bit 0 set means the current node is the right child.
    function _fold(bytes32 leafRoot, bytes32[] memory authPath, uint256 leaf, uint256 ptr)
        private
        pure
        returns (bytes32 root)
    {
        bytes32 nodeTag = TAG_NODE;
        root = leafRoot;
        uint256 index = leaf;

        for (uint256 h; h < TREE_HEIGHT; ++h) {
            bytes32 sibling = authPath[h];
            bytes32 left;
            bytes32 right;

            if (index & 1 == 1) {
                left = sibling;
                right = root;
            } else {
                left = root;
                right = sibling;
            }

            assembly {
                mstore(ptr, nodeTag)
                mstore(add(ptr, 9), left)
                mstore(add(ptr, 41), right)
                root := keccak256(ptr, 73)
            }
            index >>= 1;
        }
    }
}
