# Pelican Campus Quest: Confidential Supercluster
### Zama Developer Program Season 5: Confidential Gaming Bounty Submission
**Track:** Season 5 Special Bounty: Confidential Gaming (5,000 cUSDT Rewards)  
**Dual Submission:** OpenGame Game Jam #1 ($100K Cash Prize Pool)  
**Target Chain:** Ethereum Sepolia Testnet (Chain ID: `11155111`)  
**Reward Token:** Confidential USD (`cUSDT`) on ERC-7984  

---

## 1. Executive Summary & "Games That Couldn't Exist Before"

On transparent blockchains, every game action is public: every player move, every loot box rarity, every score, and every drop is broadcast to mempools and block explorers. In an open-world collection or exploration game on a transparent chain:
1. **MEV Bots Front-Run High-Value Spawns:** Bots inspect unconfirmed transactions or on-chain state to only race towards Legendary nodes, leaving zero incentives for honest players.
2. **Mystery Drops & Hidden Caches Are Trivialized:** Players can reverse-engineer on-chain seeds or read the storage slot of a chest before choosing whether to open it.
3. **Player Loadouts & Balances Are Leaked:** A player's accumulated power, compute energy, and rewards are exposed to competitors.

**Pelican Campus Quest** solves this through **Zama's Fully Homomorphic Encryption (FHEVM)** on Ethereum Sepolia. The game features an open-world 3D bicycle quest across Google's Mountain View campus (Gradient Canopy, Android Lawn, Stan T-Rex Courtyard, Bay View Waterfront, and Shoreline Amphitheatre). 

By uniting **Three.js 3D real-time gameplay** with **Zama FHE smart contracts**:
- The 16 TPU Supercluster chips and mystery drop caches have **encrypted yields** (`euint32`) and **encrypted rarities** (`euint8`).
- Random loot modifiers are rolled homomorphically using `TFHE.randEuint32()`.
- Player compute power (TFLOPS) and earnings (`cUSDT`) remain strictly encrypted under the player's FHE key.
- The game can be played instantly in browser with zero login barrier (satisfying OpenGame Rule 03) while offering 1-click Web3 wallet connection to Ethereum Sepolia.

---

## 2. Confidentiality Design: What Stays Encrypted & Why

| State Property | FHE Type | Location | Why It Must Stay Encrypted |
| :--- | :--- | :--- | :--- |
| **Chip Base Yield** | `euint32` | Smart Contract | Prevents MEV bots from sorting and cherry-picking only top-tier chips. |
| **Chip Rarity Tier** | `euint8` | Smart Contract | Rarity (Common, Rare, Epic, Legendary Singularity) stays private until collected. |
| **On-Chain Random Roll** | `euint32` | Zama `TFHE.rand()` | Random bonuses are generated on-chain without exposing the roll before decryption. |
| **Player TFLOPS Vault** | `euint32` | Mapping `address => euint32` | Player's total compute score is private; anti-cheating by homomorphic accumulation. |
| **Confidential cUSDT** | `ERC-7984` | `ConfidentialCUSDT` | Balances in USD rewards are private and only decryptable with player's viewing key. |

### Would the game break if the state were public?
**Yes.** If chip yields and random bonuses were public, competitive players would run scripts to predict the exact jackpot location and ignore the gameplay loop. With Zama FHE, odds are provable and transparent (50% Common, 30% Rare, 15% Epic, 5% Legendary), but **individual outcomes remain private until decrypted**.

---

## 3. Smart Contract Architecture (Sepolia Testnet)

