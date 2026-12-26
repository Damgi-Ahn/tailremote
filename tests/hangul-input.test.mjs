import assert from 'node:assert/strict';
import test from 'node:test';
import { createHangulMirror } from '../web/hangul-input.js';

const run = (values) => {
  const mirror = createHangulMirror();
  return values.map((value) => {
    const { backspaces, text } = mirror.update(value);
    return '<'.repeat(backspaces) + text;
  });
};

test('appended jamo are typed once', () => {
  assert.deepEqual(run(['ㅎ', '하', '한', '하나']), ['ㅎ', 'ㅏ', 'ㄴ', 'ㅏ']);
});

test('Naratgeul stroke keys replace the last jamo', () => {
  assert.deepEqual(run(['ㄱ', 'ㅋ', '카', '커']), ['ㄱ', '<ㅋ', 'ㅏ', '<ㅓ']);
});

test('a syllable left behind by erasing is committed on the host', () => {
  assert.deepEqual(run(['가', '간', '가나', '가ㄴ', '가', 'ㄱ']), ['ㄱㅏ', 'ㄴ', 'ㅏ', '<', '<', '<ㄱ']);
});
