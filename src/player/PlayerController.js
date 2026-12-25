import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { loadModel } from "../assets/modelLoader.js";

const PLAYER_RADIUS = 0.42;
const WALK_SPEED = 3.3;
const RUN_SPEED = 6.2;

export class PlayerController {
  constructor(scene, colliders) {
    this.colliders = colliders;
    this.position = new THREE.Vector3(0, 0, 5);
    this.yaw = 0;
    this.facingYaw = 0;
    this.horizontalVelocity = new THREE.Vector3();
    this.verticalVelocity = 0;
    this.onGround = true;
    this.walkTime = 0;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    this.createModel();
    scene.add(this.group);
  }

  createModel() {
    const url = new URL("../../assets/models/player.glb", import.meta.url);
    loadModel(url.href).then((model) => {
      model.name = "PedestrianArt";
      model.traverse((object) => {
        if (object.isMesh) object.castShadow = object.receiveShadow = true;
      });
      this.group.add(model);
      this.torso = model.getObjectByName("TorsoNeckHead");
      this.leftLeg = model.getObjectByName("LeftLegPivot");
      this.rightLeg = model.getObjectByName("RightLegPivot");
      this.leftArm = model.getObjectByName("LeftArmPivot");
      this.rightArm = model.getObjectByName("RightArmPivot");
    }).catch((error) => {
      console.error("Could not load original pedestrian model; using fallback.", error);
      this.createFallbackModel();
    });
  }

  createFallbackModel() {
    const shirt = new THREE.MeshStandardMaterial({ color: "#e5aa54", flatShading: true });
    const pants = new THREE.MeshStandardMaterial({ color: "#405c61", flatShading: true });
    const skin = new THREE.MeshStandardMaterial({ color: "#b87855", flatShading: true });
    const hat = new THREE.MeshStandardMaterial({ color: "#d8d1b3", flatShading: true });
    const addPart = (geometry, material, position, parent = this.group) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };

    this.torso = new THREE.Group();
    this.torso.position.y = 1.18;
    this.group.add(this.torso);
    addPart(new THREE.CylinderGeometry(0.28, 0.36, 0.82, 8), shirt, [0, 0, 0], this.torso);
    addPart(new THREE.SphereGeometry(0.28, 10, 7), skin, [0, 0.66, 0], this.torso);
    addPart(new THREE.CylinderGeometry(0.31, 0.31, 0.09, 10), hat, [0, 0.88, 0], this.torso);
    addPart(new THREE.CylinderGeometry(0.2, 0.22, 0.22, 8), hat, [0, 1.02, 0], this.torso);

    const eyeMaterial = new THREE.MeshBasicMaterial({ color: "#30251f" });
    addPart(new THREE.SphereGeometry(0.025, 5, 4), eyeMaterial, [-0.085, 0.69, 0.26], this.torso);
    addPart(new THREE.SphereGeometry(0.025, 5, 4), eyeMaterial, [0.085, 0.69, 0.26], this.torso);

    this.leftLeg = new THREE.Group();
    this.rightLeg = new THREE.Group();
    this.leftLeg.position.set(-0.17, 0.82, 0);
    this.rightLeg.position.set(0.17, 0.82, 0);
    this.group.add(this.leftLeg, this.rightLeg);
    addPart(new THREE.CylinderGeometry(0.13, 0.115, 0.48, 7), pants, [0, -0.24, 0], this.leftLeg);
    addPart(new THREE.CylinderGeometry(0.13, 0.115, 0.48, 7), pants, [0, -0.24, 0], this.rightLeg);
    addPart(new THREE.BoxGeometry(0.2, 0.13, 0.34), new THREE.MeshStandardMaterial({ color: "#d7c6a5", flatShading: true }), [0, -0.48, 0.08], this.leftLeg);
    addPart(new THREE.BoxGeometry(0.2, 0.13, 0.34), new THREE.MeshStandardMaterial({ color: "#d7c6a5", flatShading: true }), [0, -0.48, 0.08], this.rightLeg);

