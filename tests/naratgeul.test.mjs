import assert from 'node:assert/strict';
import test from 'node:test';
import { createNaratgeul } from '../web/naratgeul.js';

const keyNames = { '+': 'stroke', '*': 'double' };
const type = (keys) => {
  const pad = createNaratgeul({ sendText() {}, backspace() {} });
  for (const key of keys) {
    if (key === '<') pad.erase();
    else pad.press(keyNames[key] || key);
  }
  return pad.text();
};

test('Naratgeul keys compose Korean words', () => {
  for (const [keys, word] of [
    ['ㅇㅏㄴㄴㅏㅏ+ㅇㅇ+ㅏㅅㅏㅏㅣㅇㅗ+', '안녕하세요'],
    ['ㄱ+ㅏㅏㅁ++ㅣ', '커피'],
    ['ㅇ+ㅏㄴㅅ+ㅏㄴ', '한잔'],
    ['ㄱㅗㅏㄴㄱㅗㅏㅣ', '관괘'],
    ['ㅇㅗㅗㅏㄴㅇㅗㅗㅏㅣ', '원웨'],
    ['ㅇㅡㅣㅅ*ㅏ', '의싸'],
    ['ㅇㅏㄴㅅ+ㅏㅏ', '안저'],
    ['ㅇㅏㄴㅅ+ㅇㅏ', '앉아'],
    ['ㅇㅣㄹㄱㅇㅓ', '읽어'],
    ['ㄴ+*ㅏㄹㄱ<', '딸'],
  ]) assert.equal(type(keys), word, keys);
});

test('hosts that take text receive whole syllables', () => {
  let text = '';
  const pad = createNaratgeul({
    sendText: (s) => { text += s; },
    backspace: () => { text = [...text].slice(0, -1).join(''); },
    composesOnHost: () => false,
  });
  for (const key of ['ㅇ', 'stroke', 'ㅏ', 'ㄴ', 'ㄱ', 'ㅡ', 'ㄹ']) {
    pad.press(key);
    assert.equal(text, pad.text());
  }
  assert.equal(text, '한글');
});
