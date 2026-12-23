import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  createHighlightedAnatomyClone,
  getPooledAnatomyMaterial,
  resolveAnatomyMaterialSpec,
} from '../src/utils/anatomyMaterials.js';

test('regular anatomical meshes use FrontSide regardless of mirroring across all systems', () => {
  const cases = [
    {
      system: 'muscular',
      part: 'Rectus femoris muscle',
      mat: { name: 'Internal rotator', color: new THREE.Color('#ffffff'), metalness: 0.5 },
    },
    {
      system: 'muscular',
      part: 'Rectus femoris muscle',
      mat: { name: 'Tendon', color: new THREE.Color('#ead8d2'), metalness: 0 },
    },
    {
      system: 'skeletal',
      part: 'Femur',
      mat: { name: 'Bone-1', color: new THREE.Color('#ffffff'), metalness: 0.49 },
    },
    {
      system: 'vascular',
      part: 'Brachial artery',
      mat: { name: 'Artery', color: new THREE.Color('#c82828'), metalness: 0 },
    },
    {
      system: 'nervous',
      part: 'Sciatic nerve',
      mat: { name: 'Nerve', color: new THREE.Color('#ffffff'), metalness: 0.9 },
    },
    {
      system: 'organs',
      part: 'Kidney',
      mat: { name: 'Organ', color: new THREE.Color('#ffffff'), metalness: 0 },
    },
  ];

  for (const { system, part, mat } of cases) {
    const rightSpec = resolveAnatomyMaterialSpec(mat, system, `${part}.r`, false);
    const leftSpec = resolveAnatomyMaterialSpec(mat, system, `${part}.l`, true);

    assert.equal(rightSpec.side, THREE.FrontSide, `${system}/${mat.name} (.r) deve usar FrontSide`);
    assert.equal(leftSpec.side, THREE.FrontSide, `${system}/${mat.name} (.l) deve usar FrontSide`);
    assert.equal(rightSpec.isMirrored, false);
    assert.equal(leftSpec.isMirrored, true);
    assert.equal(
      rightSpec.color.getHexString(),
      leftSpec.color.getHexString(),
      `${system}/${part} deve manter a mesma cor entre .r e .l`,
    );
  }
});

test('thin sheet materials preserve DoubleSide for both mirrored and non-mirrored meshes', () => {
  const thinSheetNames = [
    'Fascia',
    'Ligament',
    'Articular capsule',
    'Cartilage',
    'Bursa',
    'Peritoneum',
    'Pleura',
  ];

  for (const name of thinSheetNames) {
    const srcMat = { name, color: new THREE.Color('#cccccc'), metalness: 0 };
    const normalSpec = resolveAnatomyMaterialSpec(srcMat, 'muscular', `${name}.r`, false);
    const mirroredSpec = resolveAnatomyMaterialSpec(srcMat, 'muscular', `${name}.l`, true);

    assert.equal(normalSpec.side, THREE.DoubleSide, `${name} (.r) deve manter DoubleSide`);
    assert.equal(mirroredSpec.side, THREE.DoubleSide, `${name} (.l) deve manter DoubleSide`);
  }
});

test('getPooledAnatomyMaterial and createHighlightedAnatomyClone preserve FrontSide and mirroring metadata', () => {
  const pool = new Map();
  const muscleSrc = { name: 'Internal rotator', color: new THREE.Color('#ffffff'), metalness: 0.5 };
  const fasciaSrc = { name: 'Fascia', color: new THREE.Color('#77b8cc'), metalness: 0 };

  const mirroredMuscle = getPooledAnatomyMaterial(
    pool,
    muscleSrc,
    'muscular',
    'Biceps brachii.l',
    true,
  );
  const nonMirroredMuscle = getPooledAnatomyMaterial(
    pool,
    muscleSrc,
    'muscular',
    'Biceps brachii.r',
    false,
  );
  const mirroredFascia = getPooledAnatomyMaterial(
    pool,
    fasciaSrc,
    'muscular',
    'Deltoid fascia.l',
    true,
  );

  assert.equal(mirroredMuscle.side, THREE.FrontSide);
  assert.equal(mirroredMuscle.userData.baseSide, THREE.FrontSide);
  assert.equal(mirroredMuscle.userData.isMirrored, true);
  assert.equal(mirroredMuscle.userData.anatomyUniforms.uMirrored.value, 1);

  assert.equal(nonMirroredMuscle.side, THREE.FrontSide);
  assert.equal(nonMirroredMuscle.userData.baseSide, THREE.FrontSide);
  assert.equal(nonMirroredMuscle.userData.isMirrored, false);
  assert.equal(nonMirroredMuscle.userData.anatomyUniforms.uMirrored.value, 0);

  assert.equal(mirroredFascia.side, THREE.DoubleSide);
  assert.equal(mirroredFascia.userData.baseSide, THREE.DoubleSide);

  const selectedClone = createHighlightedAnatomyClone(mirroredMuscle, 'selected');
  assert.equal(selectedClone.side, THREE.FrontSide);
  assert.equal(selectedClone.opacity, 1);
  assert.equal(selectedClone.transparent, false);
  assert.ok(selectedClone.emissiveIntensity > 0);

  const isolatedClone = createHighlightedAnatomyClone(mirroredMuscle, 'isolated');
  assert.equal(isolatedClone.side, THREE.FrontSide);
  assert.equal(isolatedClone.emissiveIntensity, 0);

  const fasciaClone = createHighlightedAnatomyClone(mirroredFascia, 'selected');
  assert.equal(fasciaClone.side, THREE.DoubleSide);

  for (const mat of pool.values()) mat.dispose();
  selectedClone.dispose();
  isolatedClone.dispose();
  fasciaClone.dispose();
});

test('selection fill moves away from the base colour on light and dark pieces', () => {
  const contrast = (a, b) => {
    const lum = ({ r, g, b: blue }) => 0.2126 * r + 0.7152 * g + 0.0722 * blue + 0.05;
    return Math.max(lum(a), lum(b)) / Math.min(lum(a), lum(b));
  };
  for (const [name, base] of [
    ['osso', '#f2e6cf'],
    ['músculo', '#bf332c'],
    ['nervo', '#f2cb3d'],
    ['fígado', '#75271e'],
  ]) {
    const mat = new THREE.MeshStandardMaterial({ color: base });
    const selected = createHighlightedAnatomyClone(mat, 'selected');
    assert.ok(contrast(mat.color, selected.color) > 2, `${name} precisa mudar de luminância`);
  }
});

test('ghost keeps the natural colour but lets the landmark behind show through', () => {
  const mat = new THREE.MeshStandardMaterial({ color: '#f2e6cf' });
  const ghost = createHighlightedAnatomyClone(mat, 'ghost');
  assert.equal(ghost.color.getHexString(), 'f2e6cf');
  assert.equal(ghost.transparent, true);
  assert.equal(ghost.depthWrite, false);
  assert.ok(ghost.opacity < 0.25);
});
