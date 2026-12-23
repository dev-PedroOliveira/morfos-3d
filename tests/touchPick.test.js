import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseTouchTarget, TOUCH_RADIUS_PX } from '../src/utils/touchPick.js';

const SIZE = TOUCH_RADIUS_PX * 2 + 1;
const MID = TOUCH_RADIUS_PX;
const BIG = 1;
const SMALL = 2;
const sizeOf = (id) => (id === SMALL ? 12 : 300);

function grid(paint) {
  const ids = new Uint16Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) ids[y * SIZE + x] = paint(x - MID, y - MID);
  }
  return ids;
}

test('direct hit on a large piece stays when nothing small is close', () => {
  assert.equal(chooseTouchTarget(grid(() => BIG), SIZE, sizeOf), BIG);
  assert.equal(chooseTouchTarget(grid((x) => (x > 9 ? SMALL : BIG)), SIZE, sizeOf), BIG);
});

test('small piece a few pixels away wins over the large one under the finger', () => {
  assert.equal(chooseTouchTarget(grid((x) => (x >= 4 && x < 7 ? SMALL : BIG)), SIZE, sizeOf), SMALL);
});

test('tap on empty space finds the nearest piece within reach', () => {
  const ids = grid((x) => (x === 10 ? BIG : x === -8 ? SMALL : 0));
  assert.equal(chooseTouchTarget(ids, SIZE, sizeOf), SMALL);
});

test('tap on empty space with nothing within reach clears', () => {
  const ids = grid((x, y) => (Math.hypot(x, y) > TOUCH_RADIUS_PX ? BIG : 0));
  assert.equal(chooseTouchTarget(ids, SIZE, sizeOf), 0);
});

test('neighbour of similar size does not steal a direct hit', () => {
  const ids = grid((x) => (x >= 4 ? SMALL : BIG));
  assert.equal(chooseTouchTarget(ids, SIZE, (id) => (id === SMALL ? 20 : 34)), BIG);
});
