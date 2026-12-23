import assert from 'node:assert/strict';
import test from 'node:test';
import { translations } from '../src/i18n/translations.js';
import { describeCanvas } from '../src/utils/canvasDescription.js';

const layers = { skeletal: { visible: true }, muscular: { visible: true }, organs: { visible: false } };

test('nome do palco 3D lista só as camadas visíveis, em PT e EN', () => {
  const pt = describeCanvas({ t: translations.pt, uiLanguage: 'pt', layers });
  const en = describeCanvas({ t: translations.en, uiLanguage: 'en', layers });
  assert.match(pt, /Esquelético, Muscular/);
  assert.doesNotMatch(pt, /Órgãos|\{/);
  assert.match(en, /Skeletal, Muscular/);
  assert.doesNotMatch(en, /\{/);
});

test('sem camadas e no Laboratório o nome continua correto', () => {
  assert.equal(
    describeCanvas({ t: translations.pt, uiLanguage: 'pt' }),
    translations.pt.canvasLabelEmpty,
  );
  const sectionPiece = { title: { pt: 'Rim', en: 'Kidney' } };
  assert.match(describeCanvas({ t: translations.en, uiLanguage: 'en', sectionPiece }), /Kidney/);
});
