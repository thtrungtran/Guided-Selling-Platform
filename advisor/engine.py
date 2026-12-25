"""Bộ máy luật: lọc cứng -> chấm điểm theo nhãn -> xếp hạng -> lý do và huy hiệu.

Hàm thuần: nhận danh sách sản phẩm (dict) + tiêu chí, trả kết quả; không đọc CSDL hay mạng.
"""
from dataclasses import dataclass, field

from .text import in_budget, norm_tag

NO_RESULT = "Chưa có mẫu phù hợp với tiêu chí này. Bạn thử đổi ngân sách hoặc ưu tiên nhé."


@dataclass
class Criteria:
    need: str | None = None
    budget: str | None = None
    priority: str | None = None
    keywords: list = field(default_factory=list)

    def is_empty(self):
        return not (self.need or self.budget or self.priority or self.keywords)


def _lower_first(text):
    return text[:1].lower() + text[1:]


def _tag_set(product, rules):
    tags = []
    for raw in product.get("tags", []):
        tag = norm_tag(raw, rules.aliases)
        if tag and tag not in tags:
            tags.append(tag)
    return tags


def _public(product, tags, score, reasons, badge):
    return {
        "id": product["id"],
        "category_id": product.get("category_id"),
        "name": product["name"],
        "description": product.get("description", ""),
        "specs": product.get("specs", ""),
        "image_url": product.get("image_url", ""),
        "price": product["price"],
        "stock": product["stock"],
        "tags": tags,
        "score": score,
        "reasons": reasons,
        "badge": badge,
    }


def _wanted(criteria, rules):
    """Nhãn cần chấm điểm và trọng số: nhu cầu > ưu tiên > nhãn tách từ câu hỏi."""
    wanted = {}
    if criteria.need:
        wanted[criteria.need] = rules.weights["need"]
    if criteria.priority:
        wanted.setdefault(criteria.priority, rules.weights["priority"])
    for tag in criteria.keywords:
        wanted.setdefault(tag, rules.weights["keyword"])
    return wanted


def _reason(tag, rules):
    label = rules.labels.get(tag)
    if not label:
        return None
    return f"Phù hợp cho {_lower_first(label)}" if tag in rules.need_ids else label


def recommend(products, criteria, rules):
    budget = rules.budget(criteria.budget) if criteria.budget else None
    pool = []
    for product in products:
        tags = _tag_set(product, rules)
        if rules.excluded_tags & set(tags):
            continue
        if budget and not in_budget(product["price"], budget):
            continue
        pool.append((product, tags))

    wanted = _wanted(criteria, rules)
    budget_reason = f"Nằm trong ngân sách {_lower_first(budget['label'])}" if budget else None
    ranked = []
    if not wanted:
        # Chỉ chọn ngân sách: không có nhãn để chấm điểm -> xếp giá tăng dần rồi id, không có %.
        for product, tags in sorted(pool, key=lambda item: (item[0]["price"], item[0]["id"])):
            ranked.append((None, product, tags, [budget_reason] if budget_reason else []))
    else:
        total = sum(wanted.values())
        for product, tags in pool:
            matched = [tag for tag in wanted if tag in tags]
            score = round(100 * sum(wanted[t] for t in matched) / total)
            if score < rules.threshold:
                continue
            reasons = [r for r in (_reason(t, rules) for t in matched) if r]
            if budget_reason:
                reasons.append(budget_reason)
            ranked.append((score, product, tags, reasons[:4]))
        ranked.sort(key=lambda item: (-item[0], item[1]["price"], item[1]["id"]))

    top = ranked[: rules.max_items]
    if not top:
        return {"items": [], "message": NO_RESULT}

    cheapest = min(top, key=lambda item: (item[1]["price"], item[1]["id"]))
    items = []
    for index, (score, product, tags, reasons) in enumerate(top):
        badge = None
        if wanted and index == 0:
            badge = "Điểm cao nhất"
        elif not wanted and index == 0:
            badge = "Giá thấp nhất"
        elif product["id"] == cheapest[1]["id"] and len(top) > 1:
            badge = "Giá thấp nhất"
        items.append(_public(product, tags, score, reasons, badge))
    return {"items": items, "message": None}
