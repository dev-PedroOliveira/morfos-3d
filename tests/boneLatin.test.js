import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolveDynamicAnatomyEntry } from '../src/utils/zAnatomyCatalog.js';

function meshNames(file) {
  const glb = readFileSync(new URL(`../public/models/${file}`, import.meta.url));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  return json.nodes
    .filter((node) => node.mesh !== undefined && !/\.[jtg]$/.test(node.name))
    .map((node) => node.name);
}

const la = (name) => resolveDynamicAnatomyEntry(name, 'skeletal').names.la;

test('ossos diferentes do mesmo lado não repetem o latim', () => {
  const seen = new Map();
  for (const name of new Set(meshNames('skeleton.glb'))) {
    const latin = la(name);
    assert.ok(!seen.has(latin), `${name} e ${seen.get(latin)}: ${latin}`);
    seen.set(latin, name);
  }
});

test('latim dos ossos traz ordinal, arcada e concordância', () => {
  assert.equal(la('Eighth rib.l'), 'Costa octava sinistra');
  assert.equal(la('Costal cartilage of first rib.r'), 'Cartilago costalis costae primae dextra');
  assert.equal(la('Third metacarpal bone.l'), 'Os tertium metacarpi sinistrum');
  assert.equal(la('Fifth metatarsal bone.r'), 'Os quintum metatarsi dextrum');
  assert.equal(la('Distal phalanx of second finger of hand.l'), 'Phalanx distalis digiti secundi manus sinistra');
  assert.equal(la('Upper canine.l'), 'Dens caninus superior sinister');
  assert.equal(la('Incus.l'), 'Incus sinistra');
});

test('texto de grupo é marcado como texto de grupo', () => {
  assert.equal(resolveDynamicAnatomyEntry('Patella.l', 'skeletal').summaryScope, 'group');
});
