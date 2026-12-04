"""Runs real, read-only CodeAssist queries against the indexed eShop repo and saves the outputs for the video.

Uses CodeAssist's own tool functions (src/server.py) with TARGET_REPO pointed at eShop - the same thing the
MCP server does inside Claude - so the animated chat in the video shows genuine tool results.

Run: PYTHONDONTWRITEBYTECODE=1 <python with the tool's dependencies> -I tools/codeassist_probe.py <step>
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

CODEASSIST = Path(r"C:\path\to\CodeAssist")
ESHOP = Path(r"C:\path\to\eShop")
OUT = Path(__file__).resolve().parents[1] / "studio" / "public" / "data" / "codeassist"

os.environ["TARGET_REPO"] = str(ESHOP)
sys.path.insert(0, str(CODEASSIST / "src"))
import server  # noqa: E402  (CodeAssist's MCP server module; tools are plain functions)


def tool(name: str):
    obj = getattr(server, name)
    return getattr(obj, "fn", obj)  # FastMCP may wrap the function


def save(name: str, data) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.json").write_text(json.dumps(data, indent=2, default=str), encoding="utf-8")


def main(step: str, *args: str) -> None:
    if step == "stats":
        data = tool("get_graph_statistics")()
        save("graph_stats", data)
        print(json.dumps({k: data[k] for k in ("node_counts", "edge_counts")}, indent=1)[:2500])
        print("hubs:", [(h.get("name"), h.get("degree")) for h in data.get("hub_nodes", [])])
    elif step == "search":
        query = " ".join(args)
        data = tool("semantic_code_search")(query, n_results=8)
        save("search_" + "_".join(args)[:40], data)
        for r in data:
            meta = r.get("metadata", r)
            print(json.dumps(meta, default=str)[:300])
    elif step == "affected":
        node_id = args[0]
        data = tool("find_affected_nodes")(node_id, direction="in", max_depth=3, limit=60)
        save("affected", data)
        print(json.dumps(data, default=str)[:3000])
    elif step == "details":
        print(json.dumps(tool("get_node_details")(args[0]), default=str)[:2000])
    elif step == "edges":
        print(json.dumps(tool("get_node_edge_summary")(args[0]), default=str)[:2000])
    else:
        sys.exit(f"unknown step {step}")


if __name__ == "__main__":
    main(*sys.argv[1:])
