"""Counts spoken syllables in Hindi and Tamil script.

The breath ladder is measured in syllables, so every line is counted here instead of
trusting a language model. In our test Sarvam 105B hit the exact length 4 times in 20.
"""
import re
import unicodedata

BLOCKS = {"hi": 0x0900, "ta": 0x0B80}
DROPS_SCHWA = {"hi"}  # Hindi drops some written "a" sounds; Tamil does not


def _units(word: str, base: int) -> list[list]:
    """One [has_consonant, vowel, nasal] per written syllable. vowel: 'V' full, 'a' built in, '' none."""
    out: list[list] = []
    for ch in unicodedata.normalize("NFC", word):
        o = ord(ch) - base
        if 0x05 <= o <= 0x14:
            out.append([False, "V", False])
        elif 0x15 <= o <= 0x39 or 0x58 <= o <= 0x5F:
            out.append([True, "a", False])
        elif 0x3E <= o <= 0x4C and out:
            out[-1][1] = "V"
        elif o == 0x4D and out:
            out[-1][1] = ""
        elif o in (1, 2, 3) and out:
            out[-1][2] = True
    return out


def count_word(word: str, lang: str) -> int:
    u = _units(word, BLOCKS[lang])
    if lang in DROPS_SCHWA and len(u) > 1:
        if u[-1][1] == "a" and not u[-1][2]:
            u[-1][1] = ""
        for i in range(len(u) - 2, 0, -1):
            if u[i][1] == "a" and not u[i][2] and u[i][0] and u[i - 1][1] and u[i + 1][1]:
                u[i][1] = ""
    return sum(1 for x in u if x[1])


def count(line: str, lang: str) -> int:
    return sum(count_word(w, lang) for w in re.findall(r"[^\s,!?।.\-…:;\"'’]+", line))
