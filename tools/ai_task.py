"""Run a multi-step task where each step is delegated to one AI.

Usage:
    python tools/ai_task.py tasks/<task>.toml [--steps 3,4]

Each step sends a prompt plus the content of its input files to one provider
and saves the answer to a file. The whole run becomes one entry in "AI Log.md".
"""
import argparse
import re
import sys
import time
import tomllib
from pathlib import Path

from ai_log import log_calls, set_area
from ai_providers import PROVIDERS, VAULT, describe_changes, load_env, strip_code_fence

FENCED_BLOCK = re.compile(r"```[\w-]*\n(.*?)\n```", re.DOTALL)
RETRYABLE = ("HTTP 429", "HTTP 502", "HTTP 503")
RETRY_DELAYS = (20, 60)


def build_prompt(step: dict) -> str:
    parts = [step["prompt"].strip()]
    for name in step.get("inputs", []):
        parts.append(f"=== FILE: {name} ===\n{(VAULT / name).read_text(encoding='utf-8')}\n=== END FILE ===")
    return "\n\n".join(parts)


def clean_answer(answer: str, target: Path) -> str:
    if target.suffix == ".md":
        return strip_code_fence(answer)
    blocks = FENCED_BLOCK.findall(answer)
    text = max(blocks, key=len) if blocks else strip_code_fence(answer)
    if target.suffix == ".html" and "</html>" not in text:
        raise RuntimeError("Incomplete HTML: the answer was cut off")
    return text.strip() + "\n"


def call_with_retry(ai: str, env: dict, prompt: str) -> tuple[str, int]:
    for delay in (*RETRY_DELAYS, None):
        try:
            return PROVIDERS[ai][0](env, prompt)
        except RuntimeError as error:
            if delay is None or not str(error).startswith(RETRYABLE):
                raise
            print(f"    {str(error)[:8]}, retrying in {delay}s...")
            time.sleep(delay)
    raise AssertionError("unreachable")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("task", type=Path, help="TOML task file")
    parser.add_argument("--area", choices=["fe", "be"], default="fe", help="Which log to write: fe or be")
    parser.add_argument("--steps", help="Only run these step numbers, e.g. 3,4")
    args = parser.parse_args()
    set_area(args.area)

    task = tomllib.loads(args.task.read_text(encoding="utf-8"))
    env = load_env(VAULT / ".env")
    selected = {int(n) for n in args.steps.split(",")} if args.steps else None

    calls = []
    failed = False
    for number, step in enumerate(task["steps"], 1):
        if selected and number not in selected:
            continue
        ai, target = step["ai"], VAULT / step["save"]
        print(f"[{number}] {step['task']} with {ai}...")
        record = {"ai": ai, "model": env[f"{ai.upper()}_MODEL"], "task": step["task"], "tokens": 0}
        calls.append(record)
        started = time.perf_counter()
        try:
            answer, record["tokens"] = call_with_retry(ai, env, build_prompt(step))
            text = clean_answer(answer, target)
            before = target.read_text(encoding="utf-8") if target.exists() else ""
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(text, encoding="utf-8")
            record["result"] = f"{describe_changes(before, text)} ({step['save']})"
        except Exception as error:
            record["result"] = f"FAILED: {str(error)[:200]}"
            failed = True
        record["seconds"] = time.perf_counter() - started
        print(f"    {record['result']} [{record['seconds']:.0f}s, {record['tokens']} tokens]")
        if failed:
            break

    log_calls(task["title"], task["request"], task["output"], calls)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
