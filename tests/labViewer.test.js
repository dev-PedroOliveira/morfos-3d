import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { getLandmarksForStructure } from '../src/data/boneLandmarks.js';
import { LAB_SPECIMENS } from '../src/data/labSpecimens.js';
import {
  fitLabCamera,
  getLabCamera,
  getLabFreeAreas,
  LAB_FRAME_BOXES,
} from '../src/utils/labFraming.js';
import { DEPTH_RANGE, isPinHidden, unpackDepth } from '../src/utils/pinVisibility.js';

const PHONES = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
];

function toScreen([x, y, z], { position, target }, { width, height }) {
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const unit = (a) => a.map((v) => v / Math.hypot(...a));
  const forward = unit(sub(target, position));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const ray = sub([x, y, z], position);
  const tan = Math.tan((42 * Math.PI) / 360);
  const depth = dot(ray, forward);
  return [
    ((dot(ray, right) / (depth * tan * (width / height)) + 1) / 2) * width,
    ((1 - dot(ray, up) / (depth * tan)) / 2) * height,
  ];
}

test('todas as peças têm caixa de enquadramento', () => {
  for (const { id } of LAB_SPECIMENS) assert.equal(LAB_FRAME_BOXES[id]?.length, 6, id);
});

test('P1-23: no celular, todos os pins abrem dentro da tela e fora dos controles', () => {
  for (const viewport of PHONES) {
    const view = { innerWidth: viewport.width, innerHeight: viewport.height };
    const areas = getLabFreeAreas(viewport);
    for (const specimen of LAB_SPECIMENS) {
      const camera = getLabCamera(specimen.id, specimen.defaultCamera, view);
      const points = specimen.pins
        .filter((pin) => Array.isArray(pin.pin2d))
        .map((pin) => toScreen([...pin.pin2d, 0], camera, viewport));
      const fits = areas.some((area) =>
        points.every(
          ([x, y]) =>
            x >= area.left - 1 && x <= area.right + 1 && y >= area.top - 1 && y <= area.bottom + 1,
        ),
      );
      assert.ok(fits, `${specimen.id} em ${viewport.width}x${viewport.height}`);
    }
  }
});

test('P1-23: o desktop mantém a câmera calibrada', () => {
  const camera = { position: [0, 0.92, 1.55], target: [0, 0.9, 0] };
  const viewport = { width: 1024, height: 768 };
  assert.equal(fitLabCamera(camera, LAB_FRAME_BOXES.head_sagittal, viewport), camera);
  const view = { innerWidth: 1440, innerHeight: 900 };
  assert.equal(getLabCamera('stomach_coronal', camera, view), camera);
});

function depthMap(size, distance) {
  const pixels = new Uint8Array(size * size * 4);
  const value = distance / DEPTH_RANGE;
  const high = Math.floor(value * 255);
  const middle = Math.floor((value * 255 - high) * 255);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = high;
    pixels[i + 1] = middle;
  }
  return pixels;
}

test('P1-03: pin atrás da peça some; na superfície ou de frente para o vazio, fica', () => {
  const pixels = depthMap(9, 1.5);
  assert.ok(Math.abs(unpackDepth(pixels, 0) - 1.5) < 0.001);
  const at = (distance) => ({ x: 0, y: 0, distance });
  assert.equal(isPinHidden(pixels, 9, 9, at(1.49)), false);
  assert.equal(isPinHidden(pixels, 9, 9, at(1.8)), true);
  assert.equal(isPinHidden(new Uint8Array(9 * 9 * 4).fill(255), 9, 9, at(1.8)), false);
});

test('P1-03: na fronteira, o pin mantém o estado anterior e não pisca', () => {
  const pixels = depthMap(9, 1.5);
  const border = { x: 0, y: 0, distance: 1.528 };
  assert.equal(isPinHidden(pixels, 9, 9, border, false), false);
  assert.equal(isPinHidden(pixels, 9, 9, border, true), true);
});

test('P1-03: na borda de uma parede, tremer um pixel não faz o pin piscar', () => {
  const size = 11;
  const pixels = depthMap(size, 1.5);
  for (let row = 0; row < size; row += 1) pixels.fill(255, (row * size + 7) * 4, (row + 1) * size * 4);
  const at = (column) => ({ x: ((column + 0.5) / size) * 2 - 1, y: 0, distance: 1.8 });
  for (const start of [false, true]) {
    let hidden = start;
    let changes = 0;
    for (const column of [5, 4, 5, 4, 5, 4]) {
      const next = isPinHidden(pixels, size, size, at(column), hidden);
      if (next !== hidden) changes += 1;
      hidden = next;
    }
    assert.ok(changes <= 1, `${changes} mudanças`);
  }
  assert.equal(isPinHidden(pixels, size, size, at(5), false), false);
  assert.equal(isPinHidden(pixels, size, size, at(5), true), true);
});

test('P1-03: nenhuma peça desliga a oclusão dos pins', () => {
  for (const specimen of LAB_SPECIMENS) assert.notEqual(specimen.pinOcclusion, false, specimen.id);
});

test('P1-03: roteiro e catálogo concordam sobre como cada pin é projetado', () => {
  for (const specimen of LAB_SPECIMENS) {
    const guide = JSON.parse(fs.readFileSync(`public/data/lab/${specimen.id}.json`, 'utf8'));
    const items = new Map(guide.groups.flatMap((group) => group.items).map((item) => [item.id, item]));
    for (const pin of specimen.pins) {
      for (const key of ['raycastFromZ', 'camera']) {
        assert.deepEqual(items.get(pin.id)?.[key] ?? null, pin[key] ?? null, `${pin.id}: ${key}`);
      }
    }
  }
});

test('P1-03: o corpo do púbis fica junto à linha média, na face anterior', () => {
  const landmarks = getLandmarksForStructure({
    id: 'Hip bone.r',
    system: 'skeletal',
    bounds: { min: [-0.15, 0.8, -0.1], max: [0, 1, 0.06] },
  });
  const pubis = landmarks.find((landmark) => landmark.id === 'pubic_body');
  assert.ok(pubis, 'pubic_body');
  assert.ok(Math.abs(pubis.position[0]) < 0.025);
  assert.ok(pubis.dir[2] > 0.5);
});
