import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildAnatomyLinkIndex, linkAnatomyEntities } from '../src/utils/anatomyLinker.js';
import { resolveDynamicAnatomyEntry } from '../src/utils/zAnatomyCatalog.js';

const FILES = {
  skeletal: 'skeleton',
  muscular: 'muscles',
  vascular: 'vessels',
  nervous: 'nervous',
  organs: 'organs',
};

// Catálogo real: os mesmos nomes de nós que o app lê dos modelos
const catalog = Object.entries(FILES).flatMap(([system, file]) => {
  const glb = readFileSync(new URL(`../public/models/${file}.glb`, import.meta.url));
  const { nodes } = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  const names = nodes
    .filter((node) => node.mesh !== undefined && !/\.[jtg]$/.test(node.name))
    .map((node) => node.name);
  return [...new Set(names)].map((name) => resolveDynamicAnatomyEntry(name, system));
});
const byId = new Map(catalog.map((item) => [item.id, item]));
const indexes = new Map();

function indexFor(selectedId) {
  if (!indexes.has(selectedId)) {
    const selectedStructure = selectedId ? byId.get(selectedId) : null;
    assert.ok(!selectedId || selectedStructure, `estrutura ausente do catálogo: ${selectedId}`);
    indexes.set(selectedId, buildAnatomyLinkIndex({ catalog, selectedStructure }));
  }
  return indexes.get(selectedId);
}

function links(text, selectedId = null, around) {
  const segments = linkAnatomyEntities(text, indexFor(selectedId), around);
  assert.equal(segments.map((s) => s.value).join(''), text, 'o texto não pode mudar');
  return segments.filter((s) => s.type === 'entity').map((s) => [s.value, s.entry.id]);
}

const LEFT = 'Scaphoid bone.l';
const RIGHT = 'Scaphoid bone.r';

test('músculo que só existe em partes não vira link para outro músculo', () => {
  for (const selected of [null, LEFT, RIGHT, 'Brachialis muscle.l']) {
    assert.deepEqual(links('O bíceps braquial flexiona o cotovelo.', selected), []);
    assert.deepEqual(links('O músculo tríceps braquial esquerdo estende o cotovelo.', selected), []);
    assert.deepEqual(links('The biceps brachii muscle flexes the elbow.', selected), []);
  }
});

test('a parte citada do músculo abre essa parte, no lado certo', () => {
  assert.deepEqual(links('A cabeça longa do bíceps braquial esquerdo cruza o ombro.'), [
    ['cabeça longa do bíceps braquial esquerdo', 'Long head of biceps brachii.l'],
  ]);
  assert.deepEqual(links('A cabeça curta do músculo bíceps braquial', RIGHT), [
    ['cabeça curta do músculo bíceps braquial', 'Short head of biceps brachii.r'],
  ]);
});

test('o músculo braquial continua com link próprio', () => {
  assert.deepEqual(links('O músculo braquial e o braquial direito', RIGHT), [
    ['músculo braquial', 'Brachialis muscle.r'],
    ['braquial direito', 'Brachialis muscle.r'],
  ]);
});

test('sem lado no texto, o link segue o lado da estrutura em contexto', () => {
  assert.deepEqual(links('O escafoide articula-se com o rádio e o semilunar.', LEFT).map((l) => l[1]), [
    LEFT,
    'Radius.l',
    'Lunate bone.l',
  ]);
  assert.deepEqual(links('O escafoide articula-se com o rádio.', RIGHT).map((l) => l[1]), [
    RIGHT,
    'Radius.r',
  ]);
});

test('o lado escrito vence o contexto', () => {
  assert.deepEqual(links('O escafoide direito', LEFT), [['escafoide direito', RIGHT]]);
  assert.deepEqual(links('the left scaphoid bone', RIGHT).map((l) => l[1]), [LEFT]);
  assert.deepEqual(links('O fêmur do lado esquerdo', RIGHT), [['fêmur', 'Femur.l']]);
  assert.deepEqual(links('O fêmur (esquerdo)', RIGHT), [['fêmur', 'Femur.l']]);
});

