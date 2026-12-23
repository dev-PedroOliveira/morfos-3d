import assert from 'node:assert/strict';
import test from 'node:test';
import { buildContextBlock, sanitizeContext } from '../api/chat.js';
import { buildAiTutorContext } from '../src/utils/aiTutorContext.js';

const structure = {
  id: 'Patella.l',
  names: { pt: 'Patela Esquerda', en: 'Left Patella', la: null },
  summary: { pt: 'Ossos da coxa e da perna.', en: 'Bones of the thigh and leg.' },
  functionText: { pt: 'Sustentam o corpo.', en: 'They support the body.' },
};
const block = (item, lang) =>
  buildContextBlock(sanitizeContext(buildAiTutorContext(item, lang), lang));

test('group text reaches the tutor labelled as group text', () => {
  const group = { ...structure, summaryScope: 'group' };
  assert.match(block(group, 'pt'), /Descrição do grupo: Ossos da coxa/);
  assert.match(block(group, 'pt'), /Função do grupo: Sustentam/);
  assert.match(block(group, 'pt'), /Não as atribua/);
  assert.match(block(group, 'en'), /Group summary: Bones/);
});

test('text about the structure itself keeps its labels', () => {
  assert.match(block(structure, 'pt'), /^Descrição: Ossos/m);
  assert.doesNotMatch(block(structure, 'pt'), /grupo/);
});
