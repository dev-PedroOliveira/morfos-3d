import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  SECTION_PIECES,
  sectionStructureToCatalogEntry,
} from '../src/data/sectionPieces.js';
import {
  clampCutState,
  computeShiftedCutBounds,
  createClipPlane,
  CUT_PRESETS,
  describeCutDepth,
  getCutPresetById,
  getCutRange,
  getDefaultCutPosition,
  isPointClipped,
  updateThreeClipPlane,
} from '../src/utils/cutPlane.js';

test('sagittal clip plane keeps x <= pos by default and flips when inverted', () => {
  const plane = createClipPlane({ axis: 'x', position: 0.02, inverted: false });
  assert.equal(isPointClipped(new THREE.Vector3(0.05, 1.5, 0), plane), true);
  assert.equal(isPointClipped(new THREE.Vector3(-0.05, 1.5, 0), plane), false);

  updateThreeClipPlane(plane, { axis: 'x', position: 0.02, inverted: true });
  assert.equal(isPointClipped(new THREE.Vector3(0.05, 1.5, 0), plane), false);
  assert.equal(isPointClipped(new THREE.Vector3(-0.05, 1.5, 0), plane), true);
});

test('coronal clip plane removes anterior wall (+Z) by default', () => {
  const plane = createClipPlane({ axis: 'z', position: 0.03, inverted: false });
  assert.equal(isPointClipped(new THREE.Vector3(0, 1.3, 0.08), plane), true);
  assert.equal(isPointClipped(new THREE.Vector3(0, 1.3, -0.02), plane), false);
});

test('getCutRange uses preset range, selected structure bounds, or defaults', () => {
  const headRange = getCutRange('x', null, 'head_nasal');
  assert.deepEqual(headRange, [-0.11, 0.11]);

  const fakeOrgan = {
    bounds: { min: [-0.05, 1.1, -0.04], max: [0.05, 1.3, 0.06] },
  };
  const organRange = getCutRange('z', fakeOrgan, null);
  assert.ok(organRange[0] < -0.04 && organRange[1] > 0.06);

  assert.equal(CUT_PRESETS.length, 4);
  assert.ok(getCutPresetById('head_nasal'));
  assert.equal(getCutPresetById('unknown'), null);
});

test('faixa do corte acompanha a vista explodida', () => {
  assert.deepEqual(getCutRange('y', null, null), [0, 1.78]);
  assert.equal(getDefaultCutPosition('y', null), 1.25);
  // Medido nos modelos: aberto em 100%, o corpo vai até 2,54 m de altura e 0,80 m para cada lado
  assert.ok(getCutRange('y', null, null, null, 1)[1] > 2.54);
  assert.ok(getCutRange('y', null, null, null, 0.5)[1] > 2.12);
  assert.ok(getCutRange('x', null, null, null, 1)[1] > 0.8);
  assert.ok(getDefaultCutPosition('y', null, null, 1) > 1.25);
});

test('every cut preset references only valid anatomical system keys', () => {
  const validSystems = new Set(['skeletal', 'muscular', 'vascular', 'nervous', 'organs']);
  for (const preset of CUT_PRESETS) {
    assert.ok(Array.isArray(preset.systems) && preset.systems.length > 0);
    for (const system of preset.systems) {
      assert.ok(
        validSystems.has(system),
        `preset ${preset.id} usa sistema inválido "${system}"`,
      );
    }
  }
});

test('sectionStructureToCatalogEntry matches StructureDetailsPanel contract', () => {
  for (const piece of SECTION_PIECES) {
    for (const item of piece.structures) {
      const entry = sectionStructureToCatalogEntry(piece, item);
      assert.ok(Array.isArray(entry.connections));
      assert.equal(typeof entry.summary.pt, 'string');
      assert.equal(typeof entry.functionText.pt, 'string');
      assert.equal(typeof entry.names.pt, 'string');
      assert.equal(typeof entry.names.la, 'string');
    }
  }
});

test('computeShiftedCutBounds, getCutRange e getDefaultCutPosition somam detachedOffsetsById em múltiplas peças', () => {
  const femur = {
    id: 'Femur.l',
    system: 'skeletal',
    focusTarget: [0.1, 0.7, 0.0],
    bounds: { min: [0.06, 0.5, -0.04], max: [0.14, 0.9, 0.04] },
  };
  const patella = {
    id: 'Patella.l',
    system: 'skeletal',
    focusTarget: [0.12, 0.52, 0.05],
    bounds: { min: [0.1, 0.48, 0.03], max: [0.14, 0.56, 0.07] },
  };
  const detachedOffsetsById = {
    'Femur.l': [0.42, 0, 0.04],
    'Patella.l': [0.42, 0, 0.04],
  };

  const shifted = computeShiftedCutBounds([femur, patella], detachedOffsetsById);
  assert.ok(shifted);
  assert.ok(Math.abs(shifted.bounds.min[0] - 0.48) < 1e-6);
  assert.ok(Math.abs(shifted.bounds.max[0] - 0.56) < 1e-6);
  assert.ok(Math.abs(shifted.bounds.min[2] - 0.0) < 1e-6);
  assert.ok(Math.abs(shifted.bounds.max[2] - 0.11) < 1e-6);

  const defaultX = getDefaultCutPosition('x', [femur, patella], detachedOffsetsById);
  assert.ok(
    Math.abs(defaultX - 0.52) < 1e-6,
    `Corte sagital deve nascer no centro X deslocado (0.52), recebeu ${defaultX}`,
  );

  const rangeX = getCutRange('x', [femur, patella], null, detachedOffsetsById);
  assert.ok(Math.abs(rangeX[0] - (0.48 - 0.025)) < 1e-6);
  assert.ok(Math.abs(rangeX[1] - (0.56 + 0.025)) < 1e-6);
});

test('a posição do corte fica sempre dentro da faixa do corpo', () => {
  // Corte alto com o corpo explodido; ao reunir, a faixa encolhe
  const high = { axis: 'y', position: 2.4, inverted: false };
  assert.equal(clampCutState(high, getCutRange('y', null, null, null, 1)), high);
  assert.equal(clampCutState(high, getCutRange('y', null, null, null, 0)).position, 1.78);
  assert.equal(clampCutState({ ...high, position: -1 }, [0, 1.78]).position, 0);
});

test('describeCutDepth diz onde o corte está em relação ao corpo', () => {
  const at = (axis, position, more) =>
    describeCutDepth({ axis, position, range: getCutRange(axis, null, null), ...more });
  assert.deepEqual(at('y', 1.25), { from: 'floor', value: 125 });
  assert.deepEqual(at('x', 0.03), { from: 'left', value: 3 });
  assert.deepEqual(at('x', -0.05), { from: 'right', value: 5 });
  assert.deepEqual(at('z', 0.02), { from: 'front', value: 2 });
  assert.deepEqual(at('z', -0.1), { from: 'back', value: 10 });
  assert.equal(at('x', 0.002).from, 'center');
  assert.equal(at('z', -0.004).from, 'center');
  assert.deepEqual(at('y', 1.3, { range: [0, 2.6], displaced: true }), { from: 'range', value: 50 });
});
