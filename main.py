import json
import os
import re
import secrets
import sqlite3
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated, Literal

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

ROOT = Path(__file__).resolve().parent
DB = Path(os.getenv("SHOP_DB", str(ROOT / "shop.db")))
HASHER = PasswordHasher()
AUTH = HTTPBearer(auto_error=False)
Status = Literal["pending", "shipping", "completed", "cancelled"]
TRANSITIONS = {
    "pending": {"shipping", "cancelled"},
    "shipping": {"completed", "cancelled"},
    "completed": set(),
    "cancelled": set(),
}
Tag = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=32)]


class Input(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(max_length=254)
    password: str = Field(min_length=8, max_length=128)


class ProductInput(Input):
    category_id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=2000)
    specs: str = Field(default="", max_length=1000)
    image_url: str = Field(default="", max_length=500)
    price: int = Field(gt=0, le=1_000_000_000)
    stock: int = Field(ge=0, le=1_000_000)
    tags: list[Tag] = Field(default_factory=list, max_length=20)


class OrderItem(Input):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=99)


class Checkout(Input):
    recipient: str = Field(min_length=2, max_length=100)
    phone: str = Field(pattern=r"^\+?[0-9]{9,15}$")
    address: str = Field(min_length=5, max_length=250)
    items: list[OrderItem] = Field(min_length=1, max_length=50)


class StatusInput(Input):
    status: Status


@contextmanager
def database(write=False):
    conn = sqlite3.connect(DB, timeout=5)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        if write:
            conn.execute("BEGIN IMMEDIATE")
        with conn:
            yield conn
    finally:
        conn.close()


def initialize():
    with database() as conn:
        conn.executescript((ROOT / "schema.sql").read_text(encoding="utf-8"))
    with database(write=True) as conn:
        if conn.execute("SELECT COUNT(*) FROM categories").fetchone()[0]:
            return
        conn.executemany(
            "INSERT INTO categories (id, name) VALUES (?, ?)",
            [(1, "Laptop"), (2, "Phụ kiện")],
        )
        conn.executemany(
            """INSERT INTO products (category_id, name, description, specs, price, stock, tags)
            VALUES (?, ?, ?, ?, ?, ?, ?)""",
            [
                (1, "Laptop học tập 14", "Gọn nhẹ cho học tập hằng ngày.", "RAM 8 GB, SSD 256 GB", 11990000, 8, '["hoc-tap","gon-nhe"]'),
                (1, "Laptop hiệu năng 15", "Dùng cho thiết kế và lập trình.", "RAM 16 GB, SSD 512 GB", 20990000, 5, '["lap-trinh","thiet-ke"]'),
                (2, "Chuột không dây", "Kết nối qua đầu thu USB.", "USB 2.4 GHz", 250000, 15, '["phu-kien"]'),
            ],
        )


def email_address(value):
    email = value.strip().lower()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise HTTPException(422, "Email không hợp lệ.")
    return email


def create_user(credentials, role="customer"):
    email = email_address(credentials.email)
    password_hash = HASHER.hash(credentials.password)
    with database(write=True) as conn:
        try:
            cursor = conn.execute(
                "INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)",
                (email, password_hash, role),
            )
        except sqlite3.IntegrityError as error:
            raise HTTPException(409, "Email đã được sử dụng.") from error
        return {"id": cursor.lastrowid, "email": email, "role": role}


@asynccontextmanager
async def lifespan(app):
    secret = os.environ.get("SHOP_JWT_SECRET", "")
    if len(secret) < 32:
        raise RuntimeError("SHOP_JWT_SECRET cần có ít nhất 32 ký tự.")
    app.state.secret = secret
    initialize()
    yield


