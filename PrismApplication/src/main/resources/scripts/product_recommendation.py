import json
import sys
from collections import defaultdict


def _safe_float(value, default=0.0):
    try:
        return float(value)
    except Exception:
        return default


def _safe_int(value, default=0):
    try:
        return int(value)
    except Exception:
        return default


def _normalized_map(values):
    if not values:
        return {}
    max_value = max(values.values()) if values else 0
    if max_value <= 0:
        return {k: 0.0 for k in values}
    return {k: v / max_value for k, v in values.items()}


def main():
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps({"recommendations": []}))
        return

    payload = json.loads(raw)
    products = payload.get("products", [])
    history = payload.get("user_history", [])
    global_popularity = {
        _safe_int(k): _safe_int(v)
        for k, v in (payload.get("global_popularity") or {}).items()
    }
    top_k = max(1, min(_safe_int(payload.get("top_k", 6), 6), 20))

    category_weights = defaultdict(float)
    purchased_quantities = defaultdict(float)
    avg_price_weighted_sum = 0.0
    avg_price_weight = 0.0

    for event in history:
        status = str(event.get("status", "")).upper()
        if status in {"CANCELLED", "REFUNDED"}:
            continue

        qty = max(0, _safe_int(event.get("quantity", 0)))
        if qty == 0:
            continue

        category_id = _safe_int(event.get("categoryId"))
        product_id = _safe_int(event.get("productId"))
        category_weights[category_id] += qty
        purchased_quantities[product_id] += qty

    category_weights = _normalized_map(category_weights)
    popularity_norm = _normalized_map(global_popularity)

    # compute mean purchased price if possible
    product_by_id = {int(p.get("id")): p for p in products if p.get("id") is not None}
    for product_id, qty in purchased_quantities.items():
        product = product_by_id.get(product_id)
        if not product:
            continue
        price = _safe_float(product.get("price"), 0.0)
        avg_price_weighted_sum += price * qty
        avg_price_weight += qty

    preferred_price = (avg_price_weighted_sum / avg_price_weight) if avg_price_weight > 0 else None

    scored = []
    for product in products:
        product_id = _safe_int(product.get("id"))
        stock = _safe_int(product.get("stock"))
        if stock <= 0:
            continue

        category_id = _safe_int(product.get("categoryId"))
        price = _safe_float(product.get("price"), 0.0)

        category_score = category_weights.get(category_id, 0.0)
        popularity_score = popularity_norm.get(product_id, 0.0)
        stock_score = min(1.0, stock / 20.0)

        if preferred_price and preferred_price > 0:
            price_distance = abs(price - preferred_price) / preferred_price
            price_score = max(0.0, 1.0 - price_distance)
        else:
            price_score = 0.5

        already_bought_penalty = min(0.35, purchased_quantities.get(product_id, 0.0) * 0.05)

        total_score = (
            0.50 * category_score
            + 0.25 * popularity_score
            + 0.15 * stock_score
            + 0.10 * price_score
            - already_bought_penalty
        )
        total_score = max(0.0, min(1.0, total_score))

        if category_score >= 0.5:
            reason = "Matches your most purchased category"
        elif popularity_score >= 0.6:
            reason = "Popular among other users"
        elif preferred_price is not None and price_score >= 0.75:
            reason = "Close to your usual price range"
        else:
            reason = "Good match based on stock and behavior"

        scored.append({
            "productId": product_id,
            "score": round(total_score, 4),
            "reason": reason
        })

    scored.sort(key=lambda x: x["score"], reverse=True)
    print(json.dumps({"recommendations": scored[:top_k]}))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(json.dumps({"recommendations": [], "error": str(exc)}))
