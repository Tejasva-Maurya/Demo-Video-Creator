"""Shared Claude client for the demo tools (bridges and probes).

Credentials, first match wins:
  1. ANTHROPIC_API_KEY environment variable
  2. the `ant auth login` Console profile (the SDK resolves and refreshes it itself)
  3. a Console API key the USER saved in ~/.demo-anthropic-api-key (never written by Claude)
  4. ANTHROPIC_AUTH_TOKEN environment variable (OAuth bearer token; sent with the OAuth beta header)

Note: Claude subscription / Claude Code OAuth tokens are not accepted for direct API use (they return 429).
Never disguise requests as Claude Code to get around that - use a Console API key or `ant auth login`.
Run this file directly to send one tiny test request.
"""

from __future__ import annotations

import sys as _sys

_sys.dont_write_bytecode = True  # never leave __pycache__ in the workspace or a tool repo

import os
from pathlib import Path

import anthropic

APPDATA = Path(os.environ.get("APPDATA", str(Path.home() / ".config")))
ANT_CREDENTIALS = [APPDATA / "Anthropic" / "credentials" / "default.json", Path.home() / ".config" / "anthropic" / "credentials" / "default.json"]
KEY_FILE = Path.home() / ".demo-anthropic-api-key"
OAUTH_BETA = "oauth-2025-04-20"


def make_client() -> tuple[anthropic.Anthropic, list[str]]:
    """Returns (client, extra_betas). extra_betas must be added to beta requests when an OAuth token is used."""
    if os.environ.get("ANTHROPIC_API_KEY"):
        return anthropic.Anthropic(), []
    if any(p.exists() for p in ANT_CREDENTIALS):
        return anthropic.Anthropic(), []
    if KEY_FILE.exists() and KEY_FILE.read_text(encoding="utf-8").strip():
        return anthropic.Anthropic(api_key=KEY_FILE.read_text(encoding="utf-8").strip()), []
    token = os.environ.get("ANTHROPIC_AUTH_TOKEN", "")
    if token:
        return anthropic.Anthropic(auth_token=token, default_headers={"anthropic-beta": OAUTH_BETA}), [OAUTH_BETA]
    raise SystemExit(
        "No Claude credential. Use one of: ANTHROPIC_API_KEY, `ant auth login`, or save a Console API key to "
        f"{KEY_FILE} yourself - in YOUR OWN terminal (input stays hidden; do not paste the key into a chat):\n"
        "  PowerShell: $s = Read-Host 'Console API key' -AsSecureString; "
        "[Net.NetworkCredential]::new('', $s).Password | Set-Content -NoNewline \"$HOME\\.demo-anthropic-api-key\"\n"
        "  bash/zsh:   printf 'Console API key: '; read -rs k; echo; printf %s \"$k\" > ~/.demo-anthropic-api-key; "
        "chmod 600 ~/.demo-anthropic-api-key; unset k"
    )


if __name__ == "__main__":
    client, _ = make_client()
    try:
        msg = client.messages.create(
            model="claude-opus-5-5",
            max_tokens=200,
            output_config={"effort": "low"},
            messages=[{"role": "user", "content": "Reply with exactly: credential ok"}],
        )
        text = "".join(b.text for b in msg.content if b.type == "text")
        print(f"OK model={msg.model} reply={text!r}")
    except anthropic.AuthenticationError as e:
        print(f"AUTH ERROR: {e.message}")
    except anthropic.PermissionDeniedError as e:
        print(f"PERMISSION DENIED: {e.message}")
    except anthropic.BadRequestError as e:
        print(f"BAD REQUEST (e.g. workspace spend limit reached): {e.message}")
    except anthropic.RateLimitError as e:
        print(f"RATE LIMITED (a subscription token used outside Claude Code also looks like this): {e.message}")
    except anthropic.APIStatusError as e:
        print(f"API ERROR {e.status_code}: {e.message}")
    except anthropic.APIConnectionError as e:
        print(f"CONNECTION ERROR: {e}")
