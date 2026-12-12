// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title QoraReceipt
/// @notice Non-transferable receipt for one token in one vault. Minted and burned
///         only by the vault that deployed it. It is a display and accounting
///         token; the vault's token balance is the source of funds.
contract QoraReceipt is ERC20 {
    error NonTransferable();
    error NotVault();

    address public immutable vault;
    address public immutable underlying;
    uint8 private immutable _decimals;

    /// @param underlying_ The BEP-20 token this receipt tracks.
    /// @param name_ Receipt name, for example "Qora Tether USD".
    /// @param symbol_ Receipt symbol, for example "qUSDT".
    /// @param decimals_ Mirrors the underlying token's decimals.
    /// @param vault_ The only address allowed to mint and burn.
    constructor(address underlying_, string memory name_, string memory symbol_, uint8 decimals_, address vault_)
        ERC20(name_, symbol_)
    {
        underlying = underlying_;
        _decimals = decimals_;
        vault = vault_;
    }

    /// @notice Mirrors the underlying token's decimals.
    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    /// @notice Mints a receipt. Only the vault can call this.
    function mint(address to, uint256 amount) external {
        if (msg.sender != vault) revert NotVault();
        _mint(to, amount);
    }

    /// @notice Burns a receipt. Only the vault can call this.
    function burn(address from, uint256 amount) external {
        if (msg.sender != vault) revert NotVault();
        _burn(from, amount);
    }

    function transfer(address, uint256) public pure override returns (bool) {
        revert NonTransferable();
    }

    function transferFrom(address, address, uint256) public pure override returns (bool) {
        revert NonTransferable();
    }

    function approve(address, uint256) public pure override returns (bool) {
        revert NonTransferable();
    }

    function allowance(address, address) public pure override returns (uint256) {
        return 0;
    }

    function _update(address from, address to, uint256 value) internal override {
        if (from != address(0) && to != address(0)) revert NonTransferable();
        super._update(from, to, value);
    }
}
