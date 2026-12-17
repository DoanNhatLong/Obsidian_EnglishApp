"""Shared helpers for calling the AI providers (Groq, Gemini, OpenRouter).

Reads API keys and model names from the .env file in the project root.
Uses only the Python standard library.
"""
import difflib
import json
import urllib.error
import urllib.request
from pathlib import Path

VAULT = Path(__file__).resolve().parent.parent


def load_env(path: Path) -> dict:
    env = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                env[key.strip()] = value.strip()
    return env


def post_json(url: str, payload: dict, headers: dict) -> dict:
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "ai-task/1.0", **headers},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=300) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {error.code} from {url}: {body[:500]}") from error
    # OpenRouter can report a provider error with HTTP 200.
    if "error" in data:
        raise RuntimeError(f"Error from {url}: {data['error']}")
    return data


def call_openai_compatible(base_url: str, key: str, model: str, prompt: str) -> tuple[str, int]:
    data = post_json(
        f"{base_url}/chat/completions",
        {"model": model, "messages": [{"role": "user", "content": prompt}]},
        {"Authorization": f"Bearer {key}"},
    )
    if data["choices"][0].get("finish_reason") == "length":
        raise RuntimeError("The answer was cut off: output limit reached")
    return data["choices"][0]["message"]["content"], data.get("usage", {}).get("total_tokens", 0)


def call_groq(env: dict, prompt: str) -> tuple[str, int]:
    return call_openai_compatible(
        "https://api.groq.com/openai/v1", env["GROQ_API_KEY"], env["GROQ_MODEL"], prompt
    )


def call_openrouter(env: dict, prompt: str) -> tuple[str, int]:
    return call_openai_compatible(
        "https://openrouter.ai/api/v1", env["OPENROUTER_API_KEY"], env["OPENROUTER_MODEL"], prompt
    )


def call_gemini(env: dict, prompt: str) -> tuple[str, int]:
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{env['GEMINI_MODEL']}:generateContent"
    )
    data = post_json(
        url,
        {"contents": [{"parts": [{"text": prompt}]}]},
        {"x-goog-api-key": env["GEMINI_API_KEY"]},
    )
    if data["candidates"][0].get("finishReason") == "MAX_TOKENS":
        raise RuntimeError("The answer was cut off: output limit reached")
    tokens = data.get("usageMetadata", {}).get("totalTokenCount", 0)
    return data["candidates"][0]["content"]["parts"][0]["text"], tokens


PROVIDERS = {
    "groq": (call_groq, "GROQ_API_KEY"),
    "gemini": (call_gemini, "GEMINI_API_KEY"),
    "openrouter": (call_openrouter, "OPENROUTER_API_KEY"),
}


def describe_changes(before: str, after: str) -> str:
    if not before:
        return f"Wrote {len(after.splitlines())} lines"
    diff = [d[0] for d in difflib.ndiff(before.splitlines(), after.splitlines())]
    return f"Changed: +{diff.count('+')} / -{diff.count('-')} lines"


def strip_code_fence(text: str) -> str:
    text = text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1] if "\n" in text else ""
        if text.rstrip().endswith("```"):
            text = text.rstrip()[:-3]
    return text.strip() + "\n"
