"""Seeds the NovelForge sandbox (<workspace>/sandbox/novelforge/data) with an original demo story, through the app's own API.

Sets the novel's title/genre/author and picks the Claude model the bridge exposes, then (optionally) generates and
approves Chapter 1 off camera, so the recorded Chapter 2 can @-mention characters that already exist.

Run: sandbox/novelforge/.venv/Scripts/python.exe -I tools/seed_novelforge.py [--chapter1]
"""

from __future__ import annotations

import json
import sys
import time

import httpx

BASE = "http://127.0.0.1:8010"
MODEL = "claude-opus-5-5"

META = {
    "title": "The Lantern Archive",
    "genre": "Fantasy · Mystery",
    "author": "Your Name",
    "writer_model": MODEL,
    "specialist_model": MODEL,
    "review_drafts": True,
}

CHAPTER_1 = (
    "Aria Vale, a seventeen-year-old apprentice archivist in the floating city of Lumeris, sneaks into the sealed "
    "lower stacks of the Grand Archive at midnight. Behind a rusted gate she finds a brass lantern whose light shows "
    "memories that are not her own: a burning harbour and a boy calling her name. Her strict mentor, Master Corin "
    "Hale, catches her, takes the lantern away and warns her that some books are locked for a reason. End with the "
    "lantern flickering on by itself in Corin's study."
)


def main(chapter1: bool) -> None:
    with httpx.Client(base_url=BASE, timeout=None) as http:
        meta = http.get("/api/novel-meta").json()
        meta.update(META)
        http.put("/api/novel-meta", json={"meta": meta}).raise_for_status()
        print("meta set:", {k: meta[k] for k in ("title", "writer_model", "specialist_model")})
        if not chapter1:
            return
        if http.get("/api/chapters").json():
            print("chapters already exist; skipping chapter 1")
            return
        t0 = time.time()
        with http.stream("POST", "/api/generate-chapter", json={"plot": CHAPTER_1, "review": True}) as resp:
            resp.raise_for_status()
            for line in resp.iter_lines():
                if not line.startswith("data:"):
                    continue
                try:
                    ev = json.loads(line[5:].strip())
                except ValueError:
                    continue
                kind = ev.get("type") or ev.get("event") or ev.get("status")
                if kind not in ("token", "chunk"):
                    print(f"[{time.time() - t0:5.1f}s] {kind}: {str(ev.get('message') or ev.get('step') or '')[:90]}")
        draft = http.get("/api/draft").json()
        if not draft:
            sys.exit("No draft was produced - check the bridge log.")
        print(f"draft: chapter {draft['chapter_number']}, {len(draft.get('full_text', '').split())} words; approving…")
        r = http.post("/api/draft/approve", json={})
        r.raise_for_status()
        print(f"approved in {time.time() - t0:.0f}s total; characters:", [c["name"] for c in http.get("/api/characters").json()])


if __name__ == "__main__":
    main("--chapter1" in sys.argv)
