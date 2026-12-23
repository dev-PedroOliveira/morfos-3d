import assert from 'node:assert/strict';
import test from 'node:test';
import { translations } from '../src/i18n/translations.js';
import {
  buildQuizChoices,
  buildQuizPickerOptions,
  canIdentify,
  ensureDistinctChoices,
  filterQuizCandidates,
  getQuizName,
  getQuizViewportInsets,
  hideQuizNames,
  isSameQuizAnswer,
  maskQuizAnswer,
} from '../src/utils/quizLogic.js';

const piece = (id, pt, la, extra = {}) => ({
  id,
  system: 'skeletal',
  region: 'lower_limb',
  names: { pt, en: id, la },
  ...extra,
});

// Em latim, os metatarsos esquerdos têm o mesmo nome
const metatarsals = ['Primeiro', 'Segundo', 'Terceiro', 'Quarto', 'Quinto'].map((ordinal, i) =>
  piece(`mt${i + 1}.l`, `${ordinal} Metatarso Esquerdo`, 'Os metatarsale sinistrum'),
);
const others = [
  piece('femur.l', 'Fêmur Esquerdo', 'Femur sinistrum'),
  piece('tibia.l', 'Tíbia Esquerda', 'Tibia sinistra'),
  piece('fibula.l', 'Fíbula Esquerda', 'Fibula sinistra'),
];
const catalog = [...metatarsals, ...others];

test('nome vazio em latim usa o idioma da interface', () => {
  for (const la of [null, undefined, '', '  ']) {
    const item = { id: 'Femur.l', names: { pt: 'Fêmur', en: 'Femur', la } };
    assert.equal(getQuizName(item, 'la', 'pt'), 'Fêmur');
    assert.equal(getQuizName(item, 'la', 'en'), 'Femur');
  }
  assert.equal(getQuizName(null, 'la', 'pt'), '');
});

test('peça com o mesmo nome exibido é resposta certa, só naquele idioma', () => {
  assert.equal(isSameQuizAnswer(metatarsals[0], metatarsals[3], 'la', 'pt'), true);
  assert.equal(isSameQuizAnswer(metatarsals[0], metatarsals[3], 'pt', 'pt'), false);
  assert.equal(isSameQuizAnswer(metatarsals[0], others[0], 'la', 'pt'), false);
});

test('peças sem nome algum não são consideradas iguais', () => {
  const a = { id: 'a', names: { pt: '', en: null, la: null } };
  const b = { id: 'b', names: { pt: '', en: null, la: null } };
  assert.equal(isSameQuizAnswer(a, b, 'la', 'pt'), false);
  assert.equal(isSameQuizAnswer(a, a, 'la', 'pt'), true);
  assert.equal(isSameQuizAnswer(a, null, 'la', 'pt'), false);
});

test('opções nunca repetem o nome exibido e sempre incluem o alvo', () => {
  for (const language of ['pt', 'en', 'la']) {
    for (let run = 0; run < 200; run += 1) {
      const target = catalog[run % catalog.length];
      const choices = buildQuizChoices(target, catalog, language, 'pt');
      const names = choices.map((choice) => getQuizName(choice, language, 'pt'));
      assert.equal(choices.length, 4);
      assert.equal(new Set(names).size, 4, names.join(' | '));
      assert.ok(choices.includes(target));
    }
  }
});

test('Identificar exige quatro nomes diferentes, não quatro peças', () => {
  assert.equal(canIdentify(metatarsals, 'la', 'pt'), false);
  assert.equal(canIdentify(metatarsals, 'pt', 'pt'), true);
  assert.equal(canIdentify(catalog, 'la', 'pt'), true);
});

test('trocar para latim no meio da pergunta substitui só as repetidas', () => {
  const target = metatarsals[1];
  const choices = [metatarsals[0], target, others[0], metatarsals[2]];
  assert.equal(ensureDistinctChoices(choices, target, catalog, 'pt', 'pt'), choices);
  const fixed = ensureDistinctChoices(choices, target, catalog, 'la', 'pt');
  assert.equal(fixed[1], target);
  assert.equal(fixed[2], others[0]);
  assert.equal(new Set(fixed.map((item) => getQuizName(item, 'la', 'pt'))).size, 4);
});

