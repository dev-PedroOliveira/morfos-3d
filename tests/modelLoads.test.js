import assert from 'node:assert/strict';
import test from 'node:test';
import { createModelLoads, getJointProgress } from '../src/utils/modelLoads.js';

const URL_A = '/models/a.glb';

function setup() {
  const calls = [];
  const cleared = [];
  const loader = {
    load(url, onLoad, onProgress, onError) {
      calls.push({ url, onLoad, onProgress, onError });
    },
  };
  const loads = createModelLoads({ resetFailed: (url) => cleared.push(url) });
  loads.track(loader);
  return { calls, cleared, loader, loads };
}

test('a failed layer is reported and only it is reloaded on retry', () => {
  const { calls, cleared, loader, loads } = setup();
  loader.load(URL_A);
  loader.load('/models/b.glb');
  calls[0].onError(new Error('offline'));
  calls[1].onLoad({});
  assert.equal(loads.get(URL_A).status, 'error');

  loads.retry('/models/b.glb');
  loads.retry(URL_A);
  loads.retry(URL_A);
  assert.deepEqual(cleared, [URL_A]);
  assert.equal(loads.get(URL_A).attempt, 1);
  assert.equal(loads.get('/models/b.glb').status, 'ready');

  loader.load(URL_A);
  calls[2].onLoad({});
  assert.equal(loads.get(URL_A).status, 'ready');
});

test('progress is real, or unknown when the size cannot be trusted', () => {
  const { calls, loader, loads } = setup();
  loader.load(URL_A);
  assert.equal(getJointProgress([loads.get(URL_A)]), null);
  calls[0].onProgress({ lengthComputable: true, loaded: 25, total: 100 });
  assert.equal(getJointProgress([loads.get(URL_A)]), 0.25);
  calls[0].onProgress({ lengthComputable: true, loaded: 130, total: 100 });
  assert.equal(getJointProgress([loads.get(URL_A)]), null);
});

test('tracking the same loader twice does not report twice', async () => {
  const { calls, loader, loads } = setup();
  loads.track(loader);
  let updates = 0;
  loads.subscribe(() => updates++);
  loader.load(URL_A);
  await Promise.resolve();
  assert.equal(updates, 1);
  assert.equal(calls.length, 1);
});

test('losing the decoder fails only what was still loading', () => {
  const { calls, loader, loads } = setup();
  loader.load(URL_A);
  loader.load('/models/b.glb');
  calls[1].onLoad({});
  loads.failPending();
  assert.equal(loads.get(URL_A).status, 'error');
  assert.equal(loads.get('/models/b.glb').status, 'ready');
});
