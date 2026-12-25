import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

function segmentBoxHit(start, end, box, padding) {
  const min = [box.minX - padding, (box.minY ?? 0) - padding, box.minZ - padding];
  const max = [box.maxX + padding, (box.maxY ?? 30) + padding, box.maxZ + padding];
  const origin = [start.x, start.y, start.z];
  const direction = [end.x - start.x, end.y - start.y, end.z - start.z];
  let near = 0;
  let far = 1;

  for (let axis = 0; axis < 3; axis++) {
    if (Math.abs(direction[axis]) < 1e-6) {
      if (origin[axis] < min[axis] || origin[axis] > max[axis]) return null;
      continue;
    }
    let first = (min[axis] - origin[axis]) / direction[axis];
    let last = (max[axis] - origin[axis]) / direction[axis];
    if (first > last) [first, last] = [last, first];
    near = Math.max(near, first);
    far = Math.min(far, last);
    if (near > far) return null;
  }
  return near >= 0 && near <= 1 ? near : null;
}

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
    const desired = this.desiredPosition(playerPosition);
    this.position.copy(this.clipPosition(desired));
    this.camera.position.copy(this.position);
    this.camera.lookAt(this.target);
  }

  desiredPosition(playerPosition) {
    const horizontal = Math.cos(this.pitch) * this.distance;
    this.offset.set(Math.sin(this.yaw) * horizontal, Math.sin(this.pitch) * this.distance + 1.2, Math.cos(this.yaw) * horizontal);
    return new THREE.Vector3(playerPosition.x + this.offset.x, playerPosition.y + this.offset.y, playerPosition.z + this.offset.z);
  }

  clipPosition(desired) {
    const direction = desired.clone().sub(this.target);
    let nearestHit = 1;
    for (const box of this.colliders) {
      const hit = segmentBoxHit(this.target, desired, box, 0.3);
      if (hit !== null && hit < nearestHit) nearestHit = hit;
    }
    return this.target.clone().addScaledVector(direction, Math.max(0.12, nearestHit - 0.045));
  }

  update(playerPosition, playerYaw, delta) {
    this.target.set(playerPosition.x, playerPosition.y + 1.45, playerPosition.z);
    const desired = this.desiredPosition(playerPosition);
    const clipped = this.clipPosition(desired);
    const smoothing = 1 - Math.exp(-delta * 9);
    if (clipped.distanceToSquared(this.target) < this.position.distanceToSquared(this.target)) this.position.copy(clipped);
    else this.position.lerp(clipped, smoothing);
    this.camera.position.copy(this.position);
    this.camera.lookAt(this.target);
  }
}
