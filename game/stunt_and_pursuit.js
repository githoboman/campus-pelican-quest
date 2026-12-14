/**
 * stunt_and_pursuit.js — High-Juice Stunt Scoring Engine, Waymo Near-Miss Detector,
 * Campus Security Bugdroid Pursuit & Courier Mission Physics.
 */

import {
  DEMO_ACTIONS,
  DEMO_EVENTS,
  bus,
  state,
  dispatchAction,
  COURIER_MISSIONS,
  MYSTERY_CACHES,
  BIKE_GARAGE_MODELS,
} from "../contract.js";

export class StuntAndPursuitEngine {
  constructor() {
    this.wasAirborne = false;
    this.airStartTime = 0;
    this.airStartHeading = 0;
    this.totalAirRotation = 0;
    this.lastNearMissTime = -10;
    this.lastInfractionTime = -10;
    this.sirenFlashTimer = 0;
    this.lastPlayerX = 0;
    this.lastPlayerZ = 0;
  }

  tick(dt = 1 / 60) {
    if (dt <= 0) return;

    this._updateStuntEngine(dt);
    this._updateSecurityPursuit(dt);
    this._updateCourierMission(dt);
    this._updateMysteryCacheProximity(dt);

    this.lastPlayerX = state.playerX;
    this.lastPlayerZ = state.playerZ;
  }