test('candidatos respeitam sistema, região e fáscias', () => {
  const list = [
    ...catalog,
    piece('Plantar fascia.l', 'Fáscia', 'Fascia'),
    piece('skull', 'Crânio', 'Cranium', { region: 'head' }),
    piece('aorta', 'Aorta', 'Aorta', { system: 'vascular' }),
  ];
  assert.equal(filterQuizCandidates(list, { system: 'skeletal' }).length, 9);
  assert.equal(filterQuizCandidates(list, { system: 'skeletal', showFascia: true }).length, 10);
  assert.equal(filterQuizCandidates(list, { system: 'skeletal', region: 'head' }).length, 1);
});

test('a dica não mostra o nome, nem sem o lado ou sem o substantivo genérico', () => {
  const femur = {
    names: { pt: 'Fêmur Esquerdo', en: 'Left Femur', la: 'Femur sinistrum' },
  };
  assert.equal(maskQuizAnswer('Fratura do colo do fêmur é comum.', femur), 'Fratura do colo do *** é comum.');
  assert.equal(maskQuizAnswer('Femur neck fracture.', femur), '*** neck fracture.');
  const biceps = { names: { pt: 'Músculo Bíceps Braquial Direito', en: 'Right Biceps brachii', la: null } };
  assert.equal(maskQuizAnswer('Ruptura do bíceps braquial', biceps), 'Ruptura do ***');
  // Só palavras inteiras
  assert.equal(maskQuizAnswer('Linha intrafêmural', femur), 'Linha intrafêmural');
  assert.equal(maskQuizAnswer(null, femur), '');
  assert.equal(maskQuizAnswer('Texto', null), 'Texto');
});

test('alvos do corte perdem o nome e mantêm a posição', () => {
  const target = { ...others[0], bounds: { min: [0, 0, 0], max: [1, 1, 1] } };
  const [hidden] = hideQuizNames([target], 'Estrutura destacada');
  assert.deepEqual(hidden.bounds, target.bounds);
  for (const language of ['pt', 'en', 'la']) {
    assert.equal(getQuizName(hidden, language), 'Estrutura destacada');
  }
  assert.equal(target.names.pt, 'Fêmur Esquerdo');
});

test('insets seguem a borda que o painel cobre', () => {
  const none = { top: 0, right: 0, bottom: 0, left: 0 };
  assert.deepEqual(getQuizViewportInsets(null, 360, 640), none);
  assert.deepEqual(getQuizViewportInsets({ top: 420.4, left: 8, right: 352 }, 360, 640), {
    ...none,
    bottom: 220,
  });
  assert.deepEqual(getQuizViewportInsets({ top: 64, left: 16, right: 360 }, 1440, 900), {
    ...none,
    left: 360,
  });
});

test('a lista do Localizar percorre as peças sem levar o nome', () => {
  const structures = [
    { ...others[0], focusTarget: [0.1, 0.7, 0] },
    piece('tibia.r', 'Tíbia Direita', 'Tibia dextra', { focusTarget: [-0.1, 0.3, 0] }),
    piece('skull', 'Crânio', 'Cranium', { region: 'head', focusTarget: [0, 1.6, 0] }),
    piece('sem-posicao', 'Outra', 'Alia'),
  ];
  const options = buildQuizPickerOptions(structures);
  assert.deepEqual(
    options.map(({ id, side, heightCm }) => [id, side, heightCm]),
    [
      ['skull', 'middle', 160],
      ['femur.l', 'left', 70],
      ['tibia.r', 'right', 30],
    ],
  );
  assert.deepEqual(
    buildQuizPickerOptions(structures, { region: 'lower_limb', side: 'right' }).map((o) => o.id),
    ['tibia.r'],
  );
  for (const t of Object.values(translations)) {
    for (const [i, option] of options.entries()) {
      assert.equal('names' in option, false);
      const label = t
        .quizPickerOption(i + 1, t.regions[option.region], t.quizPickerSides[option.side], option.heightCm)
        .toLowerCase();
      for (const name of Object.values(structures[i].names)) {
        assert.equal(label.includes(name.toLowerCase()), false, label);
      }
    }
  }
});
