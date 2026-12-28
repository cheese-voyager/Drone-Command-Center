"""Tiruan MongoDB in-memory untuk unit/integration test tanpa server MongoDB."""
from __future__ import annotations

from copy import deepcopy
from typing import Any

from bson import ObjectId
from pymongo import DESCENDING


def _get_nested(doc: dict[str, Any], dotted: str) -> Any:
    cur: Any = doc
    for part in dotted.split("."):
        if not isinstance(cur, dict) or part not in cur:
            return None
        cur = cur[part]
    return cur


def _matches(doc: dict[str, Any], filt: dict[str, Any]) -> bool:
    for key, expected in filt.items():
        val = _get_nested(doc, key)
        if isinstance(expected, dict):
            if "$gte" in expected and (val is None or val < expected["$gte"]):
                return False
            if "$lte" in expected and (val is None or val > expected["$lte"]):
                return False
            continue
        if val != expected:
            return False
    return True


class FakeCursor:
    def __init__(self, docs: list[dict[str, Any]]):
        self._docs = docs

    def sort(self, field: str, direction: int) -> FakeCursor:
        reverse = direction == DESCENDING
        self._docs.sort(key=lambda d: _get_nested(d, field) or 0, reverse=reverse)
        return self

    def limit(self, count: int) -> FakeCursor:
        self._docs = self._docs[:count]
        return self

    def __iter__(self):
        return iter(self._docs)


class FakeCollection:
    def __init__(self, name: str):
        self.name = name
        self.docs: list[dict[str, Any]] = []
        self.indexes: list[tuple[Any, dict[str, Any]]] = []
        self._index_map: dict[str, dict[str, Any]] = {"_id_": {}}

    def create_index(self, keys: Any, **kwargs: Any) -> str:
        self.indexes.append((keys, kwargs))
        if isinstance(keys, str):
            idx_name = f"{keys}_1"
        elif isinstance(keys, list):
            idx_name = "_".join(f"{k}_{d}" for k, d in keys)
        else:
            idx_name = "idx"
        self._index_map[idx_name] = kwargs
        return idx_name

    def index_information(self) -> dict[str, dict[str, Any]]:
        return dict(self._index_map)

    def drop_index(self, name: str) -> None:
        self._index_map.pop(name, None)

    def insert_many(self, docs: list[dict[str, Any]], ordered: bool = False) -> None:
        for d in docs:
            item = deepcopy(d)
            item.setdefault("_id", ObjectId())
            self.docs.append(item)

    def replace_one(self, filt: dict[str, Any], replacement: dict[str, Any]) -> None:
        for idx, existing in enumerate(self.docs):
            if _matches(existing, filt):
                new_doc = deepcopy(replacement)
                new_doc["_id"] = existing["_id"]
                self.docs[idx] = new_doc
                return

    def bulk_write(self, ops: list[Any], ordered: bool = False) -> None:
        for op in ops:
            filt = getattr(op, "_filter", None)
            doc = getattr(op, "_doc", None)
            if filt is None or doc is None:
                continue
            payload = deepcopy(doc.get("$set", doc))
            updated = False
            for idx, existing in enumerate(self.docs):
                if _matches(existing, filt):
                    merged = {**existing, **payload}
                    self.docs[idx] = merged
                    updated = True
                    break
            if not updated:
                payload.setdefault("_id", ObjectId())
                self.docs.append(payload)

    def find(self, query: dict[str, Any] | None = None) -> FakeCursor:
        q = query or {}
        matched = [deepcopy(d) for d in self.docs if _matches(d, q)]
        return FakeCursor(matched)

    def find_one(self, query: dict[str, Any] | None = None) -> dict[str, Any] | None:
        q = query or {}
        for d in self.docs:
            if _matches(d, q):
                return deepcopy(d)
        return None

    def count_documents(self, query: dict[str, Any] | None = None) -> int:
        q = query or {}
        return sum(1 for d in self.docs if _matches(d, q))


class FakeDatabase:
    def __init__(self):
        self.collections: dict[str, FakeCollection] = {}
        self.created_meta: dict[str, dict[str, Any]] = {}

    def list_collection_names(self) -> list[str]:
        return list(self.collections.keys())

    def create_collection(self, name: str, **kwargs: Any) -> FakeCollection:
        self.created_meta[name] = kwargs
        col = self.collections.setdefault(name, FakeCollection(name))
        return col

    def drop_collection(self, name: str) -> None:
        self.collections.pop(name, None)

    def __getitem__(self, name: str) -> FakeCollection:
        return self.collections.setdefault(name, FakeCollection(name))
