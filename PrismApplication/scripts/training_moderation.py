import json
import re
import sys
from pathlib import Path

try:
    from transformers import pipeline
except Exception:
    pipeline = None


TEXT_BLOCK_KEYWORDS = {
    "blood", "gore", "kill", "murder", "terror", "rape", "porn", "nudity",
    "nude", "weapon", "suicide", "self-harm", "violence", "abuse"
}

IMAGE_HINT_KEYWORDS = {
    "blood", "gore", "dead", "corpse", "nude", "nudity", "violence", "weapon"
}

_TEXT_PIPE = None
_IMAGE_PIPE = None


def _emit(data):
    sys.stdout.write(json.dumps(data, ensure_ascii=True))


def _tokenize(text: str):
    return set(re.findall(r"[a-z0-9\-']+", (text or "").lower()))


def _build_text_pipeline(model_name: str):
    global _TEXT_PIPE
    if _TEXT_PIPE is None and pipeline is not None:
        _TEXT_PIPE = pipeline("text-classification", model=model_name, top_k=5, truncation=True)
    return _TEXT_PIPE


def _build_image_pipeline(model_name: str):
    global _IMAGE_PIPE
    if _IMAGE_PIPE is None and pipeline is not None:
        _IMAGE_PIPE = pipeline("image-classification", model=model_name, top_k=5)
    return _IMAGE_PIPE


def _result(safe: bool, score: float, reasons, mode: str, review_required: bool = False):
    return {
        "safe": bool(safe),
        "score": round(min(max(float(score), 0.0), 1.0), 3),
        "reasons": (reasons or [])[:8],
        "mode": mode,
        "review_required": bool(review_required),
    }


def _score_text_hf(title: str, description: str, model_name: str):
    reasons = []
    score = 0.0
    pipe = _build_text_pipeline(model_name)
    if pipe is None:
        return score, ["text_model_unavailable"]
    result = pipe(f"{title}\n{description}")
    rows = result[0] if isinstance(result, list) and result and isinstance(result[0], list) else result
    for item in rows:
        label = str(item.get("label", "")).lower()
        prob = float(item.get("score", 0.0))
        if any(k in label for k in ["toxic", "obscene", "insult", "threat", "hate", "sexual", "violence"]):
            score = max(score, prob)
            reasons.append(f"text_model:{label}")
    return score, reasons


def _score_image_hf(image_path: str, model_name: str):
    reasons = []
    score = 0.0
    if not image_path:
        return score, reasons
    p = Path(image_path)
    if not p.exists():
        return 0.15, ["image_missing"]
    pipe = _build_image_pipeline(model_name)
    if pipe is None:
        return 0.0, ["image_model_unavailable"]
    result = pipe(str(p))
    rows = result if isinstance(result, list) else [result]
    for item in rows:
        label = str(item.get("label", "")).lower()
        prob = float(item.get("score", 0.0))
        if any(k in label for k in ["nsfw", "nudity", "porn", "blood", "gore", "violence", "weapon"]):
            score = max(score, prob)
            reasons.append(f"image_model:{label}")
    return score, reasons


def _score_keyword_fallback(title: str, description: str, image_path: str):
    reasons = []
    text_tokens = _tokenize(f"{title} {description}")
    matched_text = sorted(TEXT_BLOCK_KEYWORDS.intersection(text_tokens))
    text_score = min(0.85, 0.22 * len(matched_text))
    if matched_text:
        reasons.extend([f"text_kw:{k}" for k in matched_text[:5]])

    image_score = 0.0
    if image_path:
        p = Path(image_path)
        if p.exists():
            file_tokens = _tokenize(p.name)
            matched_image = sorted(IMAGE_HINT_KEYWORDS.intersection(file_tokens))
            image_score = min(0.8, 0.28 * len(matched_image))
            if matched_image:
                reasons.extend([f"image_kw:{k}" for k in matched_image[:5]])
        else:
            image_score = 0.1
            reasons.append("image_missing")
    return text_score, image_score, reasons


def moderate(payload):
    title = str(payload.get("title") or "")
    description = str(payload.get("description") or "")
    image_path = str(payload.get("imagePath") or "")
    text_model = str(payload.get("textModel") or "unitary/toxic-bert")
    image_model = str(payload.get("imageModel") or "Falconsai/nsfw_image_detection")
    text_weight = float(payload.get("textWeight") or 0.55)
    image_weight = float(payload.get("imageWeight") or 0.45)
    enable_hf = bool(payload.get("enableHf", True))

    # Fast deterministic rules first (no heavy model startup).
    text_score_kw, image_score_kw, kw_reasons = _score_keyword_fallback(title, description, image_path)
    rule_score = (text_weight * text_score_kw) + (image_weight * image_score_kw)
    if any("blood" in r or "gore" in r or "violence" in r for r in kw_reasons):
        return _result(False, max(rule_score, 0.9), kw_reasons, "rule_only", False)
    if rule_score >= 0.65:
        return _result(False, rule_score, kw_reasons, "rule_only", False)

    if not enable_hf:
        return _result(True, rule_score, kw_reasons, "rule_only", False)

    reasons = []
    reasons.extend(kw_reasons)
    try:
        text_score_hf, text_reasons_hf = _score_text_hf(title, description, text_model)
        image_score_hf, image_reasons_hf = _score_image_hf(image_path, image_model)
        reasons.extend(text_reasons_hf)
        reasons.extend(image_reasons_hf)

        # If models are unavailable, require admin review instead of auto-approve.
        if "text_model_unavailable" in text_reasons_hf or "image_model_unavailable" in image_reasons_hf:
            return _result(True, rule_score, reasons, "hf_unavailable", True)

        text_score = max(text_score_hf, text_score_kw)
        image_score = max(image_score_hf, image_score_kw)
        final_score = (text_weight * text_score) + (image_weight * image_score)
        blocked = final_score >= 0.65 or any("blood" in r or "gore" in r or "violence" in r for r in reasons)
        return _result(not blocked, final_score, reasons, "hf", False)
    except Exception as exc:
        reasons.append(f"hf_error:{type(exc).__name__}")
        return _result(True, rule_score, reasons, "hf_unavailable", True)


def main():
    if len(sys.argv) < 2:
        _emit(_result(True, 0.0, ["no_payload"], "timeout_guard", True))
        return
    try:
        payload = json.loads(sys.argv[1])
        _emit(moderate(payload))
    except Exception as exc:
        _emit(_result(True, 0.0, [f"script_error:{type(exc).__name__}"], "timeout_guard", True))


if __name__ == "__main__":
    main()