app = FastAPI(title="Guided Selling Platform • Phần A", lifespan=lifespan)
frontend_origins = os.getenv("SHOP_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in frontend_origins.split(",") if origin.strip()],
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


def current_user(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(AUTH)],
):
    error = HTTPException(401, "Cần đăng nhập.", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None:
        raise error
    try:
        token = jwt.decode(credentials.credentials, request.app.state.secret,
                           algorithms=["HS256"], options={"require": ["sub", "exp"]})
        user_id = int(token["sub"])
    except (jwt.InvalidTokenError, ValueError) as exc:
        raise error from exc
    with database() as conn:
        user = conn.execute("SELECT id, email, role FROM users WHERE id = ?", (user_id,)).fetchone()
    if user is None:
        raise error
    return dict(user)


User = Annotated[dict, Depends(current_user)]


def admin_required(user: User):
    if user["role"] != "admin":
        raise HTTPException(403, "Chỉ quản trị viên được thực hiện thao tác này.")


admin_only = [Depends(admin_required)]


@app.post("/api/auth/register", status_code=201)
def register(payload: Credentials):
    return create_user(payload)


@app.post("/api/auth/login")
def login(payload: Credentials, request: Request):
    with database() as conn:
        user = conn.execute("SELECT * FROM users WHERE email = ?", (email_address(payload.email),)).fetchone()
    if user is None:
        raise HTTPException(401, "Sai email hoặc mật khẩu.")
    try:
        HASHER.verify(user["password_hash"], payload.password)
    except VerifyMismatchError as exc:
        raise HTTPException(401, "Sai email hoặc mật khẩu.") from exc
    access_token = jwt.encode(
        {"sub": str(user["id"]), "exp": datetime.now(timezone.utc) + timedelta(hours=2)},
        request.app.state.secret,
        algorithm="HS256",
    )
    return {"access_token": access_token, "token_type": "bearer", "role": user["role"]}


def product_json(row):
    value = dict(row)
    value["tags"] = json.loads(value["tags"])
    value["active"] = bool(value["active"])
    return value


@app.get("/api/categories")
def categories():
    with database() as conn:
        return [dict(row) for row in conn.execute("SELECT * FROM categories ORDER BY id")]


@app.get("/api/products")
def products(q: str = Query(default="", max_length=120), category_id: int | None = Query(default=None, gt=0)):
    with database() as conn:
        rows = conn.execute(
            """SELECT * FROM products WHERE active = 1
               AND (? IS NULL OR category_id = ?) ORDER BY id""",
            (category_id, category_id),
        ).fetchall()
    keyword = q.strip().casefold()
    return [product_json(row) for row in rows if keyword in row["name"].casefold()]


@app.get("/api/products/{product_id}")
def product_detail(product_id: int):
    with database() as conn:
        row = conn.execute("SELECT * FROM products WHERE id = ? AND active = 1", (product_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "Không tìm thấy sản phẩm.")
    return product_json(row)


@app.post("/api/orders", status_code=201)
def place_order(payload: Checkout, user: User):
    quantities = {}
    for item in payload.items:
        quantities[item.product_id] = quantities.get(item.product_id, 0) + item.quantity
    if max(quantities.values()) > 99:
        raise HTTPException(422, "Mỗi sản phẩm có tối đa 99 món trong một đơn.")
    code = secrets.token_hex(12).upper()
    with database(write=True) as conn:
        details = []
        for product_id, quantity in quantities.items():
            row = conn.execute("SELECT * FROM products WHERE id = ? AND active = 1", (product_id,)).fetchone()
            if row is None or row["stock"] < quantity:
                raise HTTPException(409, f"Sản phẩm #{product_id} không còn đủ hàng.")
            details.append((product_id, row["name"], row["price"], quantity))
        total = sum(price * quantity for _, _, price, quantity in details)
        cursor = conn.execute(
            """INSERT INTO orders (order_code, user_id, recipient, phone, address, total)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (code, user["id"], payload.recipient, payload.phone, payload.address, total),
        )
        conn.executemany(
            """INSERT INTO order_details (order_id, product_id, product_name, unit_price, quantity)
               VALUES (?, ?, ?, ?, ?)""",
            [(cursor.lastrowid, *detail) for detail in details],
        )
        conn.executemany(
            "UPDATE products SET stock = stock - ? WHERE id = ?",
            [(quantity, product_id) for product_id, _, _, quantity in details],
        )
    return {"order_code": code, "total": total, "status": "pending"}


@app.get("/api/orders/{order_code}")
def track_order(order_code: str):
    with database() as conn:
        row = conn.execute(
            "SELECT order_code, status, created_at FROM orders WHERE order_code = ?",
            (order_code.strip().upper(),),
        ).fetchone()
    if row is None:
        raise HTTPException(404, "Không tìm thấy mã đơn.")
    return dict(row)


def save_product(payload, product_id=None):
    fields = payload.model_dump()
    fields["tags"] = json.dumps(list(dict.fromkeys(fields["tags"])), ensure_ascii=False)
    with database(write=True) as conn:
        if conn.execute("SELECT id FROM categories WHERE id = ?", (payload.category_id,)).fetchone() is None:
            raise HTTPException(422, "Nhóm sản phẩm không hợp lệ.")
        if product_id is None:
            product_id = conn.execute(
                """INSERT INTO products (category_id, name, description, specs, image_url, price, stock, tags)
                   VALUES (:category_id, :name, :description, :specs, :image_url, :price, :stock, :tags)""",
                fields,
            ).lastrowid
        else:
            cursor = conn.execute(
                """UPDATE products SET category_id=:category_id, name=:name, description=:description,
                   specs=:specs, image_url=:image_url, price=:price, stock=:stock, tags=:tags WHERE id=:id""",
                {**fields, "id": product_id},
            )
            if cursor.rowcount == 0:
                raise HTTPException(404, "Không tìm thấy sản phẩm.")
        return product_json(conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone())


@app.get("/api/admin/products", dependencies=admin_only)
def admin_products():
    with database() as conn:
        return [product_json(row) for row in conn.execute("SELECT * FROM products ORDER BY id")]


@app.post("/api/admin/products", status_code=201, dependencies=admin_only)
def add_product(payload: ProductInput):
    return save_product(payload)


@app.put("/api/admin/products/{product_id}", dependencies=admin_only)
def edit_product(product_id: int, payload: ProductInput):
    return save_product(payload, product_id)


@app.delete("/api/admin/products/{product_id}", status_code=204, dependencies=admin_only)
def hide_product(product_id: int):
    with database(write=True) as conn:
        if not conn.execute("UPDATE products SET active = 0 WHERE id = ?", (product_id,)).rowcount:
            raise HTTPException(404, "Không tìm thấy sản phẩm.")


@app.get("/api/admin/orders", dependencies=admin_only)
def admin_orders():
    with database() as conn:
        return [dict(row) for row in conn.execute("SELECT * FROM orders ORDER BY id DESC")]

# Statics: Top sales, Revenue 
@app.get("/api/admin/orders/stats", dependencies=admin_only)
def admin_order_stats():
    with database() as conn:
        summary = conn.execute(
            """
            SELECT
                COUNT(*) AS total_orders,
                COALESCE(SUM(CASE
                    WHEN status = 'completed' THEN total
                    ELSE 0
                END), 0) AS revenue
            FROM orders
            """
        ).fetchone()

        top_products = conn.execute(
            """
            SELECT
                p.id AS product_id,
                p.name AS product_name,
                SUM(d.quantity) AS units_sold
            FROM order_details AS d
            JOIN orders AS o ON o.id = d.order_id
            JOIN products AS p ON p.id = d.product_id
            WHERE o.status = 'completed'
            GROUP BY p.id, p.name
            ORDER BY units_sold DESC, p.id ASC
            LIMIT 5
            """
        ).fetchall()

    return {
        "total_orders": summary["total_orders"],
        "revenue": summary["revenue"],
        "top_products": [dict(product) for product in top_products],
    }

@app.patch("/api/admin/orders/{order_code}/status", dependencies=admin_only)
def update_status(order_code: str, payload: StatusInput):
    with database(write=True) as conn:
        row = conn.execute("SELECT * FROM orders WHERE order_code = ?", (order_code.upper(),)).fetchone()
        if row is None:
            raise HTTPException(404, "Không tìm thấy mã đơn.")
        if row["status"] != payload.status:
            if payload.status not in TRANSITIONS[row["status"]]:
                raise HTTPException(409, "Không thể chuyển sang trạng thái này.")
            conn.execute("UPDATE orders SET status = ? WHERE id = ?", (payload.status, row["id"]))
            if payload.status == "cancelled":
                conn.execute(
                    """UPDATE products SET stock = stock + (SELECT quantity FROM order_details
                       WHERE order_id = :order_id AND product_id = products.id)
                       WHERE id IN (SELECT product_id FROM order_details WHERE order_id = :order_id)""",
                    {"order_id": row["id"]},
                )
    return {"order_code": row["order_code"], "status": payload.status}


app.mount("/", StaticFiles(directory=ROOT / "web", html=True), name="demo")
