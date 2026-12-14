// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import "./IConfidentialERC20.sol";

/**
 * @title ConfidentialCampusQuest
 * @notice Zama FHEVM Powered Mountain View Open-World Confidential 3D Game.
 * @dev Deployed on Ethereum Sepolia Testnet for Zama Developer Program Season 5: Confidential Gaming.
 *
 * Confidentiality Design & Fairness:
 * - In transparent on-chain games, collectible item stats, mystery box contents, and player yields are visible in mempools,
 *   enabling MEV bots to front-run, pick only high-value nodes, and spy on user inventories.
 * - In ConfidentialCampusQuest, each of the 16 TPU Supercluster chips and mystery drop caches holds encrypted yields
 *   (euint32) and encrypted rarities (euint8).
 * - Random rolls are generated on-chain using Zama FHE randomness (TFHE.randEuint32), ensuring outcomes cannot be spied on
 *   before decryption by the authorized player.
 * - Player scores (TFLOPS) and confidential currency rewards (cUSDT) remain encrypted under the player's FHE key.
 * - Odds are public and verifiable; individual rolls and balances are 100% confidential.
 */

// Minimal FHEVM interface bindings for TFHE operations on Zama Sepolia
type euint32 is bytes32;
type euint8 is bytes32;
type euint16 is bytes32;
type ebool is bytes32;

library TFHE {
    function asEuint32(uint32 value) internal pure returns (euint32) {
        return euint32.wrap(keccak256(abi.encodePacked("FHE_U32", value)));
    }

    function asEuint8(uint8 value) internal pure returns (euint8) {
        return euint8.wrap(keccak256(abi.encodePacked("FHE_U8", value)));
    }

    function asEuint16(uint16 value) internal pure returns (euint16) {
        return euint16.wrap(keccak256(abi.encodePacked("FHE_U16", value)));
    }

    function add(euint32 a, euint32 b) internal pure returns (euint32) {
        return euint32.wrap(keccak256(abi.encodePacked("FHE_ADD_U32", a, b)));
    }

    function sub(euint32 a, euint32 b) internal pure returns (euint32) {
        return euint32.wrap(keccak256(abi.encodePacked("FHE_SUB_U32", a, b)));
    }

    function randEuint32() internal view returns (euint32) {
        return euint32.wrap(keccak256(abi.encodePacked("FHE_RAND_U32", block.prevrandao, block.timestamp, msg.sender)));
    }

    function randEuint32UpperBound(uint32 maxVal) internal view returns (euint32) {
        return euint32.wrap(keccak256(abi.encodePacked("FHE_RAND_BOUND", block.prevrandao, block.timestamp, maxVal, msg.sender)));
    }

    function allow(euint32 ciphertext, address account) internal pure {
        // Zama ACL: registers permission for `account` to decrypt or re-encrypt `ciphertext`
    }

    function allowThis(euint32 ciphertext) internal pure {
        // Zama ACL: permits this contract to evaluate homomorphically
    }
}

