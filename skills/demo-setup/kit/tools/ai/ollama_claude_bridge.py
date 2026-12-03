"""Ollama-compatible local server backed by Claude, for recording demos of apps that talk to Ollama.

Apps using the `ollama` Python client (or httpx against OLLAMA_HOST) honour OLLAMA_HOST, so pointing it at this
bridge lets the unmodified app run on Claude. Implemented endpoints (extend if your app calls others): GET /api/tags, POST /api/pull, POST /api/generate (model unload), POST /api/chat
(streaming and non-streaming, with format="json").

Run:   <python with anthropic> -I tools/ai/ollama_claude_bridge.py
Env:   credentials as in anthropic_auth.py (API key or `ant auth login`) - required unless BRIDGE_FAKE=1
       BRIDGE_PORT (11435) · BRIDGE_MODEL (claude-opus-5-5)
       BRIDGE_EFFORT_JSON (low) · BRIDGE_EFFORT_PROSE (medium)
       BRIDGE_FAKE=1 - canned replies, no network (for wiring tests)
"""

from __future__ import annotations

import json
import os
import sys
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("BRIDGE_PORT", "11435"))
MODEL = os.environ.get("BRIDGE_MODEL", "claude-opus-5-5")
EFFORT_JSON = os.environ.get("BRIDGE_EFFORT_JSON", "low")
EFFORT_PROSE = os.environ.get("BRIDGE_EFFORT_PROSE", "medium")
FAKE = os.environ.get("BRIDGE_FAKE") == "1"
MAX_TOKENS = 64000  # streaming internally, so a large ceiling is safe
FALLBACK_BETA = "server-side-fallback-2026-07-01"

JSON_RULE = (
    "\n\nOutput format: reply with exactly one valid JSON object and nothing else - "
    "no markdown code fences, no commentary before or after it."
)

client = None
EXTRA_BETAS: list[str] = []
if not FAKE:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from anthropic_auth import make_client  # API key, or the OAuth token file (see tools/anthropic_auth.py)

    client, EXTRA_BETAS = make_client()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def log(msg: str) -> None:
    print(f"[bridge {datetime.now():%H:%M:%S}] {msg}", flush=True)


def to_claude(messages: list[dict], want_json: bool) -> tuple[str, list[dict]]:
    """Split Ollama-style messages into a Claude system prompt + alternating user/assistant turns."""
    system_parts, turns = [], []
    for m in messages:
        role, content = m.get("role"), m.get("content") or ""
        if role == "system":
            system_parts.append(content)
        elif role in ("user", "assistant"):
            if turns and turns[-1]["role"] == role:
                turns[-1]["content"] += "\n\n" + content  # Claude needs alternating roles
            else:
                turns.append({"role": role, "content": content})
    if not turns or turns[0]["role"] != "user":
        turns.insert(0, {"role": "user", "content": "Begin."})
    system = "\n\n".join(system_parts)
    if want_json:
        system += JSON_RULE
    return system, turns


def claude_text_stream(model: str, system: str, turns: list[dict], want_json: bool):
    """Yield text deltas from Claude. Thinking stays adaptive (Opus 5.5 default); effort sets its depth."""
    if FAKE:
        if want_json:
            yield json.dumps({"characters": [], "locations": [], "summary": "Fake summary.", "note": "BRIDGE_FAKE"})
            return
        for word in ("The lantern flickered as Aria stepped into the archive. " * 12).split(" "):
            time.sleep(0.02)
            yield word + " "
        return
    with client.beta.messages.stream(
        model=model,
        max_tokens=MAX_TOKENS,
        system=system or None,
        messages=turns,
        thinking={"type": "adaptive"},
        output_config={"effort": EFFORT_JSON if want_json else EFFORT_PROSE},
        betas=[FALLBACK_BETA, *EXTRA_BETAS],
        fallbacks="default",  # server-side refusal fallback, routed by category
    ) as stream:
        for text in stream.text_stream:
            yield text
        final = stream.get_final_message()
        if final.stop_reason == "refusal":
            log(f"refusal: {getattr(final, 'stop_details', None)}")
        log(f"done: stop={final.stop_reason} in={final.usage.input_tokens} out={final.usage.output_tokens} model={final.model}")


