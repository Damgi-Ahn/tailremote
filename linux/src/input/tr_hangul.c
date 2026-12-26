#include "input/tr_hangul.h"

#include <string.h>

/* U+3131..U+3163, in code point order. */
static const char *const jamo_keys[] = {
    "r", "R", "rt", "s", "sw", "sg", "e", "E", "f", "fr", "fa", "fq", "ft", "fx", "fv",
    "fg", "a", "q", "Q", "qt", "t", "T", "d", "w", "W", "c", "z", "x", "v", "g",
    "k", "o", "i", "O", "j", "p", "u", "P", "h", "hk", "ho", "hl", "y", "n", "nj", "np",
    "nl", "b", "m", "ml", "l",
};
static const char *const initial_keys[] = {
    "r", "R", "s", "e", "E", "f", "a", "q", "Q", "t", "T", "d", "w", "W", "c", "z", "x", "v", "g",
};
static const char *const final_keys[] = {
    "", "r", "R", "rt", "s", "sw", "sg", "e", "f", "fr", "fa", "fq", "ft", "fx", "fv", "fg",
    "a", "q", "qt", "t", "T", "d", "w", "c", "z", "x", "v", "g",
};

size_t tr_hangul_dubeolsik(uint32_t cp, char out[TR_HANGUL_MAX_KEYS + 1]) {
    out[0] = '\0';
    if (cp >= 0x3131u && cp <= 0x3163u) {
        strcpy(out, jamo_keys[cp - 0x3131u]);
    } else if (cp >= 0xac00u && cp <= 0xd7a3u) {
        const uint32_t s = cp - 0xac00u;
        strcpy(out, initial_keys[s / 588u]);
        strcat(out, jamo_keys[30u + (s % 588u) / 28u]);
        strcat(out, final_keys[s % 28u]);
    }
    return strlen(out);
}

uint32_t tr_hangul_letter_evdev(char letter) {
    static const uint8_t codes[26] = {
        30, 48, 46, 32, 18, 33, 34, 35, 23, 36, 37, 38, 50,
        49, 24, 25, 16, 19, 31, 20, 22, 47, 17, 45, 21, 44,
    };
    if (letter >= 'A' && letter <= 'Z') letter = (char)(letter - 'A' + 'a');
    return (letter >= 'a' && letter <= 'z') ? codes[letter - 'a'] : 0u;
}
