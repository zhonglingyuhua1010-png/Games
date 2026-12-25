import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const PLAYER_RADIUS = 0.48;

export class PlayerController {
  constructor(scene, colliders) {
    this.colliders = colliders;
    this.position = new THREE.Vector3(0, 0, 5);
    this.yaw = Math.PI;
    this.verticalVelocity = 0;
    this.onGround = true;
    this.walkTime = 0;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    this.createModel();
    scene.add(this.group);
  }

  createModel() {
    const shirt = new THREE.MeshStandardMaterial({ color: "#e5aa54", flatShading: true });
    const pants = new THREE.MeshStandardMaterial({ color: "#405c61", flatShading: true });
    const skin = new THREE.MeshStandardMaterial({ color: "#b87855", flatShading: true });
    const addPart = (geometry, material, position) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      this.group.add(mesh);
      return mesh;
    };

    addPart(new THREE.CylinderGeometry(0.28, 0.35, 0.85, 7), shirt, [0, 1.3, 0]);
    addPart(new THREE.SphereGeometry(0.28, 8, 6), skin, [0, 1.95, 0]);
    addPart(new THREE.BoxGeometry(0.55, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: "#d8d1b3", flatShading: true }), [0, 2.15, 0]);
    this.leftLeg = addPart(new THREE.CylinderGeometry(0.13, 0.12, 0.72, 6), pants, [-0.17, 0.43, 0]);
    this.rightLeg = addPart(new THREE.CylinderGeometry(0.13, 0.12, 0.72, 6), pants, [0.17, 0.43, 0]);
    this.leftArm = addPart(new THREE.CylinderGeometry(0.1, 0.12, 0.68, 6), shirt, [-0.4, 1.3, 0]);
    this.rightArm = addPart(new THREE.CylinderGeometry(0.1, 0.12, 0.68, 6), shirt, [0.4, 1.3, 0]);
  }

  jump() {
    if (!this.onGround) return;
    this.verticalVelocity = 6.7;
    this.onGround = false;
  }

  update(delta, keys, cameraYaw) {
    const forwardInput = Number(keys.has("KeyW") || keys.has("ArrowUp")) - Number(keys.has("KeyS") || keys.has("ArrowDown"));
    const rightInput = Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
    const inputLength = Math.hypot(forwardInput, rightInput);
    if (inputLength > 0) {
      const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 8.3 : 4.5;
      const forwardX = -Math.sin(cameraYaw);
      const forwardZ = -Math.cos(cameraYaw);
      const rightX = Math.cos(cameraYaw);
      const rightZ = -Math.sin(cameraYaw);
      const moveX = (forwardX * forwardInput + rightX * rightInput) / inputLength;
      const moveZ = (forwardZ * forwardInput + rightZ * rightInput) / inputLength;
      const nextX = this.position.x + moveX * speed * delta;
      const nextZ = this.position.z + moveZ * speed * delta;
      if (!this.collides(nextX, this.position.z)) this.position.x = nextX;
      if (!this.collides(this.position.x, nextZ)) this.position.z = nextZ;
      this.yaw = Math.atan2(-moveX, -moveZ);
      this.walkTime += delta * (speed > 5 ? 13 : 9);
    } else {
      this.walkTime *= Math.max(0, 1 - delta * 8);
    }

    this.verticalVelocity -= 18 * delta;
    this.position.y += this.verticalVelocity * delta;
    if (this.position.y <= 0) {
      this.position.y = 0;
      this.verticalVelocity = 0;
      this.onGround = true;
    }
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
    const swing = inputLength > 0 && this.onGround ? Math.sin(this.walkTime) * 0.48 : 0;
    this.leftLeg.rotation.x = swing;
    this.rightLeg.rotation.x = -swing;
    this.leftArm.rotation.x = -swing * 0.7;
    this.rightArm.rotation.x = swing * 0.7;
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
