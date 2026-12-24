import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LAB_SPECIMENS } from '../src/data/labSpecimens.js';
import { buildStructureIndex } from '../src/utils/structureIndex.js';
import {
  SEARCH_ALIASES,
  buildSearchIndex,
  editDistance,
  searchStructures,
} from '../src/utils/structureSearch.js';

// Catálogo real: lê só o bloco JSON de cada GLB publicado
const MODELS = { skeletal: 'skeleton', muscular: 'muscles', vascular: 'vessels', nervous: 'nervous', organs: 'organs' };
const catalog = Object.entries(MODELS).flatMap(([system, file]) => {
  const buffer = readFileSync(new URL(`../public/models/${file}.glb`, import.meta.url));
  return buildStructureIndex(JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12))), system);
});
const index = buildSearchIndex(catalog);
const baseId = (id) => id.replace(/\.[lr]$/, '');
const search = (query) => searchStructures(index, query);
/** Peças distintas (sem repetir esquerda/direita), na ordem em que aparecem. */
const bases = (query) => [...new Set(search(query).results.map(({ item }) => baseId(item.id)))];

// Consulta de estudante → peças que precisam abrir a lista, nesta ordem
const CASES = {
  'nervo ciático': ['Sciatic nerve'],
  'ciatico nervo': ['Sciatic nerve'],
  'tendão de Aquiles': ['Calcaneal tendon'],
  'achilles tendon': ['Calcaneal tendon'],
  'tendão calcâneo': ['Calcaneal tendon'],
  'calcâneo': ['Calcaneus'],
  'rótula': ['Patella'],
  kneecap: ['Patella'],
  omoplata: ['Scapula'],
  rim: ['Kidney'],
  rins: ['Kidney'],
  kidneys: ['Kidney'],
  'coração': ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'],
  heart: ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'],
  'pulmões': ['Superior lobe of right lung', 'Middle lobe of right lung', 'Inferior lobe of right lung'],
  tireoide: ['Thyroid gland'],
  'bíceps': ['Long head of biceps brachii', 'Short head of biceps brachii', 'Long head of biceps femoris'],
  'bíceps femoral': ['Long head of biceps femoris', 'Short head of biceps femoris'],
  'quadríceps': ['Rectus femoris muscle', 'Vastus lateralis muscle', 'Vastus medialis muscle', 'Vastus intermedius muscle'],
  'manguito rotador': ['Supraspinatus muscle', 'Infraspinatus muscle', 'Teres minor muscle', 'Subscapularis muscle'],
  deltoide: ['Acromial part of deltoid muscle', 'Clavicular part of deltoid muscle', 'Scapular spinal part of deltoid muscle'],
  'glúteo máximo': ['Gluteus maximus muscle'],
  'sartório': ['Sartorius muscle'],
  semimembran: ['Semimembranosus muscle'],
  'infraspinatus muscle': ['Infraspinatus muscle'],
  'masseter músculo': ['Deep part of masseter', 'Superficial part of masseter'],
  ECOM: ['Sternocleidomastoid muscle'],
  VCI: ['Inferior vena cava (abdominal part)', 'Inferior vena cava (thoracic part)'],
  ACM: ['Middle cerebral artery (M1-segment)'],
  DA: ['Anterior interventricular artery'],
  'fêmur': ['Femur'],
  FEMUR: ['Femur'],
  L4: ['Vertebra L4'],
  'nervo vago': ['Vagus nerve (X)'],
  'artéria femoral': ['Femoral artery'],
  'hipófise': ['Adenohypophysis', 'Neurohypophysis'],
  'fígado': ['Liver'],
  estomago: ['Stomach'],
  esophagus: ['Oesophagus'],
};

for (const [query, expected] of Object.entries(CASES)) {
  test(`busca "${query}" abre em ${expected[0]}`, () => {
    assert.deepEqual(bases(query).slice(0, expected.length), expected);
  });
}

test('acidente ósseo leva ao osso e diz qual é o acidente', () => {
  for (const [query, bone, name] of [
    ['trocanter maior', 'Femur', 'Trocanter Maior'],
    ['epicôndilo medial', 'Humerus', 'Epicôndilo Medial'],
    ['processo coracoide', 'Scapula', 'Processo Coracoide'],
  ]) {
    const [first] = search(query).results;
    assert.equal(baseId(first.item.id), bone);
    assert.equal(first.landmark.names.pt, name);
  }
  assert.equal(search('fêmur').results[0].landmark, null);
});

test('lado na consulta filtra o lado, em qualquer gênero', () => {
  assert.equal(search('rim direito').results[0].item.id, 'Kidney.r');
  assert.ok(search('bíceps esquerdo').results.every(({ item }) => item.id.endsWith('.l')));
});

test('sigla e termo que o modelo não tem não devolvem ruído', () => {
  for (const query of ['ACL', 'LCA', 'ligamento cruzado anterior', 'menisco', 'útero', 'ovário', 'xyzxyz']) {
    assert.deepEqual(search(query), { results: [], total: 0, suggestion: null }, query);
  }
});

test('erro de digitação só é corrigido quando não há resultado', () => {
  const typo = search('femru');
  assert.equal(baseId(typo.results[0].item.id), 'Femur');
  assert.equal(typo.suggestion, 'fêmur');
  assert.equal(search('clavicla').suggestion, 'clavícula');
  assert.equal(bases('esternocleidomastoideu')[0], 'Sternocleidomastoid muscle');
  assert.equal(search('fêmur').suggestion, null);
});

