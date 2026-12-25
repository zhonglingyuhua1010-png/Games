import test from "node:test";
import assert from "node:assert/strict";
import { getPitchPositionOffset, updatePitchFromMouse } from "../src/camera/pitchMath.mjs";

function finalViewElevation(pitch, distance) {
  const cameraY = 1.2 + getPitchPositionOffset(pitch, distance);
  const targetY = 1.45;
  const horizontalDistance = Math.cos(pitch) * distance;
  return Math.atan2(targetY - cameraY, horizontalDistance);
}

test("mouse up raises the lookAt view toward the sky", () => {
  const initialPitch = 0.16;
  const movedPitch = updatePitchFromMouse(initialPitch, -100, 0.5);
  assert.ok(finalViewElevation(movedPitch, 7) > finalViewElevation(initialPitch, 7));
});

test("mouse down lowers the lookAt view toward the ground", () => {
  const initialPitch = 0.16;
  const movedPitch = updatePitchFromMouse(initialPitch, 100, 0.5);
  assert.ok(finalViewElevation(movedPitch, 7) < finalViewElevation(initialPitch, 7));
});

test("pitch stops immediately when mouse movement stops", () => {
  const pitch = updatePitchFromMouse(0.16, -100, 0.5);
  assert.equal(updatePitchFromMouse(pitch, 0, 0.5), pitch);
});
