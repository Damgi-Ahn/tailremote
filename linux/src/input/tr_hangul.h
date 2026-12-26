#pragma once

#include <stddef.h>
#include <stdint.h>

/* Longest result is 5 keys (e.g. U+B635: initial, 2-key vowel, 2-key final). */
#define TR_HANGUL_MAX_KEYS 6

/* Writes the Dubeolsik (2-set) keystrokes for a Hangul syllable or compatibility
 * jamo as US-QWERTY letters (uppercase = Shift). Returns the key count, or 0 when
 * cp is not modern Hangul. out is always NUL-terminated. */
size_t tr_hangul_dubeolsik(uint32_t cp, char out[TR_HANGUL_MAX_KEYS + 1]);

/* evdev keycode for an ASCII letter, or 0. */
uint32_t tr_hangul_letter_evdev(char letter);
