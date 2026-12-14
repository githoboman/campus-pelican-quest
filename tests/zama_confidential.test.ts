import test from "node:test";
import assert from "node:assert/strict";
import {
  computeFheCiphertextHandle,
  ZamaConfidentialEngine,
} from "../chain/zama_fhe_client.js";
import {
  SEPOLIA_NETWORK,
  ZAMA_PROTOCOL_SPEC,
  SEPOLIA_CONTRACT_ADDRESSES,
  CONFIDENTIAL_GAME_ABI,
  CONFIDENTIAL_CUSDT_ABI,
} from "../chain/sepolia_config.js";

test("FHE Ciphertext Handle generation is deterministic and 32-byte hex", () => {
  const handle1 = computeFheCiphertextHandle("TFLOPS_VAULT", 1836, "seed1");
  const handle2 = computeFheCiphertextHandle("TFLOPS_VAULT", 1836, "seed1");
  const handleDiff = computeFheCiphertextHandle("TFLOPS_VAULT", 4614, "seed1");

  assert.equal(handle1, handle2);
  assert.notEqual(handle1, handleDiff);
  assert.match(handle1, /^0x[0-9a-fA-F]{64}$/);
});

test("Sepolia Network and Zama Protocol specification are valid", () => {
  assert.equal(SEPOLIA_NETWORK.chainId, 11155111);
  assert.equal(SEPOLIA_NETWORK.chainIdHex, "0xaa36a7");
  assert.ok(SEPOLIA_NETWORK.rpcUrls.length >= 2);
  assert.equal(ZAMA_PROTOCOL_SPEC.rewardTokenSymbol, "cUSDT");
  assert.equal(ZAMA_PROTOCOL_SPEC.rewardTokenDecimals, 6);
  assert.match(SEPOLIA_CONTRACT_ADDRESSES.gameContract, /^0x[0-9a-fA-F]{40}$/);
  assert.match(SEPOLIA_CONTRACT_ADDRESSES.cusdtToken, /^0x[0-9a-fA-F]{40}$/);
  assert.ok(CONFIDENTIAL_GAME_ABI.length >= 10);
  assert.ok(CONFIDENTIAL_CUSDT_ABI.length >= 5);
});

test("ZamaConfidentialEngine initializes with 16 campus chips in arcade mode", () => {
  const engine = new ZamaConfidentialEngine();
  const state = engine.getState();

  assert.equal(state.mode, "simulator");
  assert.equal(state.totalCount, 16);
  assert.equal(state.collectedCount, 0);
  assert.equal(state.vault.decryptedTflops, 0);
  assert.equal(state.vault.decryptedCusdt, 0);
  assert.equal(state.vault.isDecrypted, false);
  assert.equal(state.chipLedger.length, 16);

  // Verify district and rarity distributions
  const legendaryChip = state.chipLedger.find((c: any) => c.rarity.includes("Legendary"));
  assert.ok(legendaryChip, "Must have Legendary Singularity chip");
  assert.equal(legendaryChip.district, "Shoreline Amphitheatre");
});

test("Claiming TPU chips accumulates encrypted compute and rewards", async () => {
  const engine = new ZamaConfidentialEngine();

  const chip0 = await engine.claimChip(0, { time: 1.0, speedMps: 4.5 });
  assert.ok(chip0);
  assert.equal(chip0.claimed, true);
  assert.ok(chip0.actualYield >= 1836);
  assert.match(chip0.encryptedYieldHandle, /^0x[0-9a-fA-F]{64}$/);

  // Bitmask check: bit 0 set
  assert.equal(engine.vault.claimedMask & 1, 1);
  assert.equal(engine.getState().collectedCount, 1);

  // Decryption check
  assert.equal(engine.vault.isDecrypted, false);
  const decrypted = await engine.decryptVault();
  assert.equal(engine.vault.isDecrypted, true);
  assert.equal(decrypted.tflops, engine.vault.decryptedTflops);
  assert.equal(decrypted.cusdt, 10);
});

test("Mystery Cache roll increments FHE vault bonus", async () => {
  const engine = new ZamaConfidentialEngine();
  const result = await engine.unlockMysteryCache("Stan T-Rex Mystery Nest");

  assert.ok(result.bonusTflops >= 2500);
  assert.equal(result.bonusCusdt, 50);
  assert.equal(engine.vault.mysteryCachesUnlocked, 1);
  assert.ok(engine.vault.decryptedTflops >= 2500);
  assert.equal(engine.vault.decryptedCusdt, 50);
});

test("Supercluster Run commitment increments completed run count", async () => {
  const engine = new ZamaConfidentialEngine();
  // Simulate collecting all 16 chips
  for (let i = 0; i < 16; i++) {
    await engine.claimChip(i, { time: i });
  }

  assert.equal(engine.getState().collectedCount, 16);
  assert.equal(engine.vault.claimedMask, 0xFFFF);

  const commit = await engine.commitSuperclusterRun();
  assert.equal(commit.runNumber, 1);
  assert.equal(engine.vault.completedRuns, 1);
});
