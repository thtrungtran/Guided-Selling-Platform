"""Các endpoint tư vấn: GET /questions, POST /recommend (đường demo chính), POST /chat (mở rộng)."""
import asyncio
from collections import OrderedDict
import logging
import time

from fastapi import APIRouter, HTTPException

from . import ai
from .engine import Criteria, recommend
from .rules import load_rules
from .schemas import ChatIn, RecommendIn
from .store import StoreUnavailable, load_candidates
from .text import find_tags, parse_budget
from collections import OrderedDict

log = logging.getLogger("advisor")
router = APIRouter(prefix="/api/advisor", tags=["advisor"])

CHAT_MEMORY: OrderedDict[str, list[dict]] = OrderedDict()
MAX_SESSIONS = 200
MAX_TURNS = 6
# Cache kết quả tư vấn (chỉ áp dụng cho câu hỏi đầu tiên không có history)
CHAT_CACHE: OrderedDict[str, tuple[float, dict]] = OrderedDict()
MAX_CACHE_ITEMS = 100
CACHE_TTL_SECONDS = 300  # 5 phút


def _get_history(session_id: str | None) -> list[dict]:
    if not session_id:
        return []
    return list(CHAT_MEMORY.get(session_id, []))


def _save_turn(session_id: str | None, user_text: str, bot_text: str) -> None:
    if not session_id:
        return
    history = CHAT_MEMORY.get(session_id, [])
    history.append({"role": "user", "text": user_text})
    history.append({"role": "assistant", "text": bot_text})
    CHAT_MEMORY[session_id] = history[-MAX_TURNS:]
    CHAT_MEMORY.move_to_end(session_id)
    while len(CHAT_MEMORY) > MAX_SESSIONS:
        CHAT_MEMORY.popitem(last=False)     


def _normalize_key(text: str) -> str:
    return " ".join(text.lower().split())


def _get_cache(message: str) -> dict | None:
    key = _normalize_key(message)
    entry = CHAT_CACHE.get(key)
    if not entry:
        return None
    expires_at, data = entry
    if time.monotonic() > expires_at:
        CHAT_CACHE.pop(key, None)
        return None
    CHAT_CACHE.move_to_end(key)
    return dict(data)


def _set_cache(message: str, body: dict) -> None:
    key = _normalize_key(message)
    CHAT_CACHE[key] = (time.monotonic() + CACHE_TTL_SECONDS, dict(body))
    CHAT_CACHE.move_to_end(key)
    while len(CHAT_CACHE) > MAX_CACHE_ITEMS:
        CHAT_CACHE.popitem(last=False)


STEP_TITLES = {
    "need": "Bạn dùng laptop để làm gì?",
    "budget": "Ngân sách của bạn khoảng bao nhiêu?",
    "priority": "Bạn ưu tiên điều gì nhất?",
}
NOT_UNDERSTOOD = "Mình chưa hiểu rõ nhu cầu. Bạn thử nói rõ hơn (ví dụ: học tập, dưới 15 triệu) hoặc chọn theo 3 bước nhé."


def _options(items):
    return [{"id": item["id"], "label": item["label"]} for item in items]


def _run(criteria):
    rules = load_rules()
    try:
        return recommend(load_candidates(rules.category), criteria, rules)
    except StoreUnavailable as error:
        raise HTTPException(503, "Chưa kết nối được kho hàng, bạn thử lại sau ít phút.") from error


def _body(mode, criteria, result, started, ai_reason=""):
    return {
        "mode": mode,
        "ai_reason": ai_reason,
        "criteria": {"need": criteria.need, "budget": criteria.budget, "priority": criteria.priority, "tags": criteria.keywords},
        "message": result["message"],
        "items": result["items"],
        "elapsed_ms": int((time.perf_counter() - started) * 1000),
    }


@router.get("/questions")
def questions():
    rules = load_rules()
    return {
        "steps": [
            {"key": "need", "title": STEP_TITLES["need"], "options": _options(rules.needs)},
            {"key": "budget", "title": STEP_TITLES["budget"], "options": _options(rules.budgets)},
            {"key": "priority", "title": STEP_TITLES["priority"], "options": _options(rules.priorities)},
        ],
        "ai_enabled": ai.enabled(),
        "max_message_length": 300,
    }


