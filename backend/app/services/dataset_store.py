"""Persistent storage for uploaded flight datasets."""
import json
import re
import threading
from pathlib import Path

from app.core.logger import get_logger
from app.schemas.dataset import FlightDataset

log = get_logger("dataset_store")


class DatasetStore:
    def __init__(self, directory: Path):
        self.directory = Path(directory) / "flight_datasets"
        self.directory.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()

    def save(self, dataset: FlightDataset) -> Path:
        session_id = dataset.session_id
        if not re.fullmatch(r"[A-Za-z0-9_.-]{1,128}", session_id):
            raise ValueError("Invalid session_id")
        path = self.directory / f"{session_id}.json"
        temp_path = path.with_suffix(".json.tmp")
        payload = dataset.model_dump(mode="json")
        with self._lock:
            with temp_path.open("w", encoding="utf-8") as output:
                json.dump(payload, output, ensure_ascii=False, allow_nan=False)
                output.flush()
            temp_path.replace(path)
        log.info("Flight dataset stored: %s", session_id)
        return path

    def list_ids(self) -> list[str]:
        return sorted(path.stem for path in self.directory.glob("*.json"))

    def load(self, session_id: str) -> dict | None:
        if not re.fullmatch(r"[A-Za-z0-9_.-]{1,128}", session_id):
            return None
        path = self.directory / f"{session_id}.json"
        if not path.is_file():
            return None
        with self._lock, path.open(encoding="utf-8") as source:
            return json.load(source)
