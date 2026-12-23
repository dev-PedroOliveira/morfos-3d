import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { resolveDynamicAnatomyEntry } from '../src/utils/zAnatomyCatalog.js';

const root = new URL('../public/', import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

function meshNames(file) {
  const glb = readFileSync(new URL(`models/${file}`, root));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  return json.nodes
    .filter((node) => node.mesh !== undefined && !/\.[jtg]$/.test(node.name))
    .map((node) => node.name);
}

const region = (name, system = 'muscular') => resolveDynamicAnatomyEntry(name, system).region;
const REGIONS = ['head', 'trunk', 'upper_limb', 'lower_limb'];

test('toda malha tem região explícita', () => {
  for (const [file, system] of [
    ['skeleton.glb', 'skeletal'],
    ['muscles.glb', 'muscular'],
    ['vessels.glb', 'vascular'],
    ['nervous.glb', 'nervous'],
    ['organs.glb', 'organs'],
  ]) {
    for (const name of meshNames(file)) assert.ok(REGIONS.includes(region(name, system)), `${system}: ${name}`);
  }
});

test('músculo com ficha usa a região do módulo da ficha', () => {
  const clean = (name) => name.replace(/\.[lr]$/, '').replace(/^\((.*)\)$/, '$1');
  const expected = new Map();
  for (const module of Object.values(readJson('data/atlas/manifest.json').modules)) {
    if (module.system !== 'muscular') continue;
    for (const name of Object.keys(readJson(module.file.slice(1)))) expected.set(clean(name), module.regions[0]);
  }
  for (const name of meshNames('muscles.glb')) {
    const fromEntry = expected.get(clean(name));
    if (fromEntry) assert.equal(region(name), fromEntry, name);
  }
});

test('casos que a dedução pelo nome errava', () => {
  assert.equal(region('Superior tarsus.l'), 'head');
  assert.equal(region('Superior rectus muscle.l'), 'head');
  assert.equal(region('Bucinator.l'), 'head');
  assert.equal(region('Extensor digitorum.l'), 'upper_limb');
  assert.equal(region('Extensor digitorum longus.l'), 'lower_limb');
  assert.equal(region('Semitendinosus muscle.l'), 'lower_limb');
  assert.equal(region('Subfacial prepatellar bursa.l'), 'lower_limb');
});

test('nome desconhecido não ganha região inventada', () => {
  for (const system of ['skeletal', 'muscular', 'vascular', 'nervous', 'organs']) {
    assert.equal(region('Unknown thing', system), null, system);
  }
});
