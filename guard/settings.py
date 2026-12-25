"""Cấu hình lớp bảo vệ. Mọi giá trị đọc từ biến môi trường; mặc định đủ thoáng để không cản demo.

Đổi giới hạn:  SHOP_RATE_LOGIN="10/60"  (tối đa 10 lần mỗi 60 giây cho mỗi IP)
Tắt hẳn rate limit khi cần debug: SHOP_RATE_LIMIT=0
"""
import os
import re

# tên luật -> (các method, mẫu đường dẫn, giới hạn mặc định, cửa sổ giây)
RATE_RULES = [
    ("login", {"POST"}, re.compile(r"^/api/auth/login/?$"), 10, 60),
    ("register", {"POST"}, re.compile(r"^/api/auth/register/?$"), 5, 600),
    ("order_create", {"POST"}, re.compile(r"^/api/orders/?$"), 10, 60),
    ("order_track", {"GET"}, re.compile(r"^/api/orders/[^/]+/?$"), 30, 60),
    ("advisor", {"GET", "POST"}, re.compile(r"^/api/advisor(/|$)"), 60, 60),
    ("api_all", {"GET", "POST", "PUT", "PATCH", "DELETE"}, re.compile(r"^/api/"), 600, 60),
]


def _int(name, default):
    try:
        return int(os.getenv(name, default))
    except ValueError:
        return default


def _limit(name, default_limit, default_window):
    raw = os.getenv(f"SHOP_RATE_{name.upper()}", "")
    try:
        limit, window = raw.split("/")
        return int(limit), int(window)
    except ValueError:
        return default_limit, default_window


class Settings:
    def __init__(self):
        self.reload()

    def reload(self):
        self.rate_enabled = os.getenv("SHOP_RATE_LIMIT", "1") != "0"
        self.max_body = _int("SHOP_MAX_BODY_BYTES", 65536)
        self.pending_cap = _int("SHOP_MAX_PENDING_ORDERS", 5)
        self.trust_proxy = os.getenv("SHOP_TRUST_PROXY") == "1"
        self.limits = {name: _limit(name, limit, window) for name, _, _, limit, window in RATE_RULES}

    def set_limit(self, name, limit, window):
        self.limits[name] = (limit, window)


settings = Settings()
