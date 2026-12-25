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
    this.clock = new THREE.Clock();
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
    this.renderer.setAnimationLoop((time) => this.frame(time));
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
    this.clock.getDelta();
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
    this.clock.getDelta();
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
    const delta = Math.min(this.clock.getDelta(), 0.05);
    if (this.running) {
      this.player.update(delta, this.keys, this.followCamera.yaw);
      this.followCamera.update(this.player.position, this.player.yaw, delta);
      this.world.update(this.player.position);
      this.hud.updateMinimap(this.player.position, this.player.yaw, this.world.mapData);
    }
    this.renderer.render(this.scene, this.camera);
    if (time - this.lastTime > 400) {
      this.hud.setFPS(Math.round(1 / Math.max(delta, 0.001)));
      this.lastTime = time;
    }
  }
}