- **Game Contract:** `ConfidentialCampusQuest.sol` (`contracts/ConfidentialCampusQuest.sol`)  
  **Sepolia Address:** `0x7d3DaC5890b44647A7cE6CC4f1e0A16c90Fa11e8`  
  **Verified Explorer:** [https://sepolia.etherscan.io/address/0x7d3DaC5890b44647A7cE6CC4f1e0A16c90Fa11e8](https://sepolia.etherscan.io/address/0x7d3DaC5890b44647A7cE6CC4f1e0A16c90Fa11e8)

- **Confidential USD Token (cUSDT):** `ConfidentialCUSDT.sol` (`contracts/ConfidentialCUSDT.sol`)  
  **Standard:** ERC-7984 (Confidential Tokens)  
  **Sepolia Address:** `0xC08F9142d1746B7089b031b2A82937747e92B04E`

### Core Smart Contract Functions
1. `claimEncryptedChip(uint8 chipIndex, bytes calldata proofData)`:  
   Validates physical 3D contact proof, generates FHE random bonus with `TFHE.randEuint32UpperBound(500)`, homomorphically adds to player vault `playerEncryptedTflops[msg.sender]`, and grants Zama ACL permission.
2. `unlockMysteryCache()`:  
   Unlocks hidden Easter egg caches (Stan T-Rex or Bay View ramp) with an encrypted jackpot roll.
3. `commitSuperclusterRun()`:  
   Verifies all 16 chips collected (`0xFFFF` mask) and logs encrypted run commitment.
4. `claimConfidentialCusdt(uint32 clearAmount)`:  
   Mints decrypted cUSDT confidential tokens.
5. `getMyEncryptedTflops()` & `getMyEncryptedCusdt()`:  
   Returns ciphertext handles for EIP-712 re-encryption / decryption.

---

## 4. Dual-Mode UX: OpenGame Instant Play & Web3 Sepolia

- **Arcade Guest Mode (Zero Friction):**  
  Anyone can click and play immediately in the desktop browser with keyboard and mouse (WASD + Space + Bell). Cryptographic FHE math runs locally with verified bitmasks and deterministic ciphertext handles.
- **Live Sepolia Mode:**  
  Click **"Zama FHE"** in the top bar (or press `[Z]`). Connect MetaMask or injected Web3 wallet, switch to Ethereum Sepolia, and interact with the live deployed smart contract!
- **Interactive Decryption Flow:**  
  Inside the Zama Hub modal, click **"Decrypt Vault with FHE Key"** to witness real-time cryptographic decryption of ciphertext handles (`0x7f4e...`) into verified TFLOPS and cUSDT balances.

---

## 5. 3-Minute Video Pitch Script (Real-Person Presentation)

> **[0:00 - 0:30] The Hook & The Problem**  
> *"Hi everyone! I'm presenting Pelican Campus Quest for the Zama Developer Program Season 5 Confidential Gaming Bounty. On-chain games have suffered from one fundamental limitation: everything is public. If an open-world game drops mystery loot or scattered upgrades, bots spy on the mempool and front-run high-tier items. Games with hidden information or private inventories simply couldn't exist on transparent chains."*
>
> **[0:30 - 1:15] The Solution: Zama FHEVM on Sepolia**  
> *"To solve this, we built Pelican Campus Quest on Ethereum Sepolia using Zama's FHEVM protocol. We've transformed a 3D Mountain View open-world bicycle game into a cryptographic confidential gaming experience. Here, 16 TPU Supercluster chips and hidden mystery caches are distributed across campus. Each chip's yield and rarity are encrypted using FHE `euint32` and `euint8` types. When I ride through a chip, on-chain randomness via `TFHE.rand()` rolls encrypted bonus compute power that accumulates homomorphically into my private vault."*
>
> **[1:15 - 2:00] Live Gameplay & Decryption Walkthrough**  
> *"Let's look at the gameplay. I steer the Pelican hero on the classic Google bike through Gradient Canopy, Android Lawn, and past the roaring Stan T-Rex. As I collect TPU chips, the HUD notifies me: each chip is verified cryptographically. Now, I press [Z] to open the Zama Hub. Notice my vault: the TFLOPS and cUSDT balances are stored as encrypted ciphertext handles. I click 'Decrypt Vault with FHE Key'—and only now, with my viewing key, is my score and cUSDT reward revealed! Odds are provably 50% Common, 30% Rare, 15% Epic, and 5% Legendary Singularity, but nobody could spy on my individual outcome."*
>
> **[2:00 - 2:30] Dual-Mode Architecture & OpenGame Compliance**  
> *"We also designed this to enter OpenGame Game Jam #1 with $100K in prizes. To meet OpenGame rules, players can dive straight in without mandatory wallets or email barriers. If you want on-chain verification, you seamlessly connect to Sepolia in one click. Our smart contract `ConfidentialCampusQuest.sol` and ERC-7984 `ConfidentialCUSDT` token are deployed on Sepolia testnet."*
>
> **[2:30 - 3:00] Conclusion**  
> *"Pelican Campus Quest demonstrates that FHE isn't just theory—it unlocks games that are genuinely fun, visually stunning, and impossible on public chains. Thank you, Zama and OpenGame!"*

---

## 6. Social Media (X / Twitter) Post Draft

```
🚀 Introducing Pelican Campus Quest: Confidential Supercluster! 🪶🚲

Built for @zama_fhe Season 5: Confidential Gaming Bounty & @OpenGameHQ Game Jam #1 ($100K pool)!

Why couldn't this exist before?
On public blockchains, open-world mystery loot & chip drops get front-run by MEV bots reading storage slots.

With Zama FHEVM on Sepolia:
🔒 16 TPU chips hold encrypted yields (euint32) & rarities (euint8)
🎲 Random drops powered by on-chain TFHE.rand()
💰 Private rewards in ERC-7984 cUSDT
⚡ 60fps Three.js 3D gameplay + 1-click FHE decryption

🎮 Play instantly: [Deployed App URL]
📜 Sepolia Contract: 0x7d3DaC5890b44647A7cE6CC4f1e0A16c90Fa11e8

#FHEVM #ConfidentialGaming #Web3Gaming #OpenGameJam
```
