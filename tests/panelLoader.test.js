import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenewablePanel, PanelLoadError } from '../src/utils/panelLoader.js';
import { isWebglAvailable } from '../src/utils/webglSupport.js';

// Imita o React.lazy: a importação roda uma vez e o resultado, bom ou ruim, fica guardado.
const fakeLazy = (load) => {
  let promise;
  return { load: () => (promise ??= load()) };
};

test('um painel que falhou ao baixar volta a ser pedido depois de renovar', async () => {
  let online = false;
  let requests = 0;
  const Panel = () => null;
  const panel = createRenewablePanel(
    async () => {
      requests += 1;
      if (!online) throw new TypeError('Failed to fetch dynamically imported module');
      return { QuizPanel: Panel };
    },
    'QuizPanel',
    fakeLazy,
  );

  await assert.rejects(panel.get().load(), PanelLoadError);
  online = true;
  await assert.rejects(panel.get().load(), PanelLoadError);
  assert.equal(requests, 1);

  panel.renew();
  assert.equal((await panel.get().load()).default, Panel);
  assert.equal(requests, 2);
});

test('sem renovar, o componente é sempre o mesmo e o painel não remonta', () => {
  const panel = createRenewablePanel(async () => ({}), 'X', fakeLazy);
  assert.equal(panel.get(), panel.get());
});

test('detecta a falta de WebGL 2 e libera o contexto de teste', () => {
  let lost = 0;
  const gl = { getExtension: () => ({ loseContext: () => (lost += 1) }) };
  assert.equal(isWebglAvailable(() => ({ getContext: (id) => (id === 'webgl2' ? gl : null) })), true);
  assert.equal(lost, 1);
  assert.equal(isWebglAvailable(() => ({ getContext: () => null })), false);
  assert.equal(
    isWebglAvailable(() => ({
      getContext: () => {
        throw new Error('bloqueado');
      },
    })),
    false,
  );
});
