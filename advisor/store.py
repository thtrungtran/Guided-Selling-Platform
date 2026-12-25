"""Đọc kho hàng của Phần A theo kiểu CHỈ ĐỌC. Phần C không bao giờ ghi vào CSDL."""
import json
import os
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class StoreUnavailable(RuntimeError):
    """Chưa mở được shop.db (chưa tạo, bị khóa hoặc hỏng)."""


def db_path():
    # Đọc biến môi trường mỗi lần gọi để khớp SHOP_DB của main.py và để test đổi được đường dẫn.
    return Path(os.getenv("SHOP_DB") or ROOT / "shop.db")


def connect_ro():
    path = db_path()
    if not path.exists():
        raise StoreUnavailable("Chưa có file dữ liệu cửa hàng.")
    try:
        conn = sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro", uri=True, timeout=5)
        conn.row_factory = sqlite3.Row
        return conn
    except sqlite3.Error as error:
        raise StoreUnavailable("Không mở được dữ liệu cửa hàng.") from error


def _tags(raw):
    try:
        value = json.loads(raw or "[]")
    except (TypeError, ValueError):
        return []
    return [t for t in value if isinstance(t, str)] if isinstance(value, list) else []


def load_candidates(category_name):
    """Sản phẩm đang bán (active=1), còn hàng (stock>0) thuộc danh mục tư vấn (mặc định Laptop)."""
    try:
        conn = connect_ro()
        try:
            rows = conn.execute(
                """SELECT p.id, p.category_id, p.name, p.description, p.specs, p.image_url,
                          p.price, p.stock, p.tags
                   FROM products p JOIN categories c ON c.id = p.category_id
                   WHERE p.active = 1 AND p.stock > 0 AND c.name = ?
                   ORDER BY p.id""",
                (category_name,),
            ).fetchall()
        finally:
            conn.close()
    except sqlite3.Error as error:
        raise StoreUnavailable("Không đọc được kho hàng.") from error
    return [{**dict(row), "tags": _tags(row["tags"])} for row in rows]