def resolve_model(requested: str) -> str:
    return requested if requested.startswith("claude-") else MODEL


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):  # quieter default logging
        pass

    # ---- helpers -------------------------------------------------------------------------------
    def _json(self, obj: dict, status: int = 200) -> None:
        body = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _start_ndjson(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson")
        self.send_header("Transfer-Encoding", "chunked")
        self.end_headers()

    def _chunk(self, obj: dict) -> None:
        data = (json.dumps(obj) + "\n").encode()
        self.wfile.write(f"{len(data):X}\r\n".encode() + data + b"\r\n")
        self.wfile.flush()

    def _end_chunks(self) -> None:
        self.wfile.write(b"0\r\n\r\n")
        self.wfile.flush()

    def _body(self) -> dict:
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n) if n else b"{}"
        try:
            return json.loads(raw or b"{}")
        except ValueError:
            return {}

    # ---- endpoints -----------------------------------------------------------------------------
    def do_GET(self):
        if self.path.rstrip("/") == "/api/tags":
            self._json({"models": [{
                "name": MODEL, "model": MODEL, "modified_at": now_iso(), "size": 0,
                "digest": "claude-bridge",
                "details": {"format": "api", "family": "claude", "parameter_size": "", "quantization_level": ""},
            }]})
        elif self.path.rstrip("/") in ("/api/version", ""):
            self._json({"version": "0.0.0-claude-bridge"})
        else:
            self._json({"error": f"not found: {self.path}"}, 404)

    def do_HEAD(self):
        self.send_response(200)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        path = self.path.rstrip("/")
        body = self._body()
        if path == "/api/pull":
            self._start_ndjson()
            self._chunk({"status": "pulling manifest"})
            self._chunk({"status": "success"})
            self._end_chunks()
        elif path == "/api/generate":
            # Ollama apps send an empty generate with keep_alive=0 to unload a model; answer it as done.
            self._json({"model": body.get("model", MODEL), "created_at": now_iso(), "response": "",
                        "done": True, "done_reason": "unload"})
        elif path == "/api/chat":
            self._chat(body)
        else:
            self._json({"error": f"not found: {self.path}"}, 404)

    def _chat(self, body: dict) -> None:
        requested = body.get("model", MODEL)
        model = resolve_model(requested)
        want_json = body.get("format") == "json"
        stream = body.get("stream", True)  # Ollama streams unless told not to
        system, turns = to_claude(body.get("messages", []), want_json)
        log(f"chat model={model} json={want_json} stream={stream} prompt_chars={sum(len(t['content']) for t in turns)}")
        started = time.time()

        def done_obj(content: str = "") -> dict:
            return {"model": requested, "created_at": now_iso(),
                    "message": {"role": "assistant", "content": content},
                    "done": True, "done_reason": "stop",
                    "total_duration": int((time.time() - started) * 1e9), "load_duration": 0,
                    "prompt_eval_count": 0, "eval_count": 0}

        if not stream:
            try:
                text = "".join(claude_text_stream(model, system, turns, want_json))
            except Exception as e:  # surfaced to the ollama client as ResponseError
                log(f"error: {e!r}")
                self._json({"error": str(e)}, 500)
                return
            self._json(done_obj(text))
            return

        self._start_ndjson()
        try:
            for text in claude_text_stream(model, system, turns, want_json):
                self._chunk({"model": requested, "created_at": now_iso(),
                             "message": {"role": "assistant", "content": text}, "done": False})
            self._chunk(done_obj())
        except (BrokenPipeError, ConnectionResetError):
            log("client disconnected (cancel)")
            return
        except Exception as e:
            log(f"error: {e!r}")
            self._chunk({"error": str(e)})
        self._end_chunks()


def main() -> None:
    mode = "FAKE (no network)" if FAKE else f"Claude {MODEL} (json effort={EFFORT_JSON}, prose effort={EFFORT_PROSE})"
    log(f"Ollama-compatible bridge on http://127.0.0.1:{PORT} -> {mode}")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
