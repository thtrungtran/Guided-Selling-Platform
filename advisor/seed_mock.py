"""Nạp dữ liệu mẫu vào shop.db mà không sửa code của Phần A.

Chạy:  python -m advisor.seed_mock            (dùng SHOP_DB hoặc shop.db ở gốc repo)
       python -m advisor.seed_mock --db đường/dẫn/shop.db

Chạy nhiều lần không bị trùng: sản phẩm được nhận diện theo tên và cập nhật nếu đã có.
"""
import argparse
import json
import sqlite3
from pathlib import Path

from .store import ROOT, db_path

MOCK = Path(__file__).with_name("products_mock.json")


def load(db_file=None, mock_file=MOCK):
    db_file = Path(db_file or db_path())
    db_file.parent.mkdir(parents=True, exist_ok=True)
    products = json.loads(Path(mock_file).read_text(encoding="utf-8"))["products"]
    conn = sqlite3.connect(db_file)
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        if not conn.execute("SELECT 1 FROM sqlite_master WHERE name = 'products'").fetchone():
            conn.executescript((ROOT / "schema.sql").read_text(encoding="utf-8"))
        categories = {}
        for name in dict.fromkeys(["Laptop"] + [p["category"] for p in products]):
            row = conn.execute("SELECT id FROM categories WHERE name = ?", (name,)).fetchone()
            categories[name] = row[0] if row else conn.execute("INSERT INTO categories (name) VALUES (?)", (name,)).lastrowid
        inserted = updated = 0
        for p in products:
            values = (categories[p["category"]], p["description"], p["specs"], p["image_url"], p["price"], p["stock"],
                      json.dumps(p["tags"], ensure_ascii=False), p["active"])
            found = conn.execute("SELECT id FROM products WHERE name = ?", (p["name"],)).fetchone()
            if found:
                conn.execute("UPDATE products SET category_id=?, description=?, specs=?, image_url=?, price=?, stock=?, tags=?, active=? WHERE id=?", values + (found[0],))
                updated += 1
            else:
                conn.execute("INSERT INTO products (category_id, description, specs, image_url, price, stock, tags, active, name) VALUES (?,?,?,?,?,?,?,?,?)", values + (p["name"],))
                inserted += 1
        conn.commit()
    finally:
        conn.close()
    return {"inserted": inserted, "updated": updated, "db": str(db_file)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--db", help="đường dẫn shop.db (mặc định theo SHOP_DB)")
    result = load(parser.parse_args().db)
    print(f"Đã thêm {result['inserted']}, cập nhật {result['updated']} sản phẩm vào {result['db']}")