  _updateStuntEngine(dt) {
    const stunt = state.stunt;
    const isAirborne = Boolean(state.isAirborne || state.inSlowMoJump);
    const speedMps = Number(state.kinematics?.speedMps) || 0;

    // Combo timer decay
    if (stunt.comboTimer > 0) {
      stunt.comboTimer -= dt;
      if (stunt.comboTimer <= 0) {
        stunt.comboMultiplier = 1.0;
      }
    }

    // Airtime & Airborne Stunt Tracking
    if (isAirborne) {
      if (!this.wasAirborne) {
        this.wasAirborne = true;
        this.airStartTime = state.elapsedTime;
        this.airStartHeading = state.playerHeadingYaw;
        this.totalAirRotation = 0;
      }
      stunt.airTimeSec += dt;
      const dYaw = Math.abs(state.playerHeadingYaw - this.airStartHeading);
      this.totalAirRotation = Math.max(this.totalAirRotation, dYaw * (180 / Math.PI));
    } else {
      if (this.wasAirborne) {
        // Just landed! Evaluate landing stunt
        const airDuration = state.elapsedTime - this.airStartTime;
        if (airDuration >= 1.0) {
          if (this.totalAirRotation >= 270) {
            this._awardStunt("360 BEAK WHIP", 650);
          } else if (this.totalAirRotation >= 135) {
            this._awardStunt("180 AIR REVERSE", 400);
          } else {
            this._awardStunt("MEGA AIRTIME", 450);
          }
        } else if (airDuration >= 0.45) {
          if (this.totalAirRotation >= 135) {
            this._awardStunt("180 AIR HOP", 280);
          } else {
            this._awardStunt("BIG AIR", 200);
          }
        } else if (airDuration >= 0.18) {
          this._awardStunt("CURB OLLIE", 90);
        }
        stunt.airTimeSec = 0.0;
        this.wasAirborne = false;
      }
    }

    // Near-Miss Waymo Detection
    if (Array.isArray(state.waymoPositions) && speedMps > 3.2) {
      for (let i = 0; i < state.waymoPositions.length; i++) {
        const w = state.waymoPositions[i];
        const dx = state.playerX - w.x;
        const dz = state.playerZ - w.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 3.2 && dist > 1.2 && state.elapsedTime - this.lastNearMissTime > 2.8) {
          this.lastNearMissTime = state.elapsedTime;
          stunt.nearMissCount += 1;
          this._awardStunt("WAYMO SLIPSTREAM", 320);
          // High speed close pass adds mild security heat
          if (state.gameMode === "free_roam") {
            dispatchAction(DEMO_ACTIONS.TRIGGER_SECURITY_ALERT, { heat: 18 });
          }
          break;
        }
      }
    }
  }

  _updateSecurityPursuit(dt) {
    const sec = state.security;
    if (!sec.inPursuit) return;

    // Siren strobe
    this.sirenFlashTimer += dt;
    if (this.sirenFlashTimer >= 0.14) {
      this.sirenFlashTimer = 0;
      sec.sirenFlash = !sec.sirenFlash;
    }

    // Security Bot AI navigation towards player
    const dx = state.playerX - sec.botX;
    const dz = state.playerZ - sec.botZ;
    const distToPlayer = Math.sqrt(dx * dx + dz * dz);

    if (distToPlayer > 0.01) {
      const targetYaw = Math.atan2(dx, -dz);
      sec.botHeading += (targetYaw - sec.botHeading) * Math.min(1.0, dt * 3.8);

      // Speed scales with wanted level: Level 1 = 4.2m/s, Level 2 = 5.6m/s, Level 3 = 7.0m/s
      const topSpeed = sec.wantedLevel === 3 ? 7.0 : sec.wantedLevel === 2 ? 5.6 : 4.2;
      sec.botSpeedMps += (topSpeed - sec.botSpeedMps) * Math.min(1.0, dt * 2.5);

      sec.botX += Math.sin(sec.botHeading) * sec.botSpeedMps * dt;
      sec.botZ -= Math.cos(sec.botHeading) * sec.botSpeedMps * dt;
    }

    // Evasion check: player breaks away > 48m
    if (distToPlayer > 48.0) {
      sec.evasionTimer -= dt;
      if (sec.evasionTimer <= 0) {
        this._awardStunt("EVADED CAMPUS SECURITY!", 750);
        dispatchAction(DEMO_ACTIONS.CLEAR_SECURITY_HEAT);
        return;
      }
    } else {
      sec.evasionTimer = Math.min(14.0, sec.evasionTimer + dt * 0.5);
    }

    // Catch check: security catches player (< 1.6m)
    if (distToPlayer < 1.6 && !state.inGym) {
      this._handleSecurityCatch();
    }
  }

  _handleSecurityCatch() {
    dispatchAction(DEMO_ACTIONS.CLEAR_SECURITY_HEAT);
    state.stunt.score = Math.max(0, state.stunt.score - 200);
    state.stunt.comboMultiplier = 1.0;
    bus.emit(DEMO_EVENTS.FHE_NOTIFICATION, {
      title: "CAMPUS SECURITY CITATION",
      message: "Warning issued: Respect campus speed limits! -200 PTS",
    });
  }

  _updateCourierMission(dt) {
    const courier = state.courier;
    if (courier.status !== "in_progress" || !courier.activeMissionId) return;

    const mission = COURIER_MISSIONS.find((m) => m.id === courier.activeMissionId);
    if (!mission) return;

    // Decrement mission timer
    courier.timeRemainingSec -= dt;

    // Check fragility degradation on rough moves or crashes
    const speedMps = Number(state.kinematics?.speedMps) || 0;
    const isJumping = Boolean(state.isAirborne);
    if (isJumping && mission.fragility === "hot_liquid") {
      courier.integrityPct = Math.max(0, courier.integrityPct - dt * 14.0);
    } else if (speedMps > 6.0 && mission.fragility === "silicon_wafer") {
      courier.integrityPct = Math.max(0, courier.integrityPct - dt * 2.5);
    }

    // Failure checks
    if (courier.timeRemainingSec <= 0 || courier.integrityPct <= 0) {
      courier.status = "failed";
      bus.emit(DEMO_EVENTS.COURIER_UPDATED, { courier, mission, failed: true });
      bus.emit(DEMO_EVENTS.FHE_NOTIFICATION, {
        title: "DELIVERY FAILED",
        message: courier.integrityPct <= 0 ? "Payload integrity compromised!" : "Delivery time expired!",
      });
      return;
    }

    // Destination proximity check
    const dx = state.playerX - mission.dropX;
    const dz = state.playerZ - mission.dropZ;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist <= 5.2) {
      // Completed!
      const bonusMultiplier = courier.integrityPct >= 80 ? 1.5 : 1.0;
      const rewardTflops = Math.round(mission.rewardTflops * bonusMultiplier);
      const rewardCusdt = Math.round(mission.rewardCusdt * bonusMultiplier);

      dispatchAction(DEMO_ACTIONS.COMPLETE_COURIER_MISSION, {
        missionId: mission.id,
        rewardTflops,
        rewardCusdt,
      });

      this._awardStunt(`DELIVERY: ${mission.title}`, rewardTflops / 2);

      bus.emit(DEMO_EVENTS.FHE_NOTIFICATION, {
        title: "DELIVERY SUCCESSFUL",
        message: `${mission.title} delivered! +${rewardTflops} TFLOPS & +${rewardCusdt} cUSDT`,
      });
    }
  }

  _updateMysteryCacheProximity() {
    let nearest = null;
    let nearestDist = 999;

    for (const cache of state.mysteryCaches) {
      if (cache.unlocked) continue;
      const dx = state.playerX - cache.x;
      const dz = state.playerZ - cache.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < cache.radiusM && dist < nearestDist) {
        nearestDist = dist;
        nearest = cache;
      }
    }

    state.activePuzzleCache = nearest;
  }

  _awardStunt(name, points = 150) {
    // Model stunt multiplier
    const model = BIKE_GARAGE_MODELS.find((m) => m.id === state.activeBikeModelId);
    const bikeMulti = model ? model.stuntMulti : 1.0;
    const totalPts = Math.round(points * bikeMulti);

    dispatchAction(DEMO_ACTIONS.ADD_STUNT_SCORE, {
      trick: name,
      points: totalPts,
    });
  }
}

export const stuntEngine = new StuntAndPursuitEngine();

if (typeof window !== "undefined") {
  window.STUNT_ENGINE = stuntEngine;
}