test('sem certeza do lado, não há link', () => {
  assert.deepEqual(links('O escafoide é um osso do carpo.'), []);
  assert.deepEqual(links('O fêmur direito e esquerdo', LEFT), []);
  assert.deepEqual(links('O fêmur esquerdo e direito', LEFT), []);
  assert.deepEqual(links('The left and right femur', LEFT), []);
  assert.deepEqual(links('No lado direito, o fêmur sustenta o peso.', LEFT), []);
  assert.deepEqual(links('O fêmur sustenta o peso no lado direito.', LEFT), []);
  // Uma comparação na frase seguinte não apaga o lado do contexto
  assert.deepEqual(
    links('O rádio é lateral. Compare com o escafoide direito.', LEFT).map((l) => l[1]),
    ['Radius.l', RIGHT],
  );
  // Lado do coração não é lado do corpo
  assert.deepEqual(links('O fêmur', 'Left ventricle'), []);
  assert.deepEqual(links('O ventrículo', LEFT), []);
  assert.deepEqual(links('O ventrículo esquerdo', RIGHT).map((l) => l[1]), ['Left ventricle']);
});

test('estrutura mediana tem link sem precisar de lado', () => {
  assert.deepEqual(links('O osso sacro', LEFT).map((l) => l[1]), ['Sacrum']);
  assert.deepEqual(links('O osso sacro').map((l) => l[1]), ['Sacrum']);
});

test('homônimos só têm link quando o texto diz a categoria', () => {
  assert.deepEqual(links('O trapézio eleva a escápula.', LEFT).map((l) => l[1]), ['Scapula.l']);
  assert.deepEqual(links('O músculo trapézio', LEFT), []);
  assert.deepEqual(links('O osso trapézio', LEFT).map((l) => l[1]), ['Trapezium bone.l']);
});

test('pedaço de um nome maior não vira link', () => {
  assert.deepEqual(links('A fáscia braquial', LEFT), []);
  assert.deepEqual(links('O plexo braquial', LEFT), []);
  assert.deepEqual(links('The frontal lobe', LEFT), []);
  assert.ok(
    links('A artéria braquial profunda', LEFT).every(([, id]) => id !== 'Brachial artery.l'),
  );
});

test('nome ou lado fora do negrito continuam valendo', () => {
  assert.deepEqual(links('escafoide', RIGHT, { before: 'O ', after: ' esquerdo' }), [
    ['escafoide', LEFT],
  ]);
  assert.deepEqual(links(' braquial', LEFT, { before: 'O bíceps' }), []);
  assert.deepEqual(links(' esquerdo', RIGHT, { before: 'O escafoide' }), []);
});

test('acidente do osso em foco não abre quando o texto cita o outro lado', () => {
  const index = buildAnatomyLinkIndex({
    catalog,
    selectedStructure: byId.get('Femur.l'),
    landmarks: [{ id: 'gt', names: { pt: 'Trocânter maior', en: 'Greater trochanter', la: '' } }],
  });
  const kinds = (text) =>
    linkAnatomyEntities(text, index).filter((s) => s.type === 'entity').map((s) => s.entry.id);
  assert.deepEqual(kinds('O trocânter maior'), ['gt']);
  assert.deepEqual(kinds('O trocânter maior direito'), []);
});

test('nome em latim vazio ou ausente não quebra o índice', () => {
  const index = buildAnatomyLinkIndex({
    catalog: [
      { id: 'Femur.l', system: 'skeletal', names: { pt: 'Fêmur Esquerdo', en: 'Left Femur', la: '' } },
      { id: 'Sacrum', system: 'skeletal', names: { pt: 'Osso Sacro', en: 'Sacrum' } },
    ],
  });
  assert.equal(index.termMap.has(''), false);
  assert.equal(
    linkAnatomyEntities('fêmur esquerdo', index)[0].entry.id,
    'Femur.l',
  );
});
