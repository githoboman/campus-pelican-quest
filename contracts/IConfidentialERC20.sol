// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

/**
 * @dev Interface for ERC-7984 Confidential Token Standard (cUSDT on Zama Sepolia Testnet).
 * Used for confidential token rewards in Zama Developer Program Season 5.
 */
interface IConfidentialERC20 {
    event TransferEncrypted(address indexed from, address indexed to);
    event ApprovalEncrypted(address indexed owner, address indexed spender);

    function name() external view returns (string memory);
    function symbol() external view returns (string memory);
    function decimals() external view returns (uint8);
    function totalSupply() external view returns (uint256);
    
    // Returns encrypted balance handle for user, decryptable only with user's viewing key
    function balanceOf(address account) external view returns (bytes32);
    
    function transfer(address to, bytes calldata encryptedAmount) external returns (bool);
    function mint(address to, uint32 clearAmount) external returns (bool);
}
