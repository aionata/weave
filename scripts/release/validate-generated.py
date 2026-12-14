#!/usr/bin/env python3
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CLI = ROOT / "packages/validator/dist/adapters/shared/cli.js"


def main():
    if not CLI.exists():
        raise ValueError("Build packages/validator before validating generated adapters")
    results = []
    with tempfile.TemporaryDirectory() as temporary:
        for host in ["claude-code", "codex", "kimi-code"]:
            output = Path(temporary) / host
            command = ["node", str(CLI), "--host", host, "--out", str(output), "--id", "weave.design.find-usage", "--id", "weave.enterprise.solution-evaluation"]
            subprocess.run(command, check=True, capture_output=True, text=True)
            report = json.loads((output / "weave-generation.json").read_text())
            if report["compatibility"]["status"] != "Untested" or report["compatibility"]["evidence"]:
                raise ValueError(f"Unsupported compatibility claim for {host}")
            if host == "kimi-code":
                skill = output / ".kimi-code/skills/find-usage/SKILL.md"
            else:
                skill = output / ".agents/skills/find-usage/SKILL.md" if host == "codex" else output / "skills/find-usage/SKILL.md"
                manifest_path = output / (".claude-plugin/plugin.json" if host == "claude-code" else ".codex-plugin/plugin.json")
                manifest = json.loads(manifest_path.read_text())
                if manifest["name"] != "weave" or (host == "codex" and manifest["skills"] != "./.agents/skills"):
                    raise ValueError(f"Invalid native plugin manifest for {host}")
            if skill.read_bytes() != (ROOT / "core/skills/design/find-usage/SKILL.md").read_bytes():
                raise ValueError(f"Canonical skill changed for {host}")
            if not (output / "weave/workflows/solution-evaluation/WORKFLOW.md").exists():
                raise ValueError(f"Workflow fallback missing for {host}")
            results.append({"host": host, "generation": "passed", "execution": "Untested"})
    print(json.dumps({"adapters": results, "hostExecutionVerified": False}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=__import__("sys").stderr)
        raise SystemExit(1)
