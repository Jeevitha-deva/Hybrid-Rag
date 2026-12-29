import json
from pathlib import Path

FILE = Path(__file__).resolve().parents[2] / "data" / "settings.json"
DEFAULTS = {"size": 200, "overlap": 40}


def load_settings() -> dict:
    try:
        return {**DEFAULTS, **json.loads(FILE.read_text(encoding="utf-8"))}
    except (OSError, ValueError):
        return dict(DEFAULTS)


def save_settings(size: int, overlap: int) -> dict:
    FILE.parent.mkdir(parents=True, exist_ok=True)
    data = {"size": size, "overlap": overlap}
    FILE.write_text(json.dumps(data), encoding="utf-8")
    return data
