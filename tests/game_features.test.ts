import test from "node:test";
import assert from "node:assert/strict";
import {
  state,
  dispatchAction,
  DEMO_ACTIONS,
  BIKE_GARAGE_MODELS,
  COURIER_MISSIONS,
  MYSTERY_CACHES,
} from "../contract.js";
import { StuntAndPursuitEngine } from "../game/stunt_and_pursuit.js";

test("Bike Garage models are defined with distinct mechanics", () => {
  assert.equal(BIKE_GARAGE_MODELS.length, 4);
  const ids = BIKE_GARAGE_MODELS.map((b) => b.id);
  assert.deepEqual(ids, ["priority_v9", "turbo_ebike", "cargo_trike", "stealth_streamliner"]);

  const turbo = BIKE_GARAGE_MODELS.find((b) => b.id === "turbo_ebike");
  assert.ok(turbo && turbo.topSpeedMps > 8.0);
  assert.ok(turbo && turbo.acceleration > 1.2);

  const cargo = BIKE_GARAGE_MODELS.find((b) => b.id === "cargo_trike");
  assert.ok(cargo && cargo.stuntMulti >= 1.5);
});

test("Dispatching SELECT_BIKE_MODEL updates state.activeBikeModelId and model stats", () => {
  dispatchAction(DEMO_ACTIONS.SELECT_BIKE_MODEL, { modelId: "turbo_ebike" });
  assert.equal(state.activeBikeModelId, "turbo_ebike");

  dispatchAction(DEMO_ACTIONS.SELECT_BIKE_MODEL, { modelId: "stealth_streamliner" });
  assert.equal(state.activeBikeModelId, "stealth_streamliner");
});

test("Stunt scoring correctly compounds score and combo multiplier", () => {
  const initialScore = state.stunt.score;
  dispatchAction(DEMO_ACTIONS.ADD_STUNT_SCORE, { trick: "360 BEAK WHIP", points: 650 });

  assert.ok(state.stunt.score >= initialScore + 650);
  assert.ok(state.stunt.comboMultiplier >= 1.25);
  assert.equal(state.stunt.lastTrick, "360 BEAK WHIP");
  assert.ok(state.stunt.comboTimer > 0);
});

test("Security pursuit accumulates heat, triggers alert, and clears on evasion", () => {
  dispatchAction(DEMO_ACTIONS.CLEAR_SECURITY_HEAT);
  assert.equal(state.security.inPursuit, false);
  assert.equal(state.security.heatLevel, 0);

  // Trigger heat alert
  dispatchAction(DEMO_ACTIONS.TRIGGER_SECURITY_ALERT, { heat: 25 });
  assert.equal(state.security.inPursuit, true);
  assert.ok(state.security.heatLevel >= 25);
  assert.equal(state.security.wantedLevel, 1);

  // Add more heat for higher wanted level
  dispatchAction(DEMO_ACTIONS.TRIGGER_SECURITY_ALERT, { heat: 60 });
  assert.ok(state.security.heatLevel >= 80);
  assert.equal(state.security.wantedLevel, 3);

  // Clear heat
  dispatchAction(DEMO_ACTIONS.CLEAR_SECURITY_HEAT);
  assert.equal(state.security.inPursuit, false);
  assert.equal(state.security.heatLevel, 0);
  assert.equal(state.security.wantedLevel, 0);
});

test("Courier mission lifecycle: start, fragility tick, and completion", () => {
  const mission = COURIER_MISSIONS[0]; // mission_espresso_dash
  dispatchAction(DEMO_ACTIONS.START_COURIER_MISSION, { missionId: mission.id });

  assert.equal(state.courier.status, "in_progress");
  assert.equal(state.courier.activeMissionId, mission.id);
  assert.equal(state.courier.integrityPct, 100);
  assert.equal(state.courier.timeRemainingSec, mission.targetSec);

  // Simulate mission tick using StuntAndPursuitEngine
  const engine = new StuntAndPursuitEngine();
  state.isAirborne = true; // Jumping degrades hot liquid
  engine.tick(0.5);
  state.isAirborne = false;

  assert.ok(state.courier.integrityPct < 100, "Hot liquid espresso integrity must decrease on jumps");
  assert.ok(state.courier.timeRemainingSec < mission.targetSec);

  // Simulate reaching destination
  state.playerX = mission.dropX;
  state.playerZ = mission.dropZ;
  engine.tick(0.016);

  assert.equal(state.courier.status, "completed");
  assert.ok(state.courier.completedMissionIds.includes(mission.id));
});

test("Mystery Cache proximity detection and unlock", () => {
  const cache = MYSTERY_CACHES[0]; // cache_stan_nest
  state.playerX = cache.x;
  state.playerZ = cache.z;

  const engine = new StuntAndPursuitEngine();
  engine.tick(0.016);

  assert.ok(state.activePuzzleCache);
  assert.equal(state.activePuzzleCache.id, cache.id);

  dispatchAction(DEMO_ACTIONS.UNLOCK_MYSTERY_PUZZLE, { cacheId: cache.id });
  const unlocked = state.mysteryCaches.find((c) => c.id === cache.id);
  assert.ok(unlocked && unlocked.unlocked);
});
