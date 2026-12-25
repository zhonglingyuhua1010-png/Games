export const MIN_PITCH = -0.35;
export const MAX_PITCH = 0.8;

export function updatePitchFromMouse(pitch, movementY, sensitivity) {
  const nextPitch = pitch - movementY * sensitivity * 0.002;
  return Math.min(MAX_PITCH, Math.max(MIN_PITCH, nextPitch));
}

export function getPitchPositionOffset(pitch, distance) {
  return -Math.sin(pitch) * distance;
}
