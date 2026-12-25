"""Xử lý chữ tiếng Việt cho Phần C: bỏ dấu, chuẩn hóa nhãn, tìm nhãn trong câu, đọc ngân sách.

Mọi hàm ở đây là hàm thuần (không đọc CSDL, không gọi mạng) nên test rất nhanh.
"""
import re
import unicodedata


def fold(text):
    """'Mỏng nhẹ, đi làm!' -> 'mong nhe di lam' (bỏ dấu, hạ chữ thường, bỏ ký tự lạ)."""
    text = unicodedata.normalize("NFKD", str(text or ""))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.replace("đ", "d").replace("Đ", "d").casefold()
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def light(text):
    """Như fold nhưng giữ chữ số, dấu chấm, phẩy, gạch ngang để đọc số tiền."""
    text = unicodedata.normalize("NFKD", str(text or ""))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.replace("đ", "d").replace("Đ", "d").casefold()
    return re.sub(r"[^a-z0-9.,\- ]+", " ", text)


def norm_tag(tag, aliases=None):
    """'Hoc-Tap ' -> 'hoc-tap'; nhãn cũ đổi sang nhãn chuẩn qua bảng aliases."""
    value = "-".join(fold(tag).split())
    return (aliases or {}).get(value, value)


def has_phrase(folded_text, folded_phrase):
    return bool(folded_phrase) and f" {folded_phrase} " in f" {folded_text} "


def find_tags(text, synonyms):
    """Trả các nhãn có cụm từ đồng nghĩa xuất hiện trong câu (đã bỏ dấu, đúng ranh giới từ)."""
    folded = fold(text)
    return [tag for tag, phrases in synonyms.items() if any(has_phrase(folded, p) for p in phrases)]


def in_budget(price, budget):
    """Kiểm tra giá thuộc mốc ngân sách; 'min_open'/'max_open' nghĩa là không gồm đầu mút."""
    low, high = budget.get("min"), budget.get("max")
    if low is not None and (price <= low if budget.get("min_open") else price < low):
        return False
    if high is not None and (price >= high if budget.get("max_open") else price > high):
        return False
    return True


_RANGE = re.compile(r"(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b")
_MILLION = re.compile(r"(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b")
_FULL = re.compile(r"\b(\d{1,3}(?:[.,]\d{3}){2,}|\d{7,9})\b")


def _number(raw):
    return float(raw.replace(",", "."))


def parse_budget(text, budgets):
    """Đọc ngân sách trong câu tự do ('dưới 15 triệu', '15-25tr', '20.000.000') -> mã mốc hoặc None."""
    raw = light(text)
    amount, start = None, 0
    if match := _RANGE.search(raw):
        amount, start = (_number(match.group(1)) + _number(match.group(2))) / 2 * 1_000_000, match.start()
    elif match := _MILLION.search(raw):
        amount, start = _number(match.group(1)) * 1_000_000, match.start()
    elif match := _FULL.search(raw):
        amount, start = float(re.sub(r"[.,]", "", match.group(1))), match.start()
    if amount is None:
        return None
    before = raw[max(0, start - 14):start]
    if re.search(r"\b(duoi|toi da|khong qua|nho hon)\b", before):
        amount -= 1
    elif re.search(r"\b(tren|tu|hon|toi thieu)\b", before):
        amount += 1
    for budget in budgets:
        if in_budget(amount, budget):
            return budget["id"]
    return None
