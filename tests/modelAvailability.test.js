import assert from 'node:assert/strict';
import test from 'node:test';
import { isModelPublished } from '../src/utils/modelAvailability.js';

const reply = (status, type = 'model/gltf-binary') =>
  new Response(null, { status, headers: { 'content-type': type } });

test('a failed check does not count as a missing model', () => {
  assert.equal(isModelPublished(null), true);
  assert.equal(isModelPublished(reply(503, 'text/html')), true);
});

test('published and missing models are told apart', () => {
  assert.equal(isModelPublished(reply(200)), true);
  assert.equal(isModelPublished(reply(404)), false);
  assert.equal(isModelPublished(reply(200, 'text/html; charset=utf-8')), false);
});
