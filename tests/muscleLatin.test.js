import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildMuscleLatin, serializeMuscleLatin } from '../scripts/build_muscle_latin.mjs';
import { MUSCLE_LATIN } from '../src/data/muscleLatin.js';
import { resolveDynamicAnatomyEntry } from '../src/utils/zAnatomyCatalog.js';

function meshNames(file) {
  const glb = readFileSync(new URL(`../public/models/${file}`, import.meta.url));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  return json.nodes
    .filter((node) => node.mesh !== undefined && !/\.[jtg]$/.test(node.name))
    .map((node) => node.name);
}

const la = (name, system = 'muscular') => resolveDynamicAnatomyEntry(name, system).names.la;
const MUSCLES = [...new Set(meshNames('muscles.glb'))];

test('a tabela versionada é a que o script gera', () => {
  const file = readFileSync(new URL('../src/data/muscleLatin.js', import.meta.url), 'utf8');
  assert.equal(file, serializeMuscleLatin(buildMuscleLatin()));
});

test('nenhum latim de músculo é montado a partir do inglês', () => {
  const english =
    /\b(muscles?|of|the|part|head|belly|bursa of|sheath|fascia of|layer|tendon|septum of|deep|short|long|lateral|medial|oblique|transverse|and|ligament|hand|foot|arch)\b/i;
  const withoutLatin = [];
  for (const name of MUSCLES) {
    const latin = la(name);
    if (latin === null) withoutLatin.push(name.replace(/\.[lr]$/, ''));
    else assert.doesNotMatch(latin, english, `${name}: ${latin}`);
  }
  assert.deepEqual([...new Set(withoutLatin)], ['Tendon of extensor digitorum longus']);
});

test('estruturas diferentes do mesmo lado não repetem o latim', () => {
  const seen = new Map();
  for (const name of MUSCLES) {
    const latin = la(name);
    if (!latin) continue;
    assert.ok(!seen.has(latin), `${name} e ${seen.get(latin)}: ${latin}`);
    seen.set(latin, name);
  }
});

test('o latim concorda em gênero e número com o lado', () => {
  assert.equal(la('Bucinator.l'), 'Musculus buccinator sinister');
  assert.equal(la('Long head of biceps brachii.l'), 'Caput longum musculi bicipitis brachii sinistrum');
  assert.equal(la('Dorsal interossei muscles of hand.r'), 'Musculi interossei dorsales manus dextri');
  assert.equal(la('Intermuscular gluteal bursae.l'), 'Bursae intermusculares musculorum gluteorum sinistrae');
  assert.equal(la('Tendon sheath of tibialis anterior.r'), 'Vagina tendinis musculi tibialis anterioris dextra');
  assert.equal(la('Platysma.l'), 'Platysma sinistrum');
  assert.equal(la('Calcaneal tendon.r'), 'Tendo calcaneus dexter');
  assert.equal(la('Diaphragm'), 'Diaphragma');
});

test('nome desconhecido fica sem latim em todos os sistemas', () => {
  for (const system of ['skeletal', 'muscular', 'vascular', 'nervous', 'organs']) {
    assert.equal(la('Unknown thing muscle.l', system), null, system);
  }
});

test('a tabela não tem entradas sem latim por engano', () => {
  const empty = Object.entries(MUSCLE_LATIN).filter(([, entry]) => entry.la === '' || entry.la === undefined);
  assert.deepEqual(empty, []);
});
