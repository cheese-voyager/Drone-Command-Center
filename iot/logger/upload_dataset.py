"""Upload a completed logger session to the Drone Command Center backend as JSON.

Example (run from the repository root):
    uv run --project iot python iot/logger/upload_dataset.py iot/logger/log_output/testflight_date_04-12-26_10-30
"""

import argparse
import csv
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any


SESSION_ID_PATTERN = re.compile(r"^[A-Za-z0-9_.-]{1,128}$")


def read_json(path: Path) -> dict[str, Any]:
    try:
        with path.open(encoding="utf-8") as source:
            data = json.load(source)
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"Cannot read {path}: {exc}") from exc
    if not isinstance(data, dict):
        raise TypeError(f"Expected a JSON object in {path}")
    return data


def read_csv(path: Path) -> list[dict[str, Any]]:
    if not path.is_file():
        return []
    with path.open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source, skipinitialspace=True))


def build_dataset(session_dir: Path) -> dict[str, Any]:
    session_dir = session_dir.resolve()
    summary_path = session_dir / "flight_summary.json"
    if not summary_path.is_file():
        raise ValueError(f"Missing completed-session summary: {summary_path}")

    report = read_json(summary_path)
    session_id = session_dir.name
    if not SESSION_ID_PATTERN.fullmatch(session_id):
        raise ValueError("Session folder name must contain only letters, numbers, '.', '_' or '-'")

    session = report.get("session")
    telemetry = report.get("flight_telemetry")
    mission_and_dropper = report.get("mission_and_dropper")
    messages = report.get("messages")
    if not all(isinstance(value, dict) for value in (session, telemetry, mission_and_dropper)):
        raise ValueError("flight_summary.json is missing session, flight_telemetry, or mission_and_dropper")
    if not isinstance(messages, list):
        raise TypeError("flight_summary.json must contain a messages array")

    return {
        "session_id": session_id,
        "session": session,
        "flight_telemetry": telemetry,
        "mission_and_dropper": mission_and_dropper,
        "messages": messages,
        "merged_telemetry": read_csv(session_dir / "merged.csv"),
        "message_summary": read_csv(session_dir / "summary.csv"),
    }


def post_dataset(url: str, payload: dict[str, Any], timeout: float) -> dict[str, Any]:
    body = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            response_body = response.read().decode("utf-8")
            return json.loads(response_body) if response_body else {}
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Backend returned HTTP {exc.code}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Could not connect to backend: {exc.reason}") from exc


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Upload a completed flight dataset as JSON")
    parser.add_argument("session_dir", type=Path, help="Completed logger session folder")
    parser.add_argument(
        "--backend-url",
        default="http://127.0.0.1:8000",
        help="Backend base URL (default: http://127.0.0.1:8000)",
    )
    parser.add_argument("--timeout", type=float, default=60.0, help="HTTP request timeout in seconds")
    parser.add_argument("--dry-run", action="store_true", help="Print JSON payload without uploading")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        payload = build_dataset(args.session_dir)
        if args.dry_run:
            print(json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False))
            return 0
        url = f"{args.backend_url.rstrip('/')}/dataset/flights"
        result = post_dataset(url, payload, args.timeout)
    except (ValueError, TypeError, RuntimeError, OSError) as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    print(f"[OK] Uploaded session {payload['session_id']}: {result}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
