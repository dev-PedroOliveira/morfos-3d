import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { getInsetView, normalizeInsets } from '../src/utils/viewportInsets.js';

test('without insets the camera view is left alone', () => {
  assert.equal(getInsetView({ width: 800, height: 600, insets: normalizeInsets(null) }), null);
});

test('camera target lands in the centre of the free area', () => {
  const [width, height] = [1000, 800];
  const insets = { top: 60, right: 300, bottom: 140, left: 20 };
  const view = getInsetView({ width, height, insets });
  const camera = new PerspectiveCamera(42, width / height, 0.01, 30);
  camera.position.set(0, 0, 3);
  camera.setViewOffset(view.fullWidth, view.fullHeight, view.x, view.y, view.width, view.height);
  camera.updateMatrixWorld();
  const toScreen = (v) => {
    v.project(camera);
    return [((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height];
  };
  const [x, y] = toScreen(new Vector3(0, 0, 0));
  assert.ok(Math.abs(x - (20 + 680 / 2)) < 1e-6);
  assert.ok(Math.abs(y - (60 + 600 / 2)) < 1e-6);
  // Sem distorção: a mesma medida ocupa os mesmos px na horizontal e na vertical
  const [dx] = toScreen(new Vector3(0.1, 0, 0));
  const [, dy] = toScreen(new Vector3(0, 0.1, 0));
  assert.ok(Math.abs(dx - x - (y - dy)) < 1e-6);
});
