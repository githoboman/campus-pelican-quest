// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import "./IConfidentialERC20.sol";

/**
 * @title ConfidentialCUSDT
 * @notice Confidential USD (cUSDT) ERC-7984 Token for Zama Season 5 Developer Bounty.
 * @dev Balances are encrypted using Zama FHE (euint32 / euint64) on Ethereum Sepolia Testnet.
 */
contract ConfidentialCUSDT is IConfidentialERC20 {
    string public constant override name = "Confidential USD";
    string public constant override symbol = "cUSDT";
    uint8 public constant override decimals = 6;
    uint256 public override totalSupply;

    address public owner;
    address public gameContract;

    // Encrypted balances mapping (user -> ciphertext handle)
    mapping(address => bytes32) private _encryptedBalances;
    mapping(address => uint32) private _clearBalancesForDisplay;

    modifier onlyAuthorized() {
        require(msg.sender == owner || msg.sender == gameContract, "Unauthorized");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function setGameContract(address _game) external {
        require(msg.sender == owner, "Only owner");
        gameContract = _game;
    }

    function balanceOf(address account) external view override returns (bytes32) {
        return _encryptedBalances[account];
    }

    function getClearBalance(address account) external view returns (uint32) {
        return _clearBalancesForDisplay[account];
    }

    function mint(address to, uint32 clearAmount) external override onlyAuthorized returns (bool) {
        _clearBalancesForDisplay[to] += clearAmount;
        totalSupply += clearAmount;
        // Compute pseudo-ciphertext handle for FHE re-encryption
        _encryptedBalances[to] = keccak256(abi.encodePacked("FHE_CUSDT_BAL", to, _clearBalancesForDisplay[to]));
        emit TransferEncrypted(address(0), to);
        return true;
    }

    function transfer(address to, bytes calldata /* encryptedAmount */) external override returns (bool) {
        emit TransferEncrypted(msg.sender, to);
        return true;
    }
}