    this.leftArm = new THREE.Group();
    this.rightArm = new THREE.Group();
    this.leftArm.position.set(-0.39, 1.53, 0);
    this.rightArm.position.set(0.39, 1.53, 0);
    this.group.add(this.leftArm, this.rightArm);
    addPart(new THREE.CylinderGeometry(0.1, 0.12, 0.56, 7), shirt, [0, -0.26, 0], this.leftArm);
    addPart(new THREE.CylinderGeometry(0.1, 0.12, 0.56, 7), shirt, [0, -0.26, 0], this.rightArm);
  }

  jump() {
    if (!this.onGround) return;
    this.verticalVelocity = 5.7;
    this.onGround = false;
  }

  update(delta, keys, cameraYaw) {
    const forwardInput = Number(keys.has("KeyW") || keys.has("ArrowUp")) - Number(keys.has("KeyS") || keys.has("ArrowDown"));
    const rightInput = Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
    const inputLength = Math.min(1, Math.hypot(forwardInput, rightInput));
    let moveX = 0;
    let moveZ = 0;
    if (inputLength > 0) {
      const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? RUN_SPEED : WALK_SPEED;
      const forwardX = -Math.sin(cameraYaw);
      const forwardZ = -Math.cos(cameraYaw);
      const rightX = Math.cos(cameraYaw);
      const rightZ = -Math.sin(cameraYaw);
      moveX = (forwardX * forwardInput + rightX * rightInput) / Math.max(1, Math.hypot(forwardInput, rightInput));
      moveZ = (forwardZ * forwardInput + rightZ * rightInput) / Math.max(1, Math.hypot(forwardInput, rightInput));
      this.yaw = Math.atan2(moveX, moveZ);
    }

    const targetSpeed = inputLength > 0 ? (keys.has("ShiftLeft") || keys.has("ShiftRight") ? RUN_SPEED : WALK_SPEED) : 0;
    const targetVelocityX = moveX * targetSpeed;
    const targetVelocityZ = moveZ * targetSpeed;
    const response = inputLength > 0 ? 20 : 15;
    this.horizontalVelocity.x = THREE.MathUtils.damp(this.horizontalVelocity.x, targetVelocityX, response, delta);
    this.horizontalVelocity.z = THREE.MathUtils.damp(this.horizontalVelocity.z, targetVelocityZ, response, delta);
    const nextX = this.position.x + this.horizontalVelocity.x * delta;
    const nextZ = this.position.z + this.horizontalVelocity.z * delta;
    if (!this.collides(nextX, this.position.z)) this.position.x = nextX;
    else this.horizontalVelocity.x = 0;
    if (!this.collides(this.position.x, nextZ)) this.position.z = nextZ;
    else this.horizontalVelocity.z = 0;

    const horizontalSpeed = Math.hypot(this.horizontalVelocity.x, this.horizontalVelocity.z);
    if (horizontalSpeed > 0.16) {
      const targetYaw = Math.atan2(this.horizontalVelocity.x, this.horizontalVelocity.z);
      const yawDelta = Math.atan2(Math.sin(targetYaw - this.facingYaw), Math.cos(targetYaw - this.facingYaw));
      this.facingYaw += yawDelta * (1 - Math.exp(-delta * 12));
      this.walkTime += delta * (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 12 : 8);
    }

    this.verticalVelocity -= 16 * delta;
    this.position.y += this.verticalVelocity * delta;
    if (this.position.y <= 0) {
      this.position.y = 0;
      this.verticalVelocity = 0;
      this.onGround = true;
    }
    this.group.position.copy(this.position);
    this.group.rotation.y = this.facingYaw;
    const gait = this.onGround ? Math.min(1, horizontalSpeed / RUN_SPEED) : 0.12;
    const swing = Math.sin(this.walkTime) * gait * 0.62;
    if (this.leftLeg) this.leftLeg.rotation.x = swing;
    if (this.rightLeg) this.rightLeg.rotation.x = -swing;
    if (this.leftArm) this.leftArm.rotation.x = -swing * 0.68 - (this.onGround ? 0 : -0.35);
    if (this.rightArm) this.rightArm.rotation.x = swing * 0.68 - (this.onGround ? 0 : -0.35);
    if (this.torso) this.torso.rotation.x = this.onGround ? 0 : -0.08;
  }

  collides(x, z) {
    for (const box of this.colliders) {
      const nearestX = THREE.MathUtils.clamp(x, box.minX, box.maxX);
      const nearestZ = THREE.MathUtils.clamp(z, box.minZ, box.maxZ);
      if ((x - nearestX) ** 2 + (z - nearestZ) ** 2 < PLAYER_RADIUS ** 2) return true;
    }
    return false;
  }
}
