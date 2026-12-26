// iOS revises Hangul in place (delete + insert) instead of firing composition events. Mirror what the
// host IME has committed and is composing, and emit only the jamo keystrokes that differ.
const initials = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const vowels = 'ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ'.split(' ');
const finals = ['', ...'ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ')];
const compoundJamo = new Map([...'ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ'].map((c, i) =>
  [c, ['ㄱㅅ', 'ㄴㅈ', 'ㄴㅎ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅂㅅ'][i]]));
[...'ㅘㅙㅚㅝㅞㅟㅢ'].forEach((c, i) => compoundJamo.set(c, ['ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅡㅣ'][i]));

export const isHangul = (c) => /^[\u3131-\u3163\uac00-\ud7a3]$/.test(c || '');
export const hasHangul = (s) => /[\u3131-\u3163\uac00-\ud7a3]/.test(s);

export function hangulKeys(c) {
  const s = c.charCodeAt(0) - 0xac00;
  if (s < 0 || s > 11171) return [...(compoundJamo.get(c) || c)];
  return [...(initials[Math.floor(s / 588)] + vowels[Math.floor((s % 588) / 28)] + finals[s % 28])];
}

const joinedVowel = new Map(vowels.map((v, i) => [v, i]).filter(([v]) => v.length === 2));
const lone = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';

const loneCluster = new Map([...compoundJamo].map(([c, keys]) => [keys, c]));

// Compose jamo keystrokes the way a Dubeolsik IME does.
export function composeHangul(jamo) {
  let out = '';
  let i = 0;
  const isVowel = (c) => c !== undefined && vowels.includes(c);
  while (i < jamo.length) {
    const hasInitial = !isVowel(jamo[i]);
    const start = i + (hasInitial ? 1 : 0);
    if (!isVowel(jamo[start])) {
      const pair = isVowel(jamo[i + 2]) ? undefined : loneCluster.get(jamo[i] + jamo[i + 1]);
      out += pair || jamo[i];
      i += pair ? 2 : 1;
      continue;
    }
    let vowel = vowels.indexOf(jamo[start]);
    i = start + 1;
    if (isVowel(jamo[i]) && joinedVowel.has(jamo[start] + jamo[i])) vowel = joinedVowel.get(jamo[start] + jamo[i++]);
    if (!hasInitial) {
      out += lone[vowel];
      continue;
    }
    // A consonant followed by a vowel starts the next syllable.
    let final = 0;
    for (const n of [2, 1]) {
      const at = finals.indexOf(jamo.slice(i, i + n).join(''));
      if (i + n <= jamo.length && at > 0 && !isVowel(jamo[i + n])) {
        final = at;
        i += n;
        break;
      }
    }
    out += String.fromCharCode(0xac00 + (initials.indexOf(jamo[start - 1]) * 21 + vowel) * 28 + final);
  }
  return out;
}

// For hosts that insert text directly: replace changed characters, never send loose jamo keys.
export function createTextMirror() {
  let current = [];
  return {
    active: () => current.length > 0,
    reset() {
      current = [];
    },
    update(value) {
      const next = [...value];
      let same = 0;
      while (same < current.length && current[same] === next[same]) same++;
      const backspaces = current.length - same;
      current = next;
      return { backspaces, text: next.slice(same).join('') };
    },
  };
}

export function createHangulMirror() {
  let committed = [];
  let composing = [];
  return {
    active: () => committed.length + composing.length > 0,
    reset() {
      committed = [];
      composing = [];
    },
    // Returns { backspaces, text } that turns the host's text into `value`.
    update(value) {
      const next = [...value];
      let backspaces = 0;
      const matches = () => committed.length <= next.length && committed.every((c, i) => c === next[i]);
      if (!matches()) {
        backspaces += composing.length;
        composing = [];
        while (!matches()) {
          committed.pop();
          backspaces++;
        }
      }
      const keys = next.slice(committed.length).flatMap((c) => (isHangul(c) ? hangulKeys(c) : [c]));
      let same = 0;
      while (same < composing.length && composing[same] === keys[same]) same++;
      backspaces += composing.length - same;
      // Erasing a whole syllable leaves the one before it committed, not composing again.
      const last = next[next.length - 1];
      const open = keys.length > 0 && isHangul(last);
      committed = open ? next.slice(0, -1) : next;
      composing = open ? hangulKeys(last) : [];
      return { backspaces, text: keys.slice(same).join('') };
    },
  };
}