@router.post("/recommend")
def recommend_endpoint(payload: RecommendIn):
    started, rules = time.perf_counter(), load_rules()
    for value, valid, name in ((payload.need, rules.need_ids, "nhu cầu"), (payload.budget, rules.budget_ids, "ngân sách"), (payload.priority, rules.priority_ids, "ưu tiên")):
        if value is not None and value not in valid:
            raise HTTPException(422, f"Lựa chọn {name} không hợp lệ.")
    if not (payload.need or payload.budget or payload.priority):
        raise HTTPException(422, "Bạn hãy chọn ít nhất một tiêu chí.")
    criteria = Criteria(payload.need, payload.budget, payload.priority)
    result = _run(criteria)
    _attach_reasons(result["items"], criteria, rules)
    body = _body("rule", criteria, result, started)
    log.info("recommend mode=rule items=%d ms=%d", len(body["items"]), body["elapsed_ms"])
    return body


def _attach_reasons(items: list[dict], criteria: Criteria, rules) -> None:
    """Tạo câu giải thích ngắn gọn cho từng sản phẩm được gợi ý."""
    # Map id -> label tiếng Việt từ rules (fallback về chính id nếu không có)
    need_labels = {x["id"]: x["label"] for x in getattr(rules, "needs", [])}
    priority_labels = {x["id"]: x["label"] for x in getattr(rules, "priorities", [])}

    for item in items:
        reasons = []
        item_tags = set(item.get("tags") or [])

        # 1. Khớp nhu cầu chính
        if criteria.need and criteria.need in item_tags:
            label = need_labels.get(criteria.need, criteria.need)
            reasons.append(f"phù hợp nhu cầu {label.lower()}")

        # 2. Khớp ưu tiên
        if criteria.priority and criteria.priority in item_tags:
            label = priority_labels.get(criteria.priority, criteria.priority)
            reasons.append(f"đáp ứng ưu tiên {label.lower()}")

        # 3. Khớp ngân sách
        if criteria.budget and item.get("price"):
            price_tr = round(item["price"] / 1_000_000, 1)
            reasons.append(f"giá {price_tr:g} triệu hợp ngân sách")

        # 4. Còn hàng (hoặc ưu tiên phụ nếu có)
        if not reasons:
            reasons.append("gợi ý gần nhất với tiêu chí của bạn")

        item["reason"] = " • ".join(reasons).capitalize()


@router.post("/chat")
async def chat_endpoint(payload: ChatIn):
    started, rules = time.perf_counter(), load_rules()
    history = _get_history(payload.session_id)
    if not history:
        cached = _get_cache(payload.message)
        if cached is not None:
            cached["cached"] = True
            cached["elapsed_ms"] = int((time.perf_counter() - started) * 1000)
            log.info("chat cache_hit=1 items=%d ms=%d", len(cached["items"]), cached["elapsed_ms"])
            _save_turn(payload.session_id, payload.message, cached.get("message", ""))
            return cached
    answer = await ai.extract(payload.message, rules, history=history)
    # AI (nếu có) và bảng từ đồng nghĩa cùng góp nhãn; bảng từ đồng nghĩa luôn chạy để không phụ thuộc AI.
    tags = list(dict.fromkeys(answer.tags + find_tags(payload.message, rules.synonyms)))
    budget = answer.budget or parse_budget(payload.message, rules.budgets)
    needs = [t for t in tags if t in rules.need_ids]
    priorities = [t for t in tags if t in rules.priority_ids]
    criteria = Criteria(needs[0] if needs else None, budget, priorities[0] if priorities else None, needs[1:] + priorities[1:])
    mode = "ai" if answer.ok else "rule"
    if criteria.is_empty():
        result = {"items": [], "message": NOT_UNDERSTOOD}
    else:
        result = await asyncio.to_thread(_run, criteria)
        _attach_reasons(result["items"], criteria, rules)
    if answer.ok and answer.reply:
        result["message"] = answer.reply
    body = _body(mode, criteria, result, started, answer.reason)
    log.info("chat mode=%s reason=%s items=%d ms=%d", mode, answer.reason or "-", len(body["items"]), body["elapsed_ms"])
    if not history and mode == "ai":
        _set_cache(payload.message, body)
    _save_turn(payload.session_id, payload.message, body.get("message", ""))
    return body