import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

export class FollowCamera {
  constructor(camera, colliders) {
    this.camera = camera;
    this.colliders = colliders;
    this.yaw = 0;
    this.pitch = 0.16;
    this.distance = 7;
    this.target = new THREE.Vector3();
    this.position = new THREE.Vector3();
    this.offset = new THREE.Vector3();
  }

  setDistance(value) { this.distance = value; }

  rotate(movementX, movementY, sensitivity) {
    this.yaw -= movementX * sensitivity * 0.0025;
    this.pitch = THREE.MathUtils.clamp(this.pitch - movementY * sensitivity * 0.002, -0.35, 0.8);
  }

  snapTo(playerPosition, playerYaw) {
    this.yaw = playerYaw;
    this.target.set(playerPosition.x, playerPosition.y + 1.45, playerPosition.z);
    this.position.copy(this.desiredPosition(playerPosition));
    this.camera.position.copy(this.position);
    this.camera.lookAt(this.target);
  }

  desiredPosition(playerPosition) {
    const horizontal = Math.cos(this.pitch) * this.distance;
    this.offset.set(Math.sin(this.yaw) * horizontal, Math.sin(this.pitch) * this.distance + 1.2, Math.cos(this.yaw) * horizontal);
    return new THREE.Vector3(playerPosition.x + this.offset.x, playerPosition.y + this.offset.y, playerPosition.z + this.offset.z);
  }

  update(playerPosition, playerYaw, delta) {
    this.target.set(playerPosition.x, playerPosition.y + 1.45, playerPosition.z);
    const desired = this.desiredPosition(playerPosition);
    const dx = desired.x - this.target.x;
    const dz = desired.z - this.target.z;
    let safeDistance = Math.hypot(dx, dz);
    const steps = 18;
    for (let i = 1; i <= steps; i++) {
      const distance = (safeDistance * i) / steps;
      const x = this.target.x + (dx / safeDistance) * distance;
      const z = this.target.z + (dz / safeDistance) * distance;
      if (this.colliders.some((box) => x > box.minX - 0.2 && x < box.maxX + 0.2 && z > box.minZ - 0.2 && z < box.maxZ + 0.2)) {
        safeDistance = Math.max(1.3, distance - 0.55);
        break;
      }
    }
    const ratio = safeDistance / Math.hypot(dx, dz);
    desired.x = this.target.x + dx * ratio;
    desired.z = this.target.z + dz * ratio;
    const smoothing = 1 - Math.exp(-delta * 9);
    this.position.lerp(desired, smoothing);
    this.camera.position.copy(this.position);
    this.camera.lookAt(this.target);
  }
}
