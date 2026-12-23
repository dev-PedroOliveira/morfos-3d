import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseClearView, getCandidateDirections } from '../src/utils/clearView.js';
import { getLandmarkCamera } from '../src/utils/camera.js';

const clear = { others: 0, self: 0, behind: 0 };

test('original view is kept when the landmark is already free', () => {
  assert.equal(chooseClearView([{ ...clear, tilt: 0 }, { ...clear, tilt: 15 }]), 0);
});

test('smallest turn that frees the landmark wins', () => {
  const views = [
    { ...clear, others: 1, tilt: 0 },
    { ...clear, others: 0.9, tilt: 15 },
    { ...clear, tilt: 45 },
    { ...clear, tilt: 75 },
  ];
  assert.equal(chooseClearView(views), 2);
});

test('view blocked by the bone itself is never preferred over a ghostable piece', () => {
  const views = [
    { ...clear, others: 1, tilt: 0 },
    { ...clear, self: 1, tilt: 15 },
  ];
  assert.equal(chooseClearView(views), 0);
});

test('candidate directions are unit vectors, start at the original and avoid the poles', () => {
  const [first, ...others] = getCandidateDirections([0, 0, 2]);
  assert.deepEqual(first.direction.map((v) => Math.round(v * 1e6) / 1e6 + 0), [0, 0, 1]);
  for (const { direction } of others) {
    assert.ok(Math.abs(Math.hypot(...direction) - 1) < 1e-9);
    assert.ok(Math.abs(direction[1]) <= 0.97);
  }
});

test('landmark camera carries the point the stage must keep in sight', () => {
  const cam = getLandmarkCamera({ id: 'x', position: [0.1, 1, 0], dir: [0, 0, 1] }, [0.5, 0, 0]);
  assert.deepEqual(cam.focus, { type: 'landmark', id: 'x', point: [0.6, 1, 0] });
});
