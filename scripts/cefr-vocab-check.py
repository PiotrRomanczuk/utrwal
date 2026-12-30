#!/usr/bin/env python3
"""Lexical CEFR check for generated lesson plans (markdown).

Usage: python3 -I scripts/cefr-vocab-check.py [--level B1|B2] <plan.md> [<plan.md> ...]

For each file (L = target level, default B1):
  * target vocabulary table ("### Słownictwo"): level of every entry, share of the L band,
    entries above L;
  * student-facing English text (everything after "## 4" up to "## 7"): token coverage
    at or below L, mean sentence length.

--level B2 shifts the same criteria one level up: "at most" = {A1, A2, B1, B2}, band = B2.
DECISION TO CONFIRM: the thresholds were set for B1 only; for B2 the
share thresholds are reused as for B1 and the mean sentence length is <= 22 (as SENTENCE_MAX
in src/features/lessons/prepare/vocab-level.ts). Still uncalibrated.
Reference: docs/reference/cefr-data (CEFR-J A1-B2 + Octanove C1/C2).
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "docs" / "reference" / "cefr-data"
ORDER = {"A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5, "C2": 6}
LEVELS = ("B1", "B2")


def band(level: str) -> set[str]:
    """All levels at or below `level` (A1 up to and including it)."""
    if level not in LEVELS:
        raise ValueError(f"unsupported level {level!r}, expected one of {LEVELS}")
    return {name for name, rank in ORDER.items() if rank <= ORDER[level]}


THRESHOLDS = {"band_min": 0.60, "above_max": 0.20, "coverage_min": 0.95}
SENTENCE_MAX = {"B1": 18.0, "B2": 22.0}  # same numbers as vocab-level.ts


def load_levels() -> dict[str, str]:
    levels: dict[str, str] = {}
    for name in ("cefrj-vocabulary-profile-1.5.csv", "octanove-vocabulary-profile-c1c2-1.0.csv"):
        with open(DATA / name, encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                for head in row["headword"].lower().split("/"):
                    head = head.strip()
                    lvl = row["CEFR"]
                    if head and (head not in levels or ORDER[lvl] < ORDER[levels[head]]):
                        levels[head] = lvl
    transparent = DATA / "pl-transparent.txt"
    if transparent.exists():  # internationalisms a Polish learner reads without teaching
        for line in transparent.read_text(encoding="utf-8").splitlines():
            word = line.split("#")[0].strip().lower()
            if word and (word not in levels or ORDER["A2"] < ORDER[levels[word]]):
                levels[word] = "A2"
    return levels


IRREGULAR = {
    "went": "go", "gone": "go", "said": "say", "found": "find", "felt": "feel", "won": "win",
    "ran": "run", "swam": "swim", "grew": "grow", "took": "take", "taken": "take", "made": "make",
    "came": "come", "saw": "see", "seen": "see", "got": "get", "gave": "give", "given": "give",
    "knew": "know", "known": "know", "thought": "think", "told": "tell", "left": "leave",
    "met": "meet", "kept": "keep", "began": "begin", "begun": "begin", "wrote": "write",
    "written": "write", "spoke": "speak", "spoken": "speak", "broke": "break", "broken": "break",
    "bought": "buy", "brought": "bring", "built": "build", "caught": "catch", "chose": "choose",
    "did": "do", "done": "do", "drank": "drink", "drove": "drive", "ate": "eat", "eaten": "eat",
    "fell": "fall", "flew": "fly", "forgot": "forget", "heard": "hear", "held": "hold", "hid": "hide",
    "lost": "lose", "paid": "pay", "put": "put", "read": "read", "rode": "ride", "sang": "sing",
    "sat": "sit", "slept": "sleep", "sold": "sell", "sent": "send", "spent": "spend", "stood": "stand",
    "taught": "teach", "threw": "throw", "understood": "understand", "wore": "wear", "woke": "wake",
    "was": "be", "were": "be", "been": "be", "had": "have", "has": "have", "is": "be", "are": "be",
    "am": "be", "could": "can", "would": "will", "children": "child", "people": "person",
    "forgotten": "forget", "gotten": "get", "hidden": "hide", "ridden": "ride", "driven": "drive",
    "fallen": "fall", "flown": "fly", "grown": "grow", "shown": "show", "thrown": "throw", "worn": "wear",
    "woken": "wake", "stolen": "steal", "stole": "steal", "sung": "sing", "swum": "swim", "drunk": "drink",
    "rung": "ring", "rang": "ring", "sunk": "sink", "sank": "sink", "beaten": "beat", "bitten": "bite",
    "bit": "bite", "chosen": "choose", "frozen": "freeze", "froze": "freeze", "spoken": "speak",
    "men": "man", "women": "woman", "feet": "foot", "teeth": "tooth", "mice": "mouse", "better": "good",
    "best": "good", "worse": "bad", "worst": "bad", "more": "many", "most": "many", "less": "little",
}


def normalise(token: str) -> str | None:
    token = token.lower().replace("’", "'")
    if "'" in token:
        head, _, tail = token.partition("'")
        token = "not" if tail == "t" and head.endswith("n") else head  # don't -> not, it's -> it
    if len(token) <= 2:
        return None
    return token if token.isalpha() or "-" in token else None


def lemma_candidates(token: str) -> list[str]:
    cands = [token, IRREGULAR.get(token, token)]
    for suffix, repl in (("ies", "y"), ("es", ""), ("s", ""), ("ied", "y"), ("ed", ""), ("ed", "e"),
                         ("ing", ""), ("ing", "e"), ("er", ""), ("est", ""), ("ly", "")):
        if token.endswith(suffix) and len(token) > len(suffix) + 1:
            stem = token[: -len(suffix)]
            cands.append(stem + repl)
            if len(stem) > 2 and stem[-1] == stem[-2]:
                cands.append(stem[:-1] + repl)  # stopped -> stop, planning -> plan
    return cands


def level_of(word: str, levels: dict[str, str]) -> str | None:
    """Lowest level among the token and its lemma candidates (receptive view)."""
    found = [levels[c] for c in lemma_candidates(word) if c in levels]
    return min(found, key=ORDER.get) if found else None


def vocab_entries(text: str) -> list[str]:
    match = re.search(r"### Słownictwo.*?\n(.*?)\n###", text, re.S)
    if not match:
        return []
    entries = []
    for line in match.group(1).splitlines():
        if not line.startswith("|") or set(line.replace("|", "").strip()) <= set(":- "):
            continue
        cell = line.split("|")[1].strip().strip("*").strip().lower()
        if cell in ("angielski", "english", ""):
            continue
        entries.append(re.sub(r"\s*\(.*?\)", "", cell).strip())
    return entries


def student_text(text: str) -> str:
    match = re.search(r"\n## 4\..*?(?=\n## 7\.|\Z)", text, re.S)
    return match.group(0) if match else ""


def english_sentences(block: str, levels: dict[str, str]) -> list[list[str]]:
    """Sentences of 4+ words where most words are known English (drops Polish teacher notes)."""
    sentences = []
    for raw in re.split(r"(?<=[.!?])\s+|\n", block):
        words = [w for w in (normalise(t) for t in re.findall(r"[A-Za-z][A-Za-z'’-]*", raw)) if w]
        if len(words) < 4 or re.search(r"[ąćęłńóśźż]", raw, re.I):
            continue
        known = sum(1 for w in words if level_of(w, levels))
        if known / len(words) < 0.6:
            continue  # Polish line without diacritics, table header, etc.
        sentences.append(words)
    return sentences


def check(path: Path, levels: dict[str, str], level: str = "B1") -> bool:
    at_most = band(level)
    text = path.read_text(encoding="utf-8")
    ok = True
    print(f"\n== {path}")

    entries = vocab_entries(text)
    if entries:
        rated = [(e, level_of(e, levels) or level_of(e.split()[-1], levels) or ">B2?") for e in entries]
        counts = Counter(lvl for _, lvl in rated)
        band_share = counts.get(level, 0) / len(rated)
        above = [(e, lvl) for e, lvl in rated if lvl not in at_most]
        above_share = len(above) / len(rated)
        print(f"  słówka docelowe: n={len(rated)} {dict(counts)}")
        print(f"  pasmo {level}: {band_share:.0%} (min {THRESHOLDS['band_min']:.0%}) | ponad {level}: {above_share:.0%} (max {THRESHOLDS['above_max']:.0%})")
        if above:
            print(f"  ponad {level}: " + ", ".join(f"{e}={lvl}" for e, lvl in above))
        ok &= band_share >= THRESHOLDS["band_min"] and above_share <= THRESHOLDS["above_max"]
    else:
        print("  brak tabeli Słownictwo")
        ok = False

    sentences = english_sentences(student_text(text), levels)
    tokens = [w for s in sentences for w in s]
    if tokens:
        known = [w for w in tokens if (level_of(w, levels) or "C2") in at_most]
        coverage = len(known) / len(tokens)
        mean_len = len(tokens) / len(sentences)
        hard = Counter(w for w in tokens if (level_of(w, levels) or ">B2?") not in at_most)
        print(f"  tekst dla ucznia: {len(sentences)} zdań, {len(tokens)} tokenów, pokrycie ≤{level} {coverage:.1%} (min {THRESHOLDS['coverage_min']:.0%}), śr. zdanie {mean_len:.1f} słów (max {SENTENCE_MAX[level]:.0f})")
        print("  najczęstsze > " + level + " / nieznane: " + ", ".join(f"{w}×{n}" for w, n in hard.most_common(12)))
        ok &= coverage >= THRESHOLDS["coverage_min"] and mean_len <= SENTENCE_MAX[level]
    else:
        print("  brak angielskiego tekstu dla ucznia w sekcjach 4-6")
        ok = False

    print("  WYNIK: " + ("PASS" if ok else "FAIL"))
    return ok


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Lexical CEFR check for generated lesson plans.")
    parser.add_argument("plans", nargs="+", type=Path, help="lesson plan markdown files")
    parser.add_argument("--level", choices=LEVELS, default="B1", help="student level (default: B1)")
    args = parser.parse_args(argv)
    levels = load_levels()
    results = [check(p, levels, args.level) for p in args.plans]
    print(f"\n{sum(results)}/{len(results)} PASS")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
