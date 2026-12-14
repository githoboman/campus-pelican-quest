/**
 * zama_station_and_features.js — 3D Zama FHE Blockchain Station, 3 Mystery Vaults,
 * Autonomous Security Bugdroid Patrol Cart & Courier Mission Beacons.
 */

import * as THREE from "../vendor/three.module.js";
import {
  state,
  MYSTERY_CACHES,
  COURIER_MISSIONS,
} from "../contract.js";

export class ZamaWorldFeatures {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = "ZamaWorldFeaturesGroup";

    this.zamaRings = [];
    this.zamaShield = null;
    this.vaultMeshes = [];
    this.securityBot = null;
    this.sirenLeftLight = null;
    this.sirenRightLight = null;
    this.courierBeacon = null;

    this._buildZamaStation();
    this._buildMysteryVaults();
    this._buildSecurityBot();
    this._buildCourierBeacon();

    this.scene.add(this.root);
  }

  _buildZamaStation() {
    const stationGroup = new THREE.Group();
    stationGroup.name = "Zama_Sepolia_Station";
    // Placed at North Bayshore Compute Plaza (x: 76, z: 12)
    stationGroup.position.set(76.0, 0.0, 12.0);

    // 1. Octagonal Titanium Plinth Base
    const baseGeom = new THREE.CylinderGeometry(4.2, 4.8, 0.45, 8);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x0F172A,
      roughness: 0.35,
      metalness: 0.85,
    });
    const baseMesh = new THREE.Mesh(baseGeom, baseMat);
    baseMesh.position.y = 0.225;
    baseMesh.receiveShadow = true;
    stationGroup.add(baseMesh);

    // Cyan Neon Base Rim
    const rimGeom = new THREE.TorusGeometry(4.4, 0.08, 8, 32);
    rimGeom.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8 });
    const rimMesh = new THREE.Mesh(rimGeom, rimMat);
    rimMesh.position.y = 0.45;
    stationGroup.add(rimMesh);

    // 2. Central Obsidian Cryptographic Core Column
    const colGeom = new THREE.BoxGeometry(1.4, 3.2, 1.4);
    const colMat = new THREE.MeshStandardMaterial({
      color: 0x090D16,
      roughness: 0.2,
      metalness: 0.9,
    });
    const colMesh = new THREE.Mesh(colGeom, colMat);
    colMesh.position.y = 1.9;
    stationGroup.add(colMesh);

    // 3. Floating Holographic FHE Quantum Rings
    const ring1Geom = new THREE.TorusGeometry(1.8, 0.045, 12, 48);
    const ring1Mat = new THREE.MeshBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.88 });
    const ring1 = new THREE.Mesh(ring1Geom, ring1Mat);
    ring1.position.y = 2.4;
    stationGroup.add(ring1);
    this.zamaRings.push({ mesh: ring1, speedX: 0.65, speedY: 0.9 });

    const ring2Geom = new THREE.TorusGeometry(2.1, 0.04, 12, 48);
    const ring2Mat = new THREE.MeshBasicMaterial({ color: 0xE8BE63, transparent: true, opacity: 0.85 });
    const ring2 = new THREE.Mesh(ring2Geom, ring2Mat);
    ring2.position.y = 2.4;
    stationGroup.add(ring2);
    this.zamaRings.push({ mesh: ring2, speedX: -0.45, speedY: -0.75 });

    // 4. Floating Zama Cryptographic Shield Crest
    const shieldGeom = new THREE.OctahedronGeometry(0.55, 0);
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0x38BDF8,
      emissive: 0x0284C7,
      emissiveIntensity: 0.6,
      roughness: 0.15,
      metalness: 0.95,
    });
    this.zamaShield = new THREE.Mesh(shieldGeom, shieldMat);
    this.zamaShield.position.y = 2.4;
    stationGroup.add(this.zamaShield);

    // 5. Vertical Sky Beacon Line
    const beaconGeom = new THREE.CylinderGeometry(0.06, 0.06, 36.0, 8);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x38BDF8,
      transparent: true,
      opacity: 0.35,
    });
    const beaconMesh = new THREE.Mesh(beaconGeom, beaconMat);
    beaconMesh.position.y = 18.0;
    stationGroup.add(beaconMesh);

    // 6. Station Ground Marquee Plaque
    const plaqueCanvas = document.createElement("canvas");
    plaqueCanvas.width = 512;
    plaqueCanvas.height = 128;
    const ctx = plaqueCanvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#090D16";
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 504, 120);
      ctx.font = "bold 32px sans-serif";
      ctx.fillStyle = "#38BDF8";
      ctx.textAlign = "center";
      ctx.fillText("ZAMA FHEVM STATION", 256, 52);
      ctx.font = "bold 22px monospace";
      ctx.fillStyle = "#E8BE63";
      ctx.fillText("SEPOLIA TESTNET · ERC-7984", 256, 94);
    }
    const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
    const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide });
    const plaqueGeom = new THREE.PlaneGeometry(2.4, 0.6);
    const plaqueMesh = new THREE.Mesh(plaqueGeom, plaqueMat);
    plaqueMesh.position.set(0.0, 0.55, 2.8);
    plaqueMesh.rotation.x = -Math.PI / 6;
    stationGroup.add(plaqueMesh);

    this.root.add(stationGroup);
  }

  _buildMysteryVaults() {
    MYSTERY_CACHES.forEach((cache, idx) => {
      const vaultGroup = new THREE.Group();
      vaultGroup.name = `Vault_${cache.id}`;
      vaultGroup.position.set(cache.x, 0.05, cache.z);

      // Pedestal
      const pedGeom = new THREE.CylinderGeometry(1.2, 1.4, 0.35, 12);
      const pedMat = new THREE.MeshStandardMaterial({
        color: 0x1E293B,
        roughness: 0.5,
        metalness: 0.7,
      });
      const pedMesh = new THREE.Mesh(pedGeom, pedMat);
      pedMesh.position.y = 0.175;
      vaultGroup.add(pedMesh);

      // Glowing Ground Ring
      const ringGeom = new THREE.TorusGeometry(1.6, 0.06, 8, 24);
      ringGeom.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8 });
      const ringMesh = new THREE.Mesh(ringGeom, ringMat);
      ringMesh.position.y = 0.08;
      vaultGroup.add(ringMesh);

      // Floating Holographic Vault Cylinder
      const coreGeom = new THREE.CylinderGeometry(0.45, 0.45, 0.9, 8);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x0F172A,
        emissive: 0x0284C7,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.9,
      });
      const coreMesh = new THREE.Mesh(coreGeom, coreMat);
      coreMesh.position.y = 1.1;
      vaultGroup.add(coreMesh);

      // Micro Beacon Column
      const bGeom = new THREE.CylinderGeometry(0.03, 0.03, 12.0, 6);
      const bMat = new THREE.MeshBasicMaterial({
        color: 0x38BDF8,
        transparent: true,
        opacity: 0.4,
      });
      const bMesh = new THREE.Mesh(bGeom, bMat);
      bMesh.position.y = 6.0;
      vaultGroup.add(bMesh);

      this.vaultMeshes.push({
        id: cache.id,
        group: vaultGroup,
        ringMat,
        coreMesh,
        bMesh,
      });

      this.root.add(vaultGroup);
    });
  }

  _buildSecurityBot() {
    this.securityBot = new THREE.Group();
    this.securityBot.name = "Security_Bugdroid_Cart";
    this.securityBot.position.set(-118.0, 0.05, 76.0);

    // Cart Body (Cute rounded patrol cart)
    const bodyGeom = new THREE.BoxGeometry(1.2, 0.65, 1.8);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1E293B,
      roughness: 0.4,
      metalness: 0.6,
    });
    const bodyMesh = new THREE.Mesh(bodyGeom, bodyMat);
    bodyMesh.position.y = 0.55;
    this.securityBot.add(bodyMesh);

    // Bugdroid Green Dome Hood
    const domeGeom = new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const domeMat = new THREE.MeshStandardMaterial({
      color: 0x34A853,
      roughness: 0.3,
      metalness: 0.3,
    });
    const domeMesh = new THREE.Mesh(domeGeom, domeMat);
    domeMesh.position.set(0, 0.88, 0.2);
    this.securityBot.add(domeMesh);

    // Bugdroid Antennae
    const antGeom = new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6);
    const antMat = new THREE.MeshBasicMaterial({ color: 0x34A853 });
    const antL = new THREE.Mesh(antGeom, antMat);
    antL.position.set(-0.2, 1.4, 0.2);
    antL.rotation.z = 0.25;
    const antR = new THREE.Mesh(antGeom, antMat);
    antR.position.set(0.2, 1.4, 0.2);
    antR.rotation.z = -0.25;
    this.securityBot.add(antL);
    this.securityBot.add(antR);

    // Siren Bar (Red & Blue LEDs)
    const barGeom = new THREE.BoxGeometry(0.7, 0.1, 0.16);
    const barMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const barMesh = new THREE.Mesh(barGeom, barMat);
    barMesh.position.set(0, 1.25, -0.3);
    this.securityBot.add(barMesh);

    const lightGeom = new THREE.SphereGeometry(0.1, 8, 8);
    const redMat = new THREE.MeshBasicMaterial({ color: 0xEA4335 });
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8 });

    this.sirenLeftLight = new THREE.Mesh(lightGeom, redMat);
    this.sirenLeftLight.position.set(-0.22, 1.34, -0.3);
    this.securityBot.add(this.sirenLeftLight);

    this.sirenRightLight = new THREE.Mesh(lightGeom, blueMat);
    this.sirenRightLight.position.set(0.22, 1.34, -0.3);
    this.securityBot.add(this.sirenRightLight);

    // 4 Wheels
    const wheelGeom = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 16);
    wheelGeom.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.8 });

    const wFL = new THREE.Mesh(wheelGeom, wheelMat);
    wFL.position.set(-0.62, 0.24, 0.65);
    const wFR = new THREE.Mesh(wheelGeom, wheelMat);
    wFR.position.set(0.62, 0.24, 0.65);
    const wRL = new THREE.Mesh(wheelGeom, wheelMat);
    wRL.position.set(-0.62, 0.24, -0.65);
    const wRR = new THREE.Mesh(wheelGeom, wheelMat);
    wRR.position.set(0.62, 0.24, -0.65);

    this.securityBot.add(wFL);
    this.securityBot.add(wFR);
    this.securityBot.add(wRL);
    this.securityBot.add(wRR);

    this.root.add(this.securityBot);
  }

  _buildCourierBeacon() {
    this.courierBeacon = new THREE.Group();
    this.courierBeacon.name = "Courier_Dropoff_Beacon";
    this.courierBeacon.visible = false;

    // Outer Target Ring
    const ringGeom = new THREE.TorusGeometry(2.4, 0.12, 8, 32);
    ringGeom.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xFBBC05 });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.y = 0.1;
    this.courierBeacon.add(ringMesh);

    // Pulsing Light Pillar
    const colGeom = new THREE.CylinderGeometry(0.08, 0.08, 18.0, 8);
    const colMat = new THREE.MeshBasicMaterial({
      color: 0xFBBC05,
      transparent: true,
      opacity: 0.5,
    });
    const colMesh = new THREE.Mesh(colGeom, colMat);
    colMesh.position.y = 9.0;
    this.courierBeacon.add(colMesh);

    this.root.add(this.courierBeacon);
  }

  update(dt = 1 / 60, elapsedTime = 0) {
    // 1. Animate Zama Station Holographic Rings
    this.zamaRings.forEach((r) => {
      r.mesh.rotation.x += dt * r.speedX;
      r.mesh.rotation.y += dt * r.speedY;
    });
    if (this.zamaShield) {
      this.zamaShield.rotation.y += dt * 1.2;
      this.zamaShield.position.y = 2.4 + Math.sin(elapsedTime * 2.5) * 0.12;
    }

    // 2. Animate Mystery Vault Caches
    this.vaultMeshes.forEach((v) => {
      const cacheData = state.mysteryCaches?.find((c) => c.id === v.id);
      const isUnlocked = cacheData?.unlocked;

      v.coreMesh.rotation.y += dt * (isUnlocked ? 0.3 : 1.5);
      v.coreMesh.position.y = 1.1 + Math.sin(elapsedTime * 2.0 + v.id.length) * 0.08;

      if (isUnlocked) {
        v.ringMat.color.setHex(0x34A853); // Emerald green unlocked
        v.bMesh.visible = false;
      } else {
        v.ringMat.color.setHex(0x38BDF8); // Cyan locked
        v.bMesh.visible = true;
      }
    });

    // 3. Update Security Bugdroid
    if (this.securityBot) {
      const sec = state.security;
      if (sec.inPursuit) {
        this.securityBot.position.set(sec.botX, 0.05, sec.botZ);
        this.securityBot.rotation.y = sec.botHeading;
        this.securityBot.visible = true;

        // Siren flash
        if (sec.sirenFlash) {
          this.sirenLeftLight.material.color.setHex(0xFF0000);
          this.sirenRightLight.material.color.setHex(0x0033FF);
        } else {
          this.sirenLeftLight.material.color.setHex(0x330000);
          this.sirenRightLight.material.color.setHex(0x000033);
        }
      } else {
        // Parked peacefully at Android Lawn
        this.securityBot.position.set(-118.0, 0.05, 76.0);
        this.securityBot.rotation.y = 0;
        this.sirenLeftLight.material.color.setHex(0x330000);
        this.sirenRightLight.material.color.setHex(0x000033);
      }
    }

    // 4. Update Courier Beacon
    if (this.courierBeacon) {
      const courier = state.courier;
      if (courier.status === "in_progress" && courier.activeMissionId) {
        const mission = COURIER_MISSIONS.find((m) => m.id === courier.activeMissionId);
        if (mission) {
          this.courierBeacon.position.set(mission.dropX, 0.05, mission.dropZ);
          this.courierBeacon.visible = true;
          this.courierBeacon.rotation.y += dt * 1.8;
        }
      } else {
        this.courierBeacon.visible = false;
      }
    }
  }
}
