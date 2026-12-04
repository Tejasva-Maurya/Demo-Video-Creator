"""Request guard for the kit's local helper servers (Ollama bridge, Console-login auth adapter).

Both listen on 127.0.0.1 only, but a web page in the user's browser could still reach them (CSRF) or reach them
through a rebound DNS name. Every request must therefore:
  - be addressed to 127.0.0.1:<port> or localhost:<port> (Host header) - blocks DNS rebinding;
  - come without an Origin header, or from an origin listed in <PREFIX>_ORIGINS (comma separated) - blocks web pages;
  - carry a JSON body (POST) no larger than <PREFIX>_MAX_BODY bytes (default 4 MB).
Native apps (Python/Node SDKs, the ollama client) send no Origin header, so they are unaffected.
"""

from __future__ import annotations

import os
from http.server import BaseHTTPRequestHandler


class Guard:
    def __init__(self, port: int, prefix: str):
        self.hosts = {f"127.0.0.1:{port}", f"localhost:{port}", f"[::1]:{port}"}
        self.origins = {o.strip().rstrip("/") for o in os.environ.get(f"{prefix}_ORIGINS", "").split(",") if o.strip()}
        self.max_body = int(os.environ.get(f"{prefix}_MAX_BODY", str(4 * 1024 * 1024)))
        self.prefix = prefix

    def check(self, h: BaseHTTPRequestHandler, needs_body: bool) -> tuple[int, str] | None:
        """Returns (status, reason) to reject the request, or None to allow it."""
        host = (h.headers.get("Host") or "").strip().lower()
        if host not in self.hosts:
            return 421, f"unexpected Host header {host!r} (only 127.0.0.1/localhost are served)"
        origin = (h.headers.get("Origin") or "").strip().rstrip("/")
        if origin and origin not in self.origins:
            return 403, f"browser origin {origin!r} is not allowed (add it to {self.prefix}_ORIGINS if this is intended)"
        if needs_body:
            ctype = (h.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            if ctype not in ("application/json", ""):
                return 415, f"unsupported Content-Type {ctype!r} (JSON only)"
            if ctype == "" and origin:
                return 415, "missing Content-Type"
            try:
                n = int(h.headers.get("Content-Length") or 0)
            except ValueError:
                return 400, "bad Content-Length"
            if n > self.max_body:
                return 413, f"request body too large ({n} bytes > {self.max_body})"
        return None

    # ---- CORS for explicitly allowed browser origins (<PREFIX>_ORIGINS) -------------------------------------------
    def cors_headers(self, h: BaseHTTPRequestHandler) -> dict[str, str]:
        """Allow-origin headers when the request comes from an allowed origin, else none."""
        origin = (h.headers.get("Origin") or "").strip().rstrip("/")
        if origin and origin in self.origins:
            return {"Access-Control-Allow-Origin": origin, "Vary": "Origin"}
        return {}

    def preflight(self, h: BaseHTTPRequestHandler) -> None:
        """Answers a CORS preflight (OPTIONS): 204 with allow headers for allowed origins, 403 otherwise."""
        host = (h.headers.get("Host") or "").strip().lower()
        allowed = host in self.hosts and bool(self.cors_headers(h))
        h.send_response(204 if allowed else 403)
        if allowed:
            for k, v in self.cors_headers(h).items():
                h.send_header(k, v)
            h.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            h.send_header("Access-Control-Allow-Headers",
                          h.headers.get("Access-Control-Request-Headers") or "content-type, x-api-key, anthropic-version, anthropic-beta")
            h.send_header("Access-Control-Max-Age", "600")
        h.send_header("Content-Length", "0")
        h.end_headers()

    def drain(self, h: BaseHTTPRequestHandler) -> None:
        """Reads a small request body before rejecting, so clients get the error instead of a connection reset."""
        try:
            n = int(h.headers.get("Content-Length") or 0)
            if 0 < n <= self.max_body:
                h.rfile.read(n)
        except (ValueError, OSError):
            pass
