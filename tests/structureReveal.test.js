import assert from 'node:assert/strict';
import test from 'node:test';
import { peelBlockers } from '../src/utils/clearView.js';
import { getUserHiddenIds, planReveal, setLayerVisible } from '../src/utils/structureReveal.js';

const layers = {
  skeletal: { visible: true, opacity: 0.6 },
  muscular: { visible: true, opacity: 1 },
  organs: { visible: false, opacity: 1 },
};
const view = { layers, hiddenIds: [], showFascia: false, organSubsystem: 'all' };

test('revealing a structure only asks for what is missing', () => {
  assert.deepEqual(planReveal({ id: 'Femur.l', system: 'skeletal' }, view), {
    layer: false,
    hidden: false,
    fascia: false,
    organSubsystem: false,
  });
  const plan = planReveal(
    { id: 'Pancreas', system: 'organs' },
    { ...view, hiddenIds: ['Pancreas'] },
  );
  assert.equal(plan.layer, true);
  assert.equal(plan.hidden, true);
});

test('turning a layer on keeps the others as the person left them', () => {
  const next = setLayerVisible(layers, 'organs', true);
  assert.equal(next.organs.visible, true);
  assert.equal(next.skeletal, layers.skeletal);
  assert.equal(next.muscular, layers.muscular);
  assert.deepEqual(setLayerVisible(next, 'organs', false), layers);
});

test('undo never leaves the stage empty', () => {
  const only = { skeletal: { visible: false }, organs: { visible: true } };
  assert.equal(setLayerVisible(only, 'organs', false), only);
});

// Cada pixel tem uma pilha de peças, da frente para o fundo
const draw = (stacks) => (without) =>
  stacks.map((stack) => stack.find((id) => !without.has(id)) ?? null);

test('covering parts are found layer by layer', () => {
  const stacks = [['skin', 'muscle', 'target'], ['skin', 'target'], ['bone', 'target'], ['other']];
  assert.deepEqual(peelBlockers([1, 1, 1, 0], draw(stacks), 'target'), ['bone', 'muscle', 'skin']);
});

test('a part already easy to see keeps its surroundings untouched', () => {
  const stacks = [['bone', 'target'], ['target'], ['target'], ['target']];
  assert.deepEqual(peelBlockers([1, 1, 1, 1], draw(stacks), 'target'), []);
});

test('parts hidden by a cut preset are not offered as hidden by the person', () => {
  assert.deepEqual(getUserHiddenIds(['Vomer', 'Femur.l'], ['Vomer']), ['Femur.l']);
  assert.deepEqual(getUserHiddenIds(['Femur.l']), ['Femur.l']);
});
