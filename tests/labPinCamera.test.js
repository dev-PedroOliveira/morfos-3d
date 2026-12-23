import assert from 'node:assert/strict';
import test from 'node:test';
import { getLabPinCamera } from '../src/utils/camera.js';

test('the camera set for the pin wins over the generic front view', () => {
  const camera = { position: [1, 2, 3], target: [0, 1, 0] };
  assert.deepEqual(getLabPinCamera({ camera, position: [9, 9, 9] }), camera);
});

test('pins without a camera get a front view of their point', () => {
  assert.deepEqual(getLabPinCamera({ pin: [0.1, 0.2, 0.3] }).target, [0.1, 0.2, 0.3]);
  assert.deepEqual(getLabPinCamera({ pin2d: [0.1, 0.2] }).target, [0.1, 0.2, 0.08]);
  assert.equal(getLabPinCamera({ id: 'sem-ponto' }), null);
});
