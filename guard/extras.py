"""Các route bổ sung cho những chỗ A còn thiếu, dùng đúng hàm xác thực của A (không viết lại)."""
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field

UPLOAD_DIR = Path("static/uploads")
ALLOWED_IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


class ParseProductIn(BaseModel):
    text: str = Field(..., min_length=3, max_length=1000)


def build_router(database, admin_only):
    router = APIRouter()

    @router.get("/api/health", tags=["guard"])
    def health():
        """Kiểm tra nhanh: DB đọc được, số sản phẩm đang bán, module tư vấn đã nạp luật."""
        from advisor import ai
        from advisor.rules import load_rules
        try:
            with database() as conn:
                products = conn.execute("SELECT COUNT(*) FROM products WHERE active = 1").fetchone()[0]
            database_ok = True
        except Exception:
            products, database_ok = 0, False
        return {"status": "ok" if database_ok else "degraded", "database": database_ok, "active_products": products,
                "advisor_rules": len(load_rules().needs) > 0, "ai_enabled": ai.enabled(),
                "time": datetime.now(timezone.utc).isoformat()}

    @router.post("/api/admin/products/{product_id}/restore", tags=["guard"], dependencies=admin_only)
    def restore_product(product_id: int):
        """A chỉ có 'ẩn' (DELETE) mà không có 'hiện lại'. Route này đặt active = 1 cho sản phẩm đã ẩn."""
        with database(write=True) as conn:
            row = conn.execute("SELECT id, name, active FROM products WHERE id = ?", (product_id,)).fetchone()
            if not row:
                raise HTTPException(404, "Không tìm thấy sản phẩm.")
            conn.execute("UPDATE products SET active = 1 WHERE id = ?", (product_id,))
        return {"id": row["id"], "name": row["name"], "active": True, "was_active": bool(row["active"])}

    @router.post("/api/advisor/parse-product", tags=["admin-tools"], dependencies=admin_only)
    async def parse_product_endpoint(payload: ParseProductIn):
        """Dùng Gemini tách mô tả thô thành các trường form sản phẩm (chỉ Admin)."""
        from advisor import ai
        from advisor.rules import load_rules
        rules = load_rules()
        result = await ai.parse_product(payload.text, rules)
        if not result["ok"]:
            raise HTTPException(502, f"Không thể phân tích sản phẩm (lý do: {result['reason']}).")
        return result["data"]

    @router.post("/api/advisor/upload-image", tags=["admin-tools"], dependencies=admin_only)
    async def upload_image_endpoint(request: Request, file: UploadFile = File(...)):
        """Upload ảnh từ máy tính, lưu vào static/uploads/ (chỉ Admin)."""
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_IMAGE_EXT:
            raise HTTPException(400, f"Chỉ hỗ trợ ảnh: {', '.join(sorted(ALLOWED_IMAGE_EXT))}")
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        filename = f"{uuid.uuid4().hex}{ext}"
        dest = UPLOAD_DIR / filename
        content = await file.read()
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(400, "Ảnh quá lớn (tối đa 5MB).")
        dest.write_bytes(content)
        base_url = str(request.base_url).rstrip("/")
        return {"url": f"{base_url}/uploads/{filename}"}

    return router
