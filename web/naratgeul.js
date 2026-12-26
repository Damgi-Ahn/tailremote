// Naratgeul key rules on plain jamo. iOS reorders its own delete/insert pairs when this layout is typed
// fast (even in a bare textarea), so the viewer offers a pad that never goes through the iOS keyboard.
import { composeHangul, createHangulMirror, createTextMirror } from './hangul-input.js';

const pairs = (s) => new Map(s.split(' ').map((p) => [p[0], p[1]]));
const stroke = pairs('ㄱㅋ ㅋㄱ ㄲㅋ ㄴㄷ ㄷㅌ ㅌㄴ ㄸㅌ ㅁㅂ ㅂㅍ ㅍㅁ ㅃㅍ ㅅㅈ ㅈㅊ ㅊㅅ ㅆㅈ ㅉㅊ ㅇㅎ ㅎㅇ ㅏㅑ ㅑㅏ ㅓㅕ ㅕㅓ ㅗㅛ ㅛㅗ ㅜㅠ ㅠㅜ ㅐㅒ ㅒㅐ ㅔㅖ ㅖㅔ');
const double = pairs('ㄱㄲ ㄲㄱ ㅋㄲ ㄷㄸ ㄸㄷ ㅌㄸ ㅂㅃ ㅃㅂ ㅍㅃ ㅅㅆ ㅆㅅ ㅈㅉ ㅉㅈ ㅊㅉ');
const flipA = pairs('ㅏㅓ ㅓㅏ ㅑㅕ ㅕㅑ');
const flipO = pairs('ㅗㅜ ㅜㅗ ㅛㅠ ㅠㅛ');
const addI = pairs('ㅏㅐ ㅓㅔ ㅑㅒ ㅕㅖ');

export function pressNaratgeul(jamo, key) {
  const last = jamo[jamo.length - 1];
  const before = jamo[jamo.length - 2];
  // ㅘ/ㅝ (and ㅙ/ㅞ): the second half is fixed by the first.
  const joined = (before === 'ㅗ' && 'ㅏㅐ'.includes(last)) || (before === 'ㅜ' && 'ㅓㅔ'.includes(last));
  const replace = (next) => (next ? [...jamo.slice(0, -1), next] : jamo);
  if (key === 'stroke') return joined ? jamo : replace(stroke.get(last));
  if (key === 'double') return replace(double.get(last));
  if (key === 'ㅏ') {
    if (joined) return jamo;
    if (last === 'ㅗ') return [...jamo, 'ㅏ'];
    if (last === 'ㅜ') return [...jamo, 'ㅓ'];
    if (flipA.has(last)) return replace(flipA.get(last));
  }
  if (key === 'ㅗ' && flipO.has(last)) return replace(flipO.get(last));
  if (key === 'ㅣ' && addI.has(last)) return replace(addI.get(last));
  return [...jamo, key];
}

export function createNaratgeul({ sendText, backspace, composesOnHost = () => true }) {
  let mirror = composesOnHost() ? createHangulMirror() : createTextMirror();
  let jamo = [];
  const update = (next) => {
    jamo = next;
    const { backspaces, text } = mirror.update(composeHangul(jamo));
    for (let i = 0; i < backspaces; i++) backspace();
    if (text) sendText(text);
  };
  return {
    press: (key) => update(pressNaratgeul(jamo, key)),
    erase() {
      if (jamo.length) update(jamo.slice(0, -1));
      else backspace();
    },
    commit() {
      jamo = [];
      mirror = composesOnHost() ? createHangulMirror() : createTextMirror();
    },
    text: () => composeHangul(jamo),
  };
}
