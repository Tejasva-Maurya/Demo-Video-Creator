"""Turns on "Write with AI" (Claude) in the Hirestead SANDBOX database, via Hirestead's own AI service.

Provider Claude with Hirestead's default Claude model, medium effort, a $2/month safety cap, consent given.
Stop the running Hirestead first (it holds a lock). Then start it with
  ANTHROPIC_BASE_URL=http://127.0.0.1:11436 ANTHROPIC_API_KEY=<the per-run key tools/ai/console_auth_proxy.py prints>
so requests go through tools/ai/console_auth_proxy.py (the `ant auth login` Console session).

Run (from the workspace): PYTHONDONTWRITEBYTECODE=1 /path/to/<tool-repo>/.venv/Scripts/python.exe tools/hirestead_ai_on.py
"""

import os
from pathlib import Path

from hirestead.bootstrap import build_services
from hirestead.config import Settings

DATA = Path(__file__).resolve().parents[1] / "sandbox" / "hirestead-data"

# The app only needs to see that a key is configured; the real auth happens in the local proxy (per-run key).
svc = build_services(Settings(data_dir=DATA), backup=False, env_key=lambda: os.environ.get("ANTHROPIC_API_KEY", "set-at-launch"))
settings = svc.ai.save_settings("claude", effort="medium", monthly_limit=2)
svc.ai.give_consent()
print("AI settings:", settings.provider, settings.model, settings.effort, f"limit=${settings.monthly_limit}", "consent=yes")
svc.close()
