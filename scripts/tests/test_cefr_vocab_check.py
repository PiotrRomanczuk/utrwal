"""Tests for scripts/cefr-vocab-check.py --level (run: python3 -m unittest discover -s scripts/tests)."""
from __future__ import annotations

import contextlib
import importlib.util
import io
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "cefr-vocab-check.py"
spec = importlib.util.spec_from_file_location("cefr_vocab_check", SCRIPT)
cefr = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cefr)

# Synthetic plan: five B2 words in the vocabulary table, simple student text.
PLAN = """# Plan

### Słownictwo

| angielski | polski |
| --- | --- |
| absurd | osiągnąć |
| accommodation | podejście |
| adequate | gospodarka |
| addiction | wspomnieć |
| accumulate | zmniejszyć |

### Gramatyka

## 4. Tekst

The students are at the school and they have a good book to read today.
My friend likes the big house and he goes to the park every day.

## 7. Koniec
"""


# Five simple sentences of 19 counted tokens (1-2 letter words are not counted): passes the B2 sentence limit (22), fails B1 (18).
LONG_SENTENCE = "The students are at the school and they have a good book to read with the old teacher in the big house today."
LONG_PLAN = PLAN.split("## 4.")[0] + "## 4. Tekst\n\n" + "\n".join([LONG_SENTENCE] * 5) + "\n\n## 7. Koniec\n"


def run(level: str | None, plan_text: str = PLAN) -> tuple[int, str]:
    with tempfile.TemporaryDirectory() as tmp:
        plan = Path(tmp) / "plan.md"
        plan.write_text(plan_text, encoding="utf-8")
        argv = ([] if level is None else ["--level", level]) + [str(plan)]
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = cefr.main(argv)
    return code, out.getvalue()


class BandTest(unittest.TestCase):
    def test_band_sets(self) -> None:
        self.assertEqual(cefr.band("B1"), {"A1", "A2", "B1"})
        self.assertEqual(cefr.band("B2"), {"A1", "A2", "B1", "B2"})

    def test_unsupported_level(self) -> None:
        with self.assertRaises(ValueError):
            cefr.band("C1")


class LevelFlagTest(unittest.TestCase):
    def test_default_is_b1(self) -> None:
        _, default_out = run(None)
        _, b1_out = run("B1")
        self.assertEqual(default_out.split("\n", 2)[2], b1_out.split("\n", 2)[2])  # skip temp-path header
        self.assertIn("pasmo B1", default_out)

    def test_b1_rejects_b2_vocabulary(self) -> None:
        code, out = run("B1")
        self.assertEqual(code, 1)
        self.assertIn("ponad B1", out)

    def test_b2_accepts_b2_vocabulary(self) -> None:
        code, out = run("B2")
        self.assertEqual(code, 0, out)
        self.assertIn("pasmo B2", out)
        self.assertIn("ponad B2: 0%", out)

    def test_sentence_max_depends_on_level(self) -> None:
        code_b1, out_b1 = run("B1", LONG_PLAN)
        code_b2, out_b2 = run("B2", LONG_PLAN)
        self.assertIn("max 18", out_b1)
        self.assertIn("max 22", out_b2)
        self.assertIn("śr. zdanie 19.0", out_b2)
        self.assertEqual(code_b2, 0, out_b2)  # vocabulary table is B2, sentences 19 <= 22
        self.assertEqual(code_b1, 1, out_b1)  # mean 19 > 18


if __name__ == "__main__":
    unittest.main()
