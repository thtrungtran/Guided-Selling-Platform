"""Lớp bảo vệ bọc ngoài API (ASGI thuần). Không sửa luật nghiệp vụ của A, chỉ chặn hành vi bất thường.

Thứ tự xử lý mỗi request:
  1. Gắn mã request, lấy IP.      2. Giới hạn tần suất (đăng nhập, đăng ký, đặt đơn, tra cứu, tư vấn).
  3. Giới hạn kích thước và kiểu nội dung (chỉ JSON).   4. Chặn găm hàng: tối đa N đơn đang chờ mỗi khách.
  5. Gọi API thật.   6. Gắn header bảo mật, ghi log truy cập, ghi nhật ký quản trị.
  Lỗi 500 không lộ chi tiết: trả JSON gọn kèm mã request để tra log.
"""
import asyncio
import os
import time
import uuid

import jwt
from starlette.datastructures import MutableHeaders
from starlette.responses import JSONResponse

from .logs import access_log, audit_log, error_log, write
from .ratelimit import SlidingWindowLimiter
from .settings import RATE_RULES, settings

LIMITER = SlidingWindowLimiter()
BODY_METHODS = {"POST", "PUT", "PATCH"}
CSP = ("default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; "
       "script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
NO_STORE_PREFIXES = ("/api/auth", "/api/orders", "/api/admin")
DOC_PATHS = ("/docs", "/redoc", "/openapi.json")


class GuardMiddleware:
    def __init__(self, app):
        self.app = app

    # ---------- tiện ích ----------
    @staticmethod
    def _header(scope, name):
        name = name.encode()
        return next((v.decode("latin-1") for k, v in scope["headers"] if k == name), "")

    def _ip(self, scope):
        if settings.trust_proxy:
            forwarded = self._header(scope, "x-forwarded-for").split(",")[0].strip()
            if forwarded:
                return forwarded
        client = scope.get("client")
        return client[0] if client else "unknown"

    def _uid(self, scope):
        """ID người dùng trong token nếu token hợp lệ; token sai thì để A tự trả 401."""
        auth, secret = self._header(scope, "authorization"), os.getenv("SHOP_JWT_SECRET", "")
        if not auth.lower().startswith("bearer ") or not secret:
            return None
        try:
            payload = jwt.decode(auth[7:].strip(), secret, algorithms=["HS256"], options={"require": ["sub", "exp"]})
            return int(payload["sub"])
        except Exception:
            return None

    @staticmethod
    def _pending_orders(uid):
        from advisor.store import connect_ro
        try:
            conn = connect_ro()
            try:
                return conn.execute("SELECT COUNT(*) FROM orders WHERE user_id = ? AND status = 'pending'", (uid,)).fetchone()[0]
            finally:
                conn.close()
        except Exception:
            return 0  # lỗi đọc DB thì không chặn khách; A vẫn kiểm tra tồn kho

    # ---------- xử lý chính ----------
    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        method, path = scope["method"], scope["path"]
        rid, ip, started = uuid.uuid4().hex[:12], self._ip(scope), time.perf_counter()
        state = {"status": 0, "started": False}
        uid = None

        async def send_wrapper(message):
            if message["type"] == "http.response.start":
                state["status"], state["started"] = message["status"], True
                headers = MutableHeaders(scope=message)
                headers["X-Request-ID"] = rid
                headers["X-Content-Type-Options"] = "nosniff"
                headers["X-Frame-Options"] = "DENY"
                headers["Referrer-Policy"] = "no-referrer"
                headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
                if path.startswith(NO_STORE_PREFIXES):
                    headers["Cache-Control"] = "no-store"
                if not path.startswith("/api") and not path.startswith(DOC_PATHS):
                    headers["Content-Security-Policy"] = CSP  # chỉ áp cho trang web/ (Swagger cần CDN nên bỏ qua)
            await send(message)

        async def reject(status, detail, headers=None):
            await JSONResponse({"detail": detail, "request_id": rid}, status_code=status, headers=headers)(scope, receive, send_wrapper)

        try:
            # 2. tần suất
            if settings.rate_enabled:
                for name, methods, pattern, _, _ in RATE_RULES:
                    if method in methods and pattern.match(path):
                        limit, window = settings.limits[name]
                        allowed, wait = LIMITER.hit(f"{name}:{ip}", limit, window)
                        if not allowed:
                            return await reject(429, f"Bạn thao tác quá nhanh. Vui lòng thử lại sau {wait} giây.", {"Retry-After": str(wait)})
            # 3. kích thước + kiểu nội dung
            if method in BODY_METHODS and path.rstrip("/") != "/api/advisor/upload-image":
                declared = self._header(scope, "content-length")
                if declared.isdigit() and int(declared) > settings.max_body:
                    return await reject(413, "Dữ liệu gửi lên quá lớn.")
                body, more = b"", True
                while more:
                    message = await receive()
                    if message["type"] == "http.disconnect":
                        return
                    body += message.get("body", b"")
                    if len(body) > settings.max_body:
                        return await reject(413, "Dữ liệu gửi lên quá lớn.")
                    more = message.get("more_body", False)
                if body and not self._header(scope, "content-type").lower().startswith("application/json"):
                    return await reject(415, "Chỉ chấp nhận dữ liệu dạng JSON.")
                replayed = False

                async def receive_replay():
                    nonlocal replayed
                    if not replayed:
                        replayed = True
                        return {"type": "http.request", "body": body, "more_body": False}
                    return await receive()
                receive = receive_replay
            # 4. găm hàng COD
            if method == "POST" and path.rstrip("/") == "/api/orders":
                uid = self._uid(scope)
                if uid is not None:
                    pending = await asyncio.to_thread(self._pending_orders, uid)
                    if pending >= settings.pending_cap:
                        return await reject(429, f"Bạn đang có {pending} đơn chờ xác nhận. Vui lòng chờ cửa hàng xử lý trước khi đặt thêm.")
            # 5. API thật
            await self.app(scope, receive, send_wrapper)
        except Exception:
            error_log.exception("rid=%s %s %s", rid, method, path)
            if not state["started"]:
                await reject(500, "Hệ thống đang gặp sự cố. Vui lòng thử lại sau.")
        finally:
            if state["status"]:
                ms = int((time.perf_counter() - started) * 1000)
                uid = uid if uid is not None else self._uid(scope)
                write(access_log, rid=rid, ip=ip, method=method, path=path, status=state["status"], ms=ms, uid=uid)
                if path.startswith("/api/admin") and method != "GET":
                    write(audit_log, rid=rid, ip=ip, admin_id=uid, method=method, path=path, status=state["status"])
