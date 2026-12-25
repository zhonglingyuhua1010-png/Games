import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { createWorld } from "../world/createWorld.js";
import { PlayerController } from "../player/PlayerController.js";
import { FollowCamera } from "../camera/FollowCamera.js";

export class Game {
  constructor(canvas, hud) {
    this.canvas = canvas;
    this.hud = hud;
    this.running = false;
    this.started = false;
    this.lastTime = 0;
    this.sensitivity = 0.5;
    this.frameLimit = this.loadFrameLimit();
    this.lastUpdateTime = 0;
    this.lastRenderTime = -Infinity;
    this.fpsFrameCount = 0;
    this.fpsSampleTime = 0;
  }

  initialize() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#91c9ce");
    this.scene.fog = new THREE.Fog("#91c9ce", 85, 205);
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 230);

    this.world = createWorld(this.scene);
    this.player = new PlayerController(this.scene, this.world.colliders);
    this.followCamera = new FollowCamera(this.camera, this.world.colliders);
    this.followCamera.snapTo(this.player.position, this.player.yaw);
    this.bindInput();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.lastUpdateTime = performance.now();
    this.fpsSampleTime = this.lastUpdateTime;
    this.syncFrameLimitControl();
    requestAnimationFrame((time) => this.frame(time));
  }

  loadFrameLimit() {
    const saved = localStorage.getItem("graphics.frameLimit");
    return saved === null || ["30", "60", "120", "144", "unlimited"].includes(saved) ? (saved ?? "unlimited") : "unlimited";
  }

  syncFrameLimitControl() {
    const control = document.querySelector("#frame-rate");
    if (control) control.value = this.frameLimit;
  }

  setFrameLimit(value) {
    if (!["30", "60", "120", "144", "unlimited"].includes(value)) return;
    this.frameLimit = value;
    localStorage.setItem("graphics.frameLimit", value);
  }

  bindInput() {
    this.keys = new Set();
    window.addEventListener("keydown", (event) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
      this.keys.add(event.code);
      if (event.code === "Escape" && this.started) {
        if (this.hud.settingsOpen) return;
        this.running ? this.pause() : this.resume();
      }
      if (event.code === "Space" && this.running) this.player.jump();
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
    window.addEventListener("blur", () => {
      this.keys.clear();
      if (this.running) this.pause();
    });
    document.addEventListener("mousemove", (event) => {
      if (!this.running || document.pointerLockElement !== this.canvas) return;
      this.followCamera.rotate(event.movementX, event.movementY, this.sensitivity);
    });
    this.canvas.addEventListener("click", () => {
      if (this.running && document.pointerLockElement !== this.canvas) this.canvas.requestPointerLock?.();
    });
    document.addEventListener("pointerlockchange", () => {
      if (this.running && document.pointerLockElement !== this.canvas) this.hud.showToast("点击画面可重新锁定鼠标视角");
    });
  }

  start() {
    this.started = true;
    this.running = true;
    this.hud.showGame();
    this.canvas.requestPointerLock?.();
    this.lastUpdateTime = performance.now();
  }

  pause() {
    this.running = false;
    document.exitPointerLock?.();
    this.hud.showPause();
  }

  resume() {
    this.running = true;
    this.hud.showGame();
    this.canvas.requestPointerLock?.();
    this.lastUpdateTime = performance.now();
  }

  returnToMenu() {
    this.running = false;
    this.started = false;
    document.exitPointerLock?.();
    this.hud.showMenu();
  }

  setSensitivity(value) { this.sensitivity = value; }
  setCameraDistance(value) { this.followCamera.setDistance(value); }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  frame(time) {
    requestAnimationFrame((nextTime) => this.frame(nextTime));

    const interval = this.frameLimit === "unlimited" ? 0 : 1000 / Number(this.frameLimit);
    if (interval > 0 && time - this.lastRenderTime + 0.1 < interval) return;

    const delta = this.running
      ? Math.min(Math.max((time - this.lastUpdateTime) / 1000, 0), 0.1)
      : 0;
    this.lastUpdateTime = time;
    this.lastRenderTime = time;

    if (this.running) {
      this.player.update(delta, this.keys, this.followCamera.yaw);
      this.followCamera.update(this.player.position, this.player.yaw, delta);
      this.world.update(this.player.position);
      this.hud.updateMinimap(this.player.position, this.player.yaw, this.world.mapData);
    }
    this.renderer.render(this.scene, this.camera);

    this.fpsFrameCount++;
    if (time - this.fpsSampleTime >= 500) {
      const measuredFps = Math.round((this.fpsFrameCount * 1000) / (time - this.fpsSampleTime));
      this.hud.setFPS(measuredFps);
      this.fpsFrameCount = 0;
      this.fpsSampleTime = time;
    }
  }
}
