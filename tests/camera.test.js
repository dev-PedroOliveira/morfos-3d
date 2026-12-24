import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import {
  getCutViewCamera,
  getDetachedSelectionCamera,
  getExplodeZoom,
  getPresetCamera,
  resolveCameraGoal,
} from '../src/utils/camera.js';
import { createClipPlane, isPointClipped } from '../src/utils/cutPlane.js';
import { getExplodedHeightScale } from '../src/utils/explode.js';

const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} ≠ ${b}`));
const distanceOf = ({ position, target }) =>
  Math.hypot(...position.map((v, i) => v - target[i]));

test('ir e voltar no controle de Separação devolve a câmera original', () => {
  const start = { position: [-0.4, 1.3, -2.1], target: [0.05, 0.9, 0] };
  const steps = [0, 0.13, 0.5, 1, 0.77, 0.2, 0];
  let camera = start;
  for (let i = 1; i < steps.length; i++) {
    const [from, to] = [steps[i - 1], steps[i]];
    camera = resolveCameraGoal(
      {
        rescale: {
          zoom: getExplodeZoom(to) / getExplodeZoom(from),
          height: getExplodedHeightScale(to) / getExplodedHeightScale(from),
        },
      },
      camera,
    );
  }
  near(camera.position, start.position);
  near(camera.target, start.target);
});

test('keepDirection ajusta o enquadramento sem sair de trás do corpo', () => {
  const back = getPresetCamera('back');
  const front = getPresetCamera('front');
  const goal = resolveCameraGoal({ ...front, keepDirection: true }, back);
  assert.ok(goal.position[2] < 0);
  near(goal.target, front.target);
  assert.ok(Math.abs(distanceOf(goal) - distanceOf(front)) < 1e-9);
});

test('around gira em volta da peça só quando a câmera já está perto dela', () => {
  const around = [0.09, 0.66, 0];
  const command = { ...getPresetCamera('back'), around };
  const close = { position: [0.09, 0.7, 0.6], target: around };
  const goal = resolveCameraGoal(command, close);
  near(goal.target, around);
  assert.ok(goal.position[2] < 0);
  assert.ok(Math.abs(distanceOf(goal) - distanceOf(close)) < 1e-9);

  const whole = resolveCameraGoal(command, getPresetCamera('front'));
  near(whole.target, command.target);
});

test('a câmera do corte fica do lado removido, nos três eixos', () => {
  const base = getPresetCamera('front');
  ['x', 'y', 'z'].forEach((axis, index) => {
    for (const inverted of [false, true]) {
      const cut = { axis, inverted, position: 0.2 };
      const camera = getCutViewCamera(cut, base);
      assert.ok(isPointClipped(new Vector3(...camera.position), createClipPlane(cut)), axis);
      assert.equal(camera.target[index], 0.2);
      assert.ok(Math.abs(distanceOf(camera) - distanceOf(base)) < 1e-9);
    }
  });
});

test('peças retiradas em conjunto cabem inteiras na altura da tela', () => {
  const tan = Math.tan((21 * Math.PI) / 180);
  for (const height of [0.2, 0.6, 1.72]) {
    const box = { min: [-0.1, 0, -0.05], max: [0.1, height, 0.05] };
    const camera = getDetachedSelectionCamera(box, [0.4, 0, 0]);
    assert.ok((distanceOf(camera) - 0.05) * tan * 2 > height * 1.05, `${height}`);
  }
});
