import assert from 'node:assert/strict';
import test from 'node:test';
import { BONE_LANDMARKS_BY_BASE_NAME, findPlacedLandmark } from '../src/data/boneLandmarks.js';
import { getLandmarkCamera } from '../src/utils/camera.js';

test('a landmark found by the search gets its 3D point from the loaded bone', () => {
  const [definition] = BONE_LANDMARKS_BY_BASE_NAME.Femur;
  const femur = {
    id: 'Femur.l',
    system: 'skeletal',
    bounds: { min: [0, 0.4, -0.05], max: [0.15, 0.9, 0.05] },
  };
  assert.equal(definition.position, undefined);
  const camera = getLandmarkCamera(findPlacedLandmark(femur, definition.id));
  assert.ok([...camera.position, ...camera.target].every(Number.isFinite));
  assert.equal(findPlacedLandmark(femur, 'inexistente'), null);
});
