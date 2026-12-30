#!/usr/bin/env python3
"""Picture-dictionary test: A1 words x styles x models through the ComfyUI API on wfh.

Usage: python3 -I scripts/batch/image-test.py <out-dir> [host]
Writes PNGs plus results.jsonl (seconds per image) and contact-sheet.html into <out-dir>. Stdlib only.
Resumable: images already on disk are skipped.
"""
from __future__ import annotations

import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

WORDS = [
    "apple", "bicycle", "bread", "cat", "chair", "clock", "cup", "dog", "door", "egg",
    "fish", "flower", "house", "key", "kitchen", "lamp", "milk", "orange", "pen", "rain",
    "a boy running", "shoe", "a girl sleeping", "a child swimming", "table", "teacher", "tree", "umbrella", "window", "a girl writing",
]
STYLES = {
    "flat": "flat vector illustration of {w}, simple clean shapes, soft pastel colors, plain white background, picture dictionary for children, centered, no text",
    "single": "flat vector illustration of a single {w}, one object only, simple clean shapes, soft pastel colors, plain pastel background, picture dictionary for children, centered, no text",
    "clay": "cute soft 3D clay render of {w}, rounded shapes, gentle studio light, plain white background, picture dictionary for children, centered, no text",
}
NEGATIVE = "text, letters, words, watermark, logo, signature, blurry, deformed, extra fingers, frame, border"
MODELS = {
    "sdxl": {"ckpt": "sd_xl_base_1.0.safetensors", "steps": 25, "cfg": 6.0, "sampler": "dpmpp_2m", "scheduler": "karras", "latent": "EmptyLatentImage"},
    "flux": {"ckpt": "flux1-schnell-fp8.safetensors", "steps": 4, "cfg": 1.0, "sampler": "euler", "scheduler": "simple", "latent": "EmptySD3LatentImage"},
}


def workflow(model: dict, prompt: str, seed: int, prefix: str) -> dict:
    return {
        "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": model["ckpt"]}},
        "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["1", 1]}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": NEGATIVE if model["cfg"] > 1 else "", "clip": ["1", 1]}},
        "4": {"class_type": model["latent"], "inputs": {"width": 1024, "height": 1024, "batch_size": 1}},
        "5": {"class_type": "KSampler", "inputs": {
            "model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0], "latent_image": ["4", 0], "seed": seed,
            "steps": model["steps"], "cfg": model["cfg"], "sampler_name": model["sampler"], "scheduler": model["scheduler"], "denoise": 1.0}},
        "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
        "7": {"class_type": "SaveImage", "inputs": {"images": ["6", 0], "filename_prefix": prefix}},
    }


def call(host: str, path: str, body: dict | None = None) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(f"{host}{path}", data=data, headers={"content-type": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.loads(response.read())


def render(host: str, graph: dict, target: Path) -> float:
    started = time.time()
    prompt_id = call(host, "/prompt", {"prompt": graph})["prompt_id"]
    while True:
        history = call(host, f"/history/{prompt_id}")
        if prompt_id in history:
            entry = history[prompt_id]
            if entry.get("status", {}).get("status_str") == "error":
                raise RuntimeError(json.dumps(entry["status"])[:300])
            image = entry["outputs"]["7"]["images"][0]
            query = urllib.parse.urlencode({"filename": image["filename"], "subfolder": image["subfolder"], "type": "output"})
            with urllib.request.urlopen(f"{host}/view?{query}", timeout=60) as response:
                target.write_bytes(response.read())
            return time.time() - started
        time.sleep(1)


def contact_sheet(out: Path, rows: list[dict]) -> None:
    cells = "".join(
        f'<figure><img src="{r["file"]}" loading="lazy"><figcaption>{r["word"]}<br><small>{r["model"]} · {r["style"]} · {r["seconds"]:.0f}s</small></figcaption></figure>'
        for r in rows)
    (out / "contact-sheet.html").write_text(
        "<!doctype html><meta charset=utf-8><title>Obrazki A1 test</title><style>body{font:14px system-ui;margin:16px}"
        "main{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}img{width:100%;border:1px solid #ddd}"
        f"figure{{margin:0}}small{{color:#666}}</style><h1>Obrazki A1: {len(rows)}</h1><main>{cells}</main>", encoding="utf-8")


def main() -> None:
    out = Path(sys.argv[1])
    only = set(filter(None, (sys.argv[3] if len(sys.argv) > 3 else "").split(",")))  # e.g. "sdxl:single"
    host = sys.argv[2] if len(sys.argv) > 2 else "http://127.0.0.1:8188"
    out.mkdir(parents=True, exist_ok=True)
    log = out / "results.jsonl"
    rows = [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
    done = {r["file"] for r in rows}
    for model_id, model in MODELS.items():  # one model at a time: the 12 GB card holds one checkpoint
        for style_id, template in STYLES.items():
            if only and f"{model_id}:{style_id}" not in only:
                continue
            for index, word in enumerate(WORDS):
                name = f"{model_id}-{style_id}-{index:02d}.png"
                if name in done:
                    continue
                seconds = render(host, workflow(model, template.format(w=word), 1000 + index, f"a1test/{model_id}-{style_id}"), out / name)
                row = {"file": name, "word": word, "model": model_id, "style": style_id, "seconds": round(seconds, 1)}
                rows.append(row)
                with log.open("a") as fh:
                    fh.write(json.dumps(row) + "\n")
                print(f"{time.strftime('%H:%M:%S')} {name} {word} {seconds:.1f}s", flush=True)
                contact_sheet(out, rows)


if __name__ == "__main__":
    main()