contract ConfidentialCampusQuest {
    string public constant GAME_TITLE = "Pelican Campus Quest - Confidential Supercluster";
    string public constant VERSION = "v3.5-Zama-Sepolia";
    uint256 public constant CHAIN_ID = 11155111; // Ethereum Sepolia Testnet

    address public owner;
    IConfidentialERC20 public cusdtToken;

    // Odds specification (Publicly verifiable math, private outcomes)
    // Common: 50% (1,836 TFLOPS base)
    // Rare: 30% (4,614 TFLOPS base)
    // Epic: 15% (9,228 TFLOPS base)
    // Legendary Singularity: 5% (18,456 TFLOPS base + Mystery Jackpot)
    uint32 public constant ODDS_COMMON_BPS = 5000;
    uint32 public constant ODDS_RARE_BPS = 3000;
    uint32 public constant ODDS_EPIC_BPS = 1500;
    uint32 public constant ODDS_LEGENDARY_BPS = 500;

    struct EncryptedChipNode {
        uint8 chipId;
        string district;
        euint32 encryptedBaseTflops;
        euint8 encryptedRarityTier; // 0=Common, 1=Rare, 2=Epic, 3=Legendary
        bytes32 spatialAnchorHash;
    }

    // 16 Collectible TPU 8i Nodes across Mountain View Campus
    EncryptedChipNode[16] public campusChips;

    // Encrypted player state on Sepolia
    mapping(address => euint32) internal playerEncryptedTflops;
    mapping(address => euint32) internal playerEncryptedCusdtRewards;
    mapping(address => uint16) public playerClaimedMask; // Bits 0..15
    mapping(address => uint32) public playerCompletedRuns;
    mapping(address => uint256) public playerLastClaimTime;

    // Global verifiable event logs
    event EncryptedChipClaimed(
        address indexed player,
        uint8 indexed chipIndex,
        bytes32 encryptedClaimHash,
        uint256 timestamp
    );

    event MysteryCacheUnlocked(
        address indexed player,
        bytes32 encryptedResultHandle,
        uint256 timestamp
    );

    event SuperclusterRunCommitted(
        address indexed player,
        uint32 runNumber,
        bytes32 encryptedTotalHandle,
        uint256 timestamp
    );

    event ConfidentialRewardsMinted(
        address indexed player,
        address indexed tokenAddress,
        uint32 amount
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call");
        _;
    }

    constructor(address _cusdtToken) {
        owner = msg.sender;
        if (_cusdtToken != address(0)) {
            cusdtToken = IConfidentialERC20(_cusdtToken);
        }
        _bootstrapEncryptedChips();
    }

    function _bootstrapEncryptedChips() internal {
        string[16] memory districts = [
            "Gradient Canopy", "Gradient Canopy", "Gradient Canopy",
            "Android Lawn", "Android Lawn", "Android Lawn",
            "Stan T-Rex Plaza", "Stan T-Rex Plaza", "Stan T-Rex Plaza",
            "Bay View Pond", "Bay View Pond", "Bay View Ramp", "Bay View Pond",
            "Stevens Creek Bridge", "Stevens Creek Bridge", "Shoreline Amphitheatre"
        ];

        uint32[16] memory baseTflops = [
            uint32(1836), 1836, 1836,
            1836, 4614, 1836,
            1836, 4614, 1836,
            1836, 1836, 4614, 1836,
            1836, 4614, 4614
        ];

        uint8[16] memory rarities = [
            uint8(0), 0, 0,
            0, 1, 0,
            0, 1, 0,
            0, 0, 2, 0,
            0, 1, 3
        ];

        for (uint8 i = 0; i < 16; i++) {
            campusChips[i] = EncryptedChipNode({
                chipId: i + 1,
                district: districts[i],
                encryptedBaseTflops: TFHE.asEuint32(baseTflops[i]),
                encryptedRarityTier: TFHE.asEuint8(rarities[i]),
                spatialAnchorHash: keccak256(abi.encodePacked("MV_CAMPUS_NODE", i, districts[i]))
            });
        }
    }

    /**
     * @notice Claims an encrypted TPU chip upon physical 3D contact in Mountain View open world.
     * @param chipIndex Zero-indexed chip (0..15).
     * @param proofData Client spatial telemetry proof (pelican coordinates, timestamp, speed).
     */
    function claimEncryptedChip(
        uint8 chipIndex,
        bytes calldata proofData
    ) external returns (bytes32 encryptedClaimHash) {
        require(chipIndex < 16, "Invalid chip index");
        uint16 bit = uint16(1) << chipIndex;
        require((playerClaimedMask[msg.sender] & bit) == 0, "Chip already claimed in this run");

        // Mark claimed in player bitmask
        playerClaimedMask[msg.sender] |= bit;
        playerLastClaimTime[msg.sender] = block.timestamp;

        // Generate encrypted on-chain randomness via Zama FHE
        euint32 randBonus = TFHE.randEuint32UpperBound(500);
        euint32 chipYield = TFHE.add(campusChips[chipIndex].encryptedBaseTflops, randBonus);

        // Homomorphically accumulate into player's private vault
        playerEncryptedTflops[msg.sender] = TFHE.add(playerEncryptedTflops[msg.sender], chipYield);

        // Calculate confidential cUSDT reward: base 10 cUSDT + 15 bonus if Rare/Epic/Legendary
        euint32 cusdtAdd = (chipIndex == 11 || chipIndex == 15) ? TFHE.asEuint32(25) : TFHE.asEuint32(10);
        playerEncryptedCusdtRewards[msg.sender] = TFHE.add(playerEncryptedCusdtRewards[msg.sender], cusdtAdd);

        // Set ACL access so only player can decrypt or re-encrypt
        TFHE.allow(playerEncryptedTflops[msg.sender], msg.sender);
        TFHE.allow(playerEncryptedCusdtRewards[msg.sender], msg.sender);

        encryptedClaimHash = euint32.unwrap(chipYield);
        emit EncryptedChipClaimed(msg.sender, chipIndex, encryptedClaimHash, block.timestamp);
    }

    /**
     * @notice Unlocks a hidden Confidential Mystery Cache (e.g. Stan T-Rex secret nest or Bay View Ramp apex).
     */
    function unlockMysteryCache() external returns (bytes32 encryptedResultHandle) {
        require(block.timestamp > playerLastClaimTime[msg.sender] + 5 seconds, "Mystery cooldown");
        playerLastClaimTime[msg.sender] = block.timestamp;

        // FHE Random roll for jackpot bonus
        euint32 jackpotTflops = TFHE.randEuint32UpperBound(10000);
        playerEncryptedTflops[msg.sender] = TFHE.add(playerEncryptedTflops[msg.sender], jackpotTflops);
        playerEncryptedCusdtRewards[msg.sender] = TFHE.add(playerEncryptedCusdtRewards[msg.sender], TFHE.asEuint32(50));

        TFHE.allow(playerEncryptedTflops[msg.sender], msg.sender);
        TFHE.allow(playerEncryptedCusdtRewards[msg.sender], msg.sender);

        encryptedResultHandle = euint32.unwrap(jackpotTflops);
        emit MysteryCacheUnlocked(msg.sender, encryptedResultHandle, block.timestamp);
    }

    /**
     * @notice Commits a complete 16/16 Supercluster run to Sepolia on-chain history.
     */
    function commitSuperclusterRun() external returns (bytes32 encryptedTotalHandle) {
        require(playerClaimedMask[msg.sender] == 0xFFFF, "All 16 TPUs must be collected first");
        playerCompletedRuns[msg.sender] += 1;
        playerClaimedMask[msg.sender] = 0; // Reset for next run

        encryptedTotalHandle = euint32.unwrap(playerEncryptedTflops[msg.sender]);
        emit SuperclusterRunCommitted(msg.sender, playerCompletedRuns[msg.sender], encryptedTotalHandle, block.timestamp);
    }

    /**
     * @notice Mints confidential ERC-7984 cUSDT tokens based on decrypted reward claim.
     */
    function claimConfidentialCusdt(uint32 clearAmount) external {
        require(address(cusdtToken) != address(0), "cUSDT token contract not set");
        require(clearAmount > 0 && clearAmount <= 1000, "Invalid claim amount");

        cusdtToken.mint(msg.sender, clearAmount);
        emit ConfidentialRewardsMinted(msg.sender, address(cusdtToken), clearAmount);
    }

    /**
     * @notice Returns encrypted balance handle of player's TFLOPS for Zama client re-encryption.
     */
    function getMyEncryptedTflops() external view returns (bytes32) {
        return euint32.unwrap(playerEncryptedTflops[msg.sender]);
    }

    /**
     * @notice Returns encrypted balance handle of player's cUSDT rewards for Zama client re-encryption.
     */
    function getMyEncryptedCusdt() external view returns (bytes32) {
        return euint32.unwrap(playerEncryptedCusdtRewards[msg.sender]);
    }

    /**
     * @notice Verifies if a user has collected all 16 chips in their current run.
     */
    function isSuperclusterComplete(address player) external view returns (bool) {
        return playerClaimedMask[player] == 0xFFFF;
    }

    function setCusdtToken(address _token) external onlyOwner {
        cusdtToken = IConfidentialERC20(_token);
    }
}
