import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isFasciaOrBursa, resolveDynamicAnatomyEntry } from '../src/utils/zAnatomyCatalog.js';

function meshNames(file) {
  const glb = readFileSync(new URL(`../public/models/${file}`, import.meta.url));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  return json.nodes
    .filter((node) => node.mesh !== undefined && !/\.[jtg]$/.test(node.name))
    .map((node) => node.name);
}

const text = (name, system) => {
  const { summary, functionText } = resolveDynamicAnatomyEntry(name, system);
  return `${summary.pt} ${functionText.pt}`;
};

test('texto de grupo não atribui à peça o que é de outro membro do grupo', () => {
  assert.doesNotMatch(text('Patella.l', 'skeletal'), /osso principal/i);
  assert.doesNotMatch(text('Atlas (C1)', 'skeletal'), /discos/i);
  assert.match(text('Urinary bladder', 'organs'), /Os rins filtram/);
  assert.match(text('Inferior vena cava (abdominal part)', 'vascular'), /Nem todos têm válvulas/);
  assert.doesNotMatch(text('Liver', 'organs'), /mastiga/i);
  assert.match(text('Calcaneal tendon.l', 'muscular'), /tendões/);
});

test('tendões, bainhas e fáscias não são classificados como músculo', () => {
  const group = (name) => resolveDynamicAnatomyEntry(name, 'muscular').group;
  for (const name of new Set(meshNames('muscles.glb'))) {
    if (/tendon|sheath|tarsus|tract|linea alba|bursa|retinaculum|septum/i.test(name)) {
      assert.notEqual(group(name), 'muscle', name);
    }
  }
  assert.equal(group('Calcaneal tendon.l'), 'tendon');
  assert.equal(group('Tensor fasciae latae.l'), 'muscle');
  assert.equal(isFasciaOrBursa('Tensor fasciae latae.l'), false);
  assert.equal(isFasciaOrBursa('Fascia lata.l'), true);
});

test('toda malha tem texto de grupo em português e inglês', () => {
  for (const [file, system] of [
    ['skeleton.glb', 'skeletal'],
    ['muscles.glb', 'muscular'],
    ['vessels.glb', 'vascular'],
    ['nervous.glb', 'nervous'],
    ['organs.glb', 'organs'],
  ]) {
    for (const name of meshNames(file)) {
      const entry = resolveDynamicAnatomyEntry(name, system);
      assert.ok(entry.summary?.pt && entry.summary?.en && entry.functionText?.pt && entry.functionText?.en, name);
    }
  }
});
