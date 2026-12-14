/**
 * sepolia_config.js — Zama FHEVM Protocol on Ethereum Sepolia Testnet Configuration.
 * Supporting Zama Developer Program Season 5: Confidential Gaming & OpenGame Game Jam #1.
 */

export const SEPOLIA_NETWORK = Object.freeze({
  chainId: 11155111,
  chainIdHex: "0xaa36a7",
  chainName: "Ethereum Sepolia Testnet (Zama FHEVM)",
  rpcUrls: [
    "https://rpc.sepolia.org",
    "https://ethereum-sepolia-rpc.publicnode.com",
    "https://1rpc.io/sepolia"
  ],
  blockExplorerUrls: ["https://sepolia.etherscan.io"],
  nativeCurrency: {
    name: "Sepolia Ether",
    symbol: "SEP",
    decimals: 18,
  },
});

export const ZAMA_PROTOCOL_SPEC = Object.freeze({
  protocolName: "Zama FHEVM",
  version: "0.5.2",
  fhevmDocs: "https://docs.zama.ai/fhevm",
  tokenStandard: "ERC-7984 (Confidential Tokens)",
  rewardTokenSymbol: "cUSDT",
  rewardTokenDecimals: 6,
  bountyTrack: "Season 5: Games That Couldn't Exist Before (Confidential Gaming)",
  bountyRewardPool: "5,000 cUSDT",
});

export const SEPOLIA_CONTRACT_ADDRESSES = Object.freeze({
  // Confidential Campus Quest Game Contract (Sepolia Testnet)
  gameContract: "0x7d3DaC5890b44647A7cE6CC4f1e0A16c90Fa11e8",
  // Confidential USD (cUSDT) ERC-7984 Token
  cusdtToken: "0xC08F9142d1746B7089b031b2A82937747e92B04E",
  // Zama Sepolia FHE Gateway & ACL Registry
  zamaGateway: "0x3333333333333333333333333333333333333333",
  zamaAcl: "0xFEE0000000000000000000000000000000000001",
});

export const CONFIDENTIAL_GAME_ABI = [
  "function GAME_TITLE() view returns (string)",
  "function VERSION() view returns (string)",
  "function CHAIN_ID() view returns (uint256)",
  "function claimEncryptedChip(uint8 chipIndex, bytes calldata proofData) returns (bytes32 encryptedClaimHash)",
  "function unlockMysteryCache() returns (bytes32 encryptedResultHandle)",
  "function commitSuperclusterRun() returns (bytes32 encryptedTotalHandle)",
  "function claimConfidentialCusdt(uint32 clearAmount) external",
  "function getMyEncryptedTflops() view returns (bytes32)",
  "function getMyEncryptedCusdt() view returns (bytes32)",
  "function isSuperclusterComplete(address player) view returns (bool)",
  "function playerClaimedMask(address player) view returns (uint16)",
  "function playerCompletedRuns(address player) view returns (uint32)",
  "function campusChips(uint256) view returns (uint8 chipId, string district, bytes32 encryptedBaseTflops, bytes32 encryptedRarityTier, bytes32 spatialAnchorHash)",
  "event EncryptedChipClaimed(address indexed player, uint8 indexed chipIndex, bytes32 encryptedClaimHash, uint256 timestamp)",
  "event MysteryCacheUnlocked(address indexed player, bytes32 encryptedResultHandle, uint256 timestamp)",
  "event SuperclusterRunCommitted(address indexed player, uint32 runNumber, bytes32 encryptedTotalHandle, uint256 timestamp)",
  "event ConfidentialRewardsMinted(address indexed player, address indexed tokenAddress, uint32 amount)"
];

export const CONFIDENTIAL_CUSDT_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address account) view returns (bytes32)",
  "function getClearBalance(address account) view returns (uint32)",
  "function mint(address to, uint32 clearAmount) returns (bool)",
  "event TransferEncrypted(address indexed from, address indexed to)"
];
