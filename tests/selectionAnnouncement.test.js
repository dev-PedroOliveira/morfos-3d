import assert from 'node:assert/strict';
import test from 'node:test';
import { translations } from '../src/i18n/translations.js';
import { getSelectionAnnouncement } from '../src/utils/selectionAnnouncement.js';

const structure = { id: 'Femur.l', names: { pt: 'Fêmur Esquerdo', en: 'Left Femur', la: null } };
const landmark = { id: 'lm', names: { pt: 'Trocânter maior', en: 'Greater trochanter' } };
const pt = { structure, anatomyLanguage: 'pt', t: translations.pt };

test('selection is announced in both languages', () => {
  assert.equal(getSelectionAnnouncement(pt), 'Selecionado: Fêmur Esquerdo.');
  assert.equal(
    getSelectionAnnouncement({ structure, anatomyLanguage: 'en', t: translations.en }),
    'Selected: Left Femur.',
  );
});

test('landmark and multiple selection are told apart', () => {
  assert.match(getSelectionAnnouncement({ ...pt, landmark }), /Trocânter maior.*Fêmur Esquerdo/);
  assert.match(getSelectionAnnouncement({ ...pt, selectedCount: 3 }), /Fêmur Esquerdo.*3/);
});

test('nothing is announced during the quiz or without a selection', () => {
  assert.equal(getSelectionAnnouncement({ ...pt, quizActive: true }), '');
  assert.equal(getSelectionAnnouncement({ ...pt, structure: null }), '');
});