test('bolsas e fáscias aparecem primeiro só quando pedidas', () => {
  assert.match(search('bolsa glúteo máximo').results[0].item.names.pt, /^Bolsa/);
});

test('limita a lista e informa o total', () => {
  const { results, total } = search('costela');
  assert.equal(results.length, 12);
  assert.ok(total > 12);
  assert.deepEqual(search('   '), { results: [], total: 0, suggestion: null });
});

test('aceita latim vazio e item sem acidentes', () => {
  const small = buildSearchIndex([{ id: 'X', system: 'organs', names: { pt: 'Baço', en: 'Spleen', la: '' } }]);
  assert.equal(searchStructures(small, 'baco').total, 1);
});

test('todo sinônimo aponta para peça que existe no modelo e chega nela', () => {
  const ids = new Set(catalog.map((item) => baseId(item.id)));
  for (const { terms, targets } of SEARCH_ALIASES) {
    for (const target of targets) assert.ok(ids.has(target), target);
    for (const term of terms) {
      const found = bases(term);
      assert.ok(targets.includes(found[0]), `${term} → ${found[0]}`);
    }
  }
});

const labIndex = buildSearchIndex(catalog, undefined, LAB_SPECIMENS);

test('acha os pins do Laboratório, inclusive com erro de digitação e com o nome da peça', () => {
  const expected = {
    'calice menor': 'sec:kidney:minor-calyx',
    'calise menor': 'sec:kidney:minor-calyx',
    carina: 'sec:airways:carina',
    'ampola vater': 'sec:pancreas:major-papilla',
    'trígono de Calot': 'sec:liver:cystic-calot',
    'ducto cistico figado': 'sec:liver:cystic-calot',
    'ductos lactiferos': 'sec:breast:lactiferous-ducts',
    'linha pectinea': 'sec:intestines:anal-canal',
    'fornice vaginal': 'sec:femrep:vaginal-fornix',
  };
  for (const [query, id] of Object.entries(expected)) {
    const [first] = searchStructures(labIndex, query).results;
    assert.equal(first?.pin?.id, id, query);
    assert.ok(first.specimen.pins.includes(first.pin), query);
  }
});

test('acha as peças do Laboratório sem passá-las à frente do Corpo Inteiro', () => {
  const [mama] = searchStructures(labIndex, 'mama').results;
  assert.equal(mama.specimen.id, 'breast_anatomy');
  assert.equal(mama.pin, null);

  for (const [query, id] of [['estômago', 'stomach_coronal'], ['fígado', 'liver_biliary'], ['rim', 'kidney_coronal']]) {
    const { results } = searchStructures(labIndex, query);
    assert.equal(results[0].specimen, null, query);
    assert.ok(results.some(({ specimen, pin }) => specimen?.id === id && !pin), query);
  }
});

test('incluir o Laboratório não muda o primeiro resultado do Corpo Inteiro', () => {
  for (const query of Object.keys(CASES)) {
    const [before] = search(query).results;
    const [after] = searchStructures(labIndex, query).results;
    assert.equal(after.item, before.item, query);
    assert.equal(after.specimen, null, query);
  }
});

test('palavra de categoria sozinha abre em peça da categoria', () => {
  for (const [query, system] of [['musculo', 'muscular'], ['músculos', 'muscular'], ['arteria', 'vascular']]) {
    const [first] = searchStructures(labIndex, query).results;
    assert.equal(first.item.system, system, query);
    assert.equal(first.specimen, null, query);
  }
});

test('"veia" e "osso" abrem no Corpo Inteiro, em peça que tem a cara da busca', () => {
  const [veia] = searchStructures(labIndex, 'veia').results;
  assert.equal(veia.item.system, 'vascular');
  assert.equal(veia.specimen, null);

  const [osso] = searchStructures(labIndex, 'osso').results;
  assert.equal(osso.item.system, 'skeletal');
  assert.notEqual(baseId(osso.item.id), 'Incus');

  const [mamaria] = searchStructures(labIndex, 'glândula mamária').results;
  assert.equal(mamaria.specimen?.id, 'breast_anatomy');
  assert.equal(mamaria.pin, null);
});

test('trecho entre parênteses não conta como começo do nome', () => {
  assert.equal(searchStructures(labIndex, 'utero').results[0].pin?.id, 'sec:femrep:uterine-fundus');
  assert.equal(baseId(searchStructures(labIndex, 'ciatico').results[0].item.id), 'Sciatic nerve');
});

test('distância de edição conta letras trocadas como um erro', () => {
  assert.equal(editDistance('femru', 'femur'), 1);
  assert.equal(editDistance('rim', 'rim'), 0);
});

test('responde rápido com o catálogo inteiro', () => {
  assert.ok(catalog.length > 2000);
  const start = performance.now();
  for (const query of Object.keys(CASES)) search(query);
  const average = (performance.now() - start) / Object.keys(CASES).length;
  assert.ok(average < 50, `${average.toFixed(1)} ms por consulta`);
});

test('a cartilagem corniculada aparece uma vez por lado, a da camada de órgãos', () => {
  const found = search('corniculada').results.map(({ item }) => item);
  assert.deepEqual(found.map((item) => item.system), ['organs', 'organs']);
  assert.equal(new Set(found.map((item) => item.id)).size, 2);
});
