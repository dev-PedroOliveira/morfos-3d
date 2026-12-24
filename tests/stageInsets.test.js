import assert from 'node:assert/strict';
import test from 'node:test';
import { getStageInsets } from '../src/utils/stageInsets.js';
import { clampLabelPosition } from '../src/utils/viewportInsets.js';

const NO_QUIZ = { top: 0, right: 0, bottom: 0, left: 0 };
const at = (width, height, state = {}) =>
  getStageInsets({ width, height, quizInsets: NO_QUIZ, ...state });

test('celular: barras no alto e na base, e as folhas empurram o corpo para cima', () => {
  assert.deepEqual(at(390, 844), { top: 56, right: 0, bottom: 70, left: 0 });
  assert.ok(at(390, 844, { dockOpen: true }).bottom > 70);
  assert.ok(at(390, 844, { tutorOpen: true }).bottom >= 844 * 0.7);
  assert.ok(at(390, 844, { cutPanelOpen: true }).bottom > 300);
});

test('tablet: a barra de ferramentas fica acima dos botões de estudo', () => {
  const tablet = at(768, 1024);
  assert.ok(tablet.bottom > at(1280, 720).bottom);
  assert.equal(tablet.right, 0);
  assert.ok(at(768, 1024, { tutorOpen: true }).bottom > 1024 * 0.7);
});

test('desktop: ficha à direita, tutor à esquerda, filtros de órgãos no alto', () => {
  assert.equal(at(1280, 720).right + at(1280, 720).left, 0);
  assert.ok(at(1280, 720, { dockOpen: true }).right > 352);
  assert.ok(at(1280, 720, { tutorOpen: true }).left > 344);
  assert.ok(at(1280, 720, { organsVisible: true }).top > at(1280, 720).top);
  assert.ok(at(1280, 720, { toolRows: 1 }).bottom > at(1280, 720).bottom);
});

test('quiz: vale a maior margem entre o painel medido e as barras', () => {
  const quizInsets = { top: 0, right: 0, bottom: 0, left: 420 };
  const insets = at(1280, 720, { quizActive: true, organsVisible: true, quizInsets });
  assert.equal(insets.left, 420);
  assert.equal(insets.top, 56);
  assert.equal(insets.bottom, 68);
});

test('o Laboratório tem enquadramento próprio e recebe só as margens do quiz', () => {
  assert.equal(at(1280, 720, { labOpen: true, tutorOpen: true }), NO_QUIZ);
});

test('o rótulo da estrutura não passa por baixo das barras nem sai da tela', () => {
  const box = {
    width: 120,
    height: 40,
    stage: { width: 1000, height: 700 },
    insets: { top: 92, right: 0, bottom: 68, left: 0 },
  };
  assert.deepEqual(clampLabelPosition({ x: 400, y: 300, ...box }), [400, 300]);
  assert.deepEqual(clampLabelPosition({ x: 980, y: 20, ...box }), [872, 100]);
  assert.deepEqual(clampLabelPosition({ x: -50, y: 690, ...box }), [8, 584]);
});
