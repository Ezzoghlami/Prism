"""
Small local vector store used instead of ChromaDB.

It keeps the same RAG behavior needed by this project while avoiding
Windows builds of chroma-hnswlib / hnswlib.
"""

import json
import math
import os
from pathlib import Path
from typing import Iterable

from config import CHROMA_COLLECTION, CHROMA_PATH


def _store_file() -> Path:
    base = Path(CHROMA_PATH)
    base.mkdir(parents=True, exist_ok=True)
    return base / f"{CHROMA_COLLECTION}.json"


def _load_records() -> list[dict]:
    path = _store_file()
    if not path.exists():
        return []
    try:
        with path.open("r", encoding="utf-8") as handle:
            data = json.load(handle)
        return data if isinstance(data, list) else []
    except Exception:
        return []


def count() -> int:
    return len(_load_records())


def reset_and_add(
    documents: list[str],
    embeddings: list[list[float]],
    ids: list[str],
    metadatas: list[dict],
) -> int:
    records = []
    for doc_id, text, embedding, metadata in zip(ids, documents, embeddings, metadatas):
        records.append({
            "id": str(doc_id),
            "text": text,
            "embedding": [float(x) for x in embedding],
            "metadata": metadata or {},
        })

    temp_path = _store_file().with_suffix(".tmp")
    with temp_path.open("w", encoding="utf-8") as handle:
        json.dump(records, handle, ensure_ascii=False)
    os.replace(temp_path, _store_file())
    return len(records)


def query(
    query_embedding: Iterable[float],
    n_results: int = 10,
    where: dict | None = None,
) -> list[dict]:
    query_vec = [float(x) for x in query_embedding]
    records = _load_records()
    if where:
        records = [record for record in records if _matches_where(record.get("metadata", {}), where)]

    scored = []
    for record in records:
        score = _cosine_similarity(query_vec, record.get("embedding", []))
        scored.append({
            "text": record.get("text", ""),
            "metadata": record.get("metadata", {}),
            "relevance_score": round(score, 3),
        })

    scored.sort(key=lambda item: item["relevance_score"], reverse=True)
    return scored[: max(0, n_results)]


def _matches_where(metadata: dict, where: dict) -> bool:
    if "$and" in where and isinstance(where["$and"], list):
        return all(_matches_where(metadata, clause) for clause in where["$and"])

    for key, expected in where.items():
        if str(metadata.get(key, "")) != str(expected):
            return False
    return True


def _cosine_similarity(left: list[float], right: list[float]) -> float:
    if not left or not right or len(left) != len(right):
        return 0.0

    dot = sum(a * b for a, b in zip(left, right))
    left_norm = math.sqrt(sum(a * a for a in left))
    right_norm = math.sqrt(sum(b * b for b in right))
    if left_norm == 0 or right_norm == 0:
        return 0.0
    return dot / (left_norm * right_norm)
