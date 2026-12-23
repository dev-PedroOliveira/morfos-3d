import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (name) => readFileSync(new URL(`../src/components/ui/${name}`, import.meta.url), 'utf8');

test('P1-20: em tablet as laterais do topo reservam o próprio espaço e a busca cede', () => {
  assert.match(read('TopBar.jsx'), /md:grid-cols-\[max-content_minmax\(0,26rem\)_max-content\]/);
});

test('P1-21: o painel de corte tem altura limitada e só o corpo rola', () => {
  const source = read('CutPlanePanel.jsx');
  assert.match(source, /md:max-h-\[calc\(100dvh-/);
  assert.doesNotMatch(source, /md:max-h-none|md:overflow-visible/);
  assert.ok(source.indexOf('onClick={onClose}') < source.indexOf('min-h-0 overflow-y-auto'));
});
