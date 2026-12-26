import { createNaratgeul } from './naratgeul.js';

const letterRows = [
  ['ㄱ', 'ㄴ', ['ㅏ', 'ㅏㅓ'], ['erase', '⌫']],
  ['ㄹ', 'ㅁ', ['ㅗ', 'ㅗㅜ'], ['space', '띄어쓰기']],
  ['ㅅ', 'ㅇ', 'ㅣ', ['enter', '⏎']],
  [['stroke', '획추가'], 'ㅡ', ['double', '쌍자음'], ['punct', '.,?!']],
];
const symbolRows = [
  [...'1234567890'],
  [...'!@#$%^&*()'],
  [...'-_=+[]{}\\|'],
  [...';:\'"`~<>/?'],
  [',', '.', ['space', '띄어쓰기'], ['erase', '⌫'], ['enter', '⏎']],
];
const functionRows = [
  ['F1', 'F2', 'F3', 'F4', 'F5', 'F6'],
  ['F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  ['Home', 'End', ['PageUp', 'PgUp'], ['PageDown', 'PgDn'], ['Insert', 'Ins'], ['PrintScreen', 'PrtSc']],
];
const shortcuts = [
  ['KeyC', '복사'],
  ['KeyV', '붙여넣기'],
  ['KeyX', '잘라내기'],
  ['KeyZ', '실행취소'],
  ['KeyA', '전체선택'],
];
const specialKeys = [
  ['Escape', 'Esc'],
  ['Tab', 'Tab'],
  ['ArrowLeft', '◀'],
  ['ArrowUp', '▲'],
  ['ArrowDown', '▼'],
  ['ArrowRight', '▶'],
  ['Delete', 'Del'],
];
const modifierKeys = [
  ['ControlLeft', 'Ctrl'],
  ['AltLeft', 'Alt'],
  ['ShiftLeft', 'Shift'],
  ['MetaLeft', 'Super'],
];
const metaLabels = { linux: 'Super', windows: 'Win', macos: '⌘' };
const modifierCodes = modifierKeys.map(([code]) => code);
const repeating = new Set(['erase', 'Delete', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']);
const punctuation = ['.', ',', '?', '!'];

// US key positions, for symbols pressed together with Ctrl/Alt/Super.
const symbolKeys = new Map();
[...'1234567890'].forEach((c, i) => {
  symbolKeys.set(c, ['Digit' + c, false]);
  symbolKeys.set('!@#$%^&*()'[i], ['Digit' + c, true]);
});
for (const [code, plain, shifted] of [
  ['Minus', '-', '_'], ['Equal', '=', '+'], ['BracketLeft', '[', '{'], ['BracketRight', ']', '}'],
  ['Backslash', '\\', '|'], ['Semicolon', ';', ':'], ['Quote', "'", '"'], ['Backquote', '`', '~'],
  ['Comma', ',', '<'], ['Period', '.', '>'], ['Slash', '/', '?'],
]) {
  symbolKeys.set(plain, [code, false]);
  symbolKeys.set(shifted, [code, true]);
}

export function createNaratgeulPad({ input, getHost, onAbc, onHide }) {
  const composesOnHost = () => getHost?.()?.composesHangul === true;
  const engine = createNaratgeul({
    sendText: (text) => input.sendText(text),
    backspace: () => input.keyTap('Backspace'),
    composesOnHost,
  });
  const pad = document.createElement('div');
  pad.id = 'naratgeulPad';
  pad.lang = 'ko';
  pad.hidden = true;
  const preview = document.createElement('span');
  preview.className = 'naratgeulPreview';
  let punctIndex = -1;
  let punctTime = 0;
  let repeatTimer = 0;

  const stopRepeat = () => {
    clearTimeout(repeatTimer);
    repeatTimer = 0;
  };
  const commit = () => {
    engine.commit();
    punctIndex = -1;
    preview.textContent = '';
  };
  const modified = () => modifierCodes.some((code) => input.hasModifier(code));
  const tapKey = (code, shift) => {
    commit();
    input.keyTap(code, shift);
  };
  const typeSymbol = (symbol) => {
    // Held modifiers only combine with real key presses, not with text.
    if (modified()) {
      tapKey(...symbolKeys.get(symbol));
      return;
    }
    commit();
    input.sendText(symbol);
  };
  const press = (key) => {
    if (key === 'punct') {
      if (modified()) {
        typeSymbol('.');
        return;
      }
      const again = punctIndex >= 0 && performance.now() - punctTime < 1200;
      const next = again ? (punctIndex + 1) % punctuation.length : 0;
      commit();
      if (again) input.keyTap('Backspace');
      input.sendText(punctuation[next]);
      punctIndex = next;
      punctTime = performance.now();
      return;
    }
    punctIndex = -1;
    if (key === 'erase') {
      if (modified()) tapKey('Backspace');
      else engine.erase();
    } else if (key === 'space') {
      if (modified()) tapKey('Space');
      else {
        commit();
        input.sendText(' ');
      }
    } else if (key === 'enter') tapKey('Enter');
    else {
      if (modified()) input.clearLatched();
      engine.press(key);
    }
    preview.textContent = engine.text();
  };

  const button = (label, name) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (name) b.dataset.key = name;
    // Keep focus on the stage; act on press so fast, overlapping taps all count.
    b.addEventListener('mousedown', (e) => e.preventDefault());
    return b;
  };
  const row = (css, parent = pad) => {
    const r = document.createElement('div');
    r.className = css;
    parent.append(r);
    return r;
  };
  const addKey = (parent, item, run) => {
    const [name, label] = Array.isArray(item) ? item : [item, item];
    const b = button(label, name);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stopRepeat();
      b.classList.add('pressed');
      run(name);
      if (repeating.has(name)) {
        const again = () => {
          run(name);
          repeatTimer = setTimeout(again, 80);
        };
        repeatTimer = setTimeout(again, 450);
      }
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      b.addEventListener(type, () => {
        b.classList.remove('pressed');
        if (repeating.has(name)) stopRepeat();
      });
    }
    parent.append(b);
    return b;
  };

  const top = row('naratgeulTop');
  const tool = (label, run) => {
    const b = button(label);
    b.onclick = () => {
      commit();
      run();
    };
    top.append(b);
    return b;
  };
  const language = tool('한/영', () => input.keyTap('Lang1'));
  const pages = new Map();
  const showPage = (name) => {
    stopRepeat();
    for (const [key, page] of pages) {
      page.body.hidden = key !== name;
      page.tab.setAttribute('aria-pressed', String(key === name));
    }
  };
  const addPage = (name, label) => {
    const body = document.createElement('div');
    body.className = 'naratgeulPage';
    body.dataset.page = name;
    pages.set(name, { body, tab: tool(label, () => showPage(name)) });
    return body;
  };
  const letters = addPage('letters', '가');
  const symbols = addPage('symbols', '#+=');
  const functions = addPage('functions', 'Fn');
  top.append(preview);
  tool('ABC', () => onAbc());
  tool('⌄', () => {
    input.clearLatched();
    onHide();
  });

  const modButtons = new Map();
  const mods = row('naratgeulKeys');
  for (const item of modifierKeys) modButtons.set(item[0], addKey(mods, item, (code) => input.toggleModifier(code)));
  const special = row('naratgeulKeys');
  for (const item of specialKeys) addKey(special, item, (code) => tapKey(code));

  pad.append(letters, symbols, functions);
  for (const keys of letterRows) {
    const r = row('naratgeulRow', letters);
    for (const item of keys) addKey(r, item, press);
  }
  for (const keys of symbolRows) {
    const r = row('naratgeulRow', symbols);
    for (const item of keys) addKey(r, item, Array.isArray(item) ? press : typeSymbol);
  }
  for (const keys of functionRows) {
    const r = row('naratgeulRow', functions);
    for (const item of keys) addKey(r, item, (code) => tapKey(code));
  }
  const combos = row('naratgeulRow', functions);
  for (const [code, label] of shortcuts) {
    const b = button(label, code);
    // Pasting reads the phone clipboard, which iOS only allows from a completed tap.
    b.onclick = () => {
      commit();
      input.keyCombo(getHost?.()?.platform === 'macos' ? 'MetaLeft' : 'ControlLeft', code);
    };
    combos.append(b);
  }
  showPage('letters');

  const refreshModifiers = () => {
    for (const [code, b] of modButtons) b.setAttribute('aria-pressed', String(input.hasModifier(code)));
  };

  return {
    element: pad,
    isOpen: () => !pad.hidden,
    commit,
    refreshModifiers,
    show() {
      commit();
      // Hosts that take whole syllables need no IME switching.
      language.hidden = !composesOnHost();
      modButtons.get('MetaLeft').textContent = metaLabels[getHost?.()?.platform] || 'Meta';
      showPage('letters');
      refreshModifiers();
      pad.hidden = false;
    },
    hide() {
      stopRepeat();
      commit();
      pad.hidden = true;
    },
  };
}
