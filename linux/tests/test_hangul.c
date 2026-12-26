#include "input/tr_hangul.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int failures;

static void expect(uint32_t cp, const char *keys) {
    char out[TR_HANGUL_MAX_KEYS + 1];
    const size_t n = tr_hangul_dubeolsik(cp, out);
    if (strcmp(out, keys) != 0 || n != strlen(keys)) {
        fprintf(stderr, "U+%04X: expected %s, got %s\n", (unsigned)cp, keys, out);
        failures++;
    }
}

int main(int argc, char **argv) {
    (void)argv;
    if (argc > 1) { /* dump mode: every syllable and jamo, for checking against libhangul */
        char out[TR_HANGUL_MAX_KEYS + 1];
        for (uint32_t cp = 0x3131u; cp <= 0xd7a3u; cp++)
            if (tr_hangul_dubeolsik(cp, out)) printf("%x %s\n", (unsigned)cp, out);
        return 0;
    }
    expect(0xc548u, "dks");   /* an */
    expect(0xb155u, "sud");   /* nyeong */
    expect(0xb635u, "Ehkfr"); /* five keys */
    expect(0xac00u, "rk");
    expect(0xd7a3u, "glg");
    expect(0x3131u, "r");
    expect(0x314eu, "g");
    expect(0x314fu, "k");
    expect(0x3163u, "l");
    expect(0x3130u, "");
    expect(0x3164u, "");
    expect(0xabffu, "");
    expect(0xd7a4u, "");
    expect('a', "");
    if (tr_hangul_letter_evdev('q') != 16u || tr_hangul_letter_evdev('Q') != 16u ||
        tr_hangul_letter_evdev('m') != 50u || tr_hangul_letter_evdev('1') != 0u) failures++;
    return failures ? EXIT_FAILURE : EXIT_SUCCESS;
}
