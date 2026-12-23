import assert from 'node:assert/strict';
import test from 'node:test';
import { pickAnatomyTarget } from '../src/utils/pickTarget.js';

const layer = (id) => ({ userData: { resolvePick: () => id } });
const hit = (id, opacity) => ({
  eventObject: layer(id),
  object: { material: { transparent: opacity < 0.99, opacity } },
});

test('músculo translúcido não captura o clique destinado ao osso atrás', () => {
  assert.equal(pickAnatomyTarget([hit('musculo', 0.25), hit('osso', 1)]).id, 'osso');
});

test('camada translúcida sozinha sob o cursor continua clicável', () => {
  assert.equal(pickAnatomyTarget([hit('musculo', 0.25)]).id, 'musculo');
});

test('camada sólida na frente vence e empate translúcido fica com a mais próxima', () => {
  assert.equal(pickAnatomyTarget([hit('musculo', 1), hit('osso', 1)]).id, 'musculo');
  assert.equal(pickAnatomyTarget([hit('a', 0.25), hit('b', 0.25)]).id, 'a');
  assert.equal(pickAnatomyTarget([hit('a', 0.12), hit('b', 0.3)]).id, 'b');
});

test('interseções não clicáveis são ignoradas', () => {
  assert.equal(pickAnatomyTarget([hit(null, 1), hit('osso', 1)]).id, 'osso');
  assert.equal(pickAnatomyTarget([hit(null, 1)]), null);
});

test('usa o material da face atingida em malhas multimaterial', () => {
  const multi = {
    eventObject: layer('fascia'),
    face: { materialIndex: 1 },
    object: { material: [{ transparent: false }, { transparent: true, opacity: 0.1 }] },
  };
  assert.equal(pickAnatomyTarget([multi, hit('osso', 1)]).id, 'osso');
});
