"""Local auth adapter so an app whose Claude integration only accepts an API key can use the `ant auth login`
Console session instead (for recording its AI features without creating a key).

Launch the unmodified app with
  ANTHROPIC_BASE_URL=http://127.0.0.1:11436   ANTHROPIC_API_KEY=console-login
and this adapter forwards every request to https://api.anthropic.com unchanged, except that it drops the
placeholder key and authenticates with the Console OAuth token (`ant auth print-credentials --access-token`,
cached for a few minutes) plus the OAuth beta header. Responses, including SSE streams, are relayed as-is.
The app's code is not modified (it must honour ANTHROPIC_BASE_URL, as the official SDKs do). The token never touches disk or logs.

Run: <python with httpx> -I tools/ai/console_auth_proxy.py
"""

from __future__ import annotations

import os
import subprocess
import threading
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import httpx

PORT = 11436
UPSTREAM = "https://api.anthropic.com"
def _find_ant() -> str:
    """`ant` from the ANT env var, demo.config.json paths.ant, or PATH."""
    import json
    import shutil

    if os.environ.get("ANT"):
        return os.environ["ANT"]
    cfg = Path(__file__).resolve().parents[2] / "demo.config.json"
    if cfg.exists():
        p = json.loads(cfg.read_text(encoding="utf-8")).get("paths", {}).get("ant", "")
        if p:
            return p
    return shutil.which("ant") or "ant"


ANT = _find_ant()
OAUTH_BETA = "oauth-2025-04-20"
HOP = {"host", "content-length", "connection", "keep-alive", "transfer-encoding", "x-api-key", "authorization", "accept-encoding"}

_lock = threading.Lock()
_token: tuple[str, float] | None = None
_http = httpx.Client(timeout=httpx.Timeout(600.0, connect=20.0))


def log(msg: str) -> None:
    print(f"[auth-proxy {datetime.now():%H:%M:%S}] {msg}", flush=True)


def access_token() -> str:
    global _token
    with _lock:
        if _token and time.time() - _token[1] < 300:
            return _token[0]
        out = subprocess.run([str(ANT), "auth", "print-credentials", "--access-token"], capture_output=True, text=True, timeout=60)
        tok = out.stdout.strip()
        if out.returncode != 0 or not tok:
            raise RuntimeError("ant could not provide an access token - run `ant auth login` again")
        _token = (tok, time.time())
        return tok


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    def _proxy(self) -> None:
        n = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(n) if n else None
        headers = {k: v for k, v in self.headers.items() if k.lower() not in HOP}
        betas = [b.strip() for b in headers.pop("anthropic-beta", "").split(",") if b.strip()]
        if OAUTH_BETA not in betas:
            betas.append(OAUTH_BETA)
        headers["anthropic-beta"] = ",".join(betas)
        headers["accept-encoding"] = "identity"  # relay bytes as-is (no gzip to re-label)
        try:
            headers["authorization"] = f"Bearer {access_token()}"
        except Exception as e:
            self._error(502, str(e))
            return
        t0 = time.time()
        try:
            with _http.stream(self.command, UPSTREAM + self.path, headers=headers, content=body) as up:
                self.send_response(up.status_code)
                for k, v in up.headers.items():
                    if k.lower() not in ("content-length", "transfer-encoding", "connection", "content-encoding"):
                        self.send_header(k, v)
                self.send_header("Transfer-Encoding", "chunked")
                self.end_headers()
                for chunk in up.iter_raw():
                    if chunk:
                        self.wfile.write(f"{len(chunk):X}\r\n".encode() + chunk + b"\r\n")
                        self.wfile.flush()
                self.wfile.write(b"0\r\n\r\n")
                self.wfile.flush()
                log(f"{self.command} {self.path} -> {up.status_code} in {time.time() - t0:.1f}s")
        except (BrokenPipeError, ConnectionResetError):
            log(f"{self.command} {self.path}: client disconnected")
        except httpx.HTTPError as e:
            self._error(502, f"upstream error: {e}")

    def _error(self, status: int, message: str) -> None:
        import json

        data = json.dumps({"type": "error", "error": {"type": "api_error", "message": message}}).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
        log(f"{self.command} {self.path}: {status} {message}")

    do_POST = _proxy
    do_GET = _proxy


if __name__ == "__main__":
    log(f"Console-login auth adapter on http://127.0.0.1:{PORT} -> {UPSTREAM}")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
