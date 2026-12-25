"""Lớp bảo vệ và vận hành của Phần C, gắn vào app của A từ bên ngoài (xem app_c.py)."""
from fastapi import FastAPI
from starlette.middleware import Middleware
from starlette.routing import Mount

from .extras import build_router
from .logs import setup_logging
from .middleware import GuardMiddleware


def install_guard(app: FastAPI, *, database, admin_only):
    if getattr(app.state, "guard_installed", False):
        return
    if app.middleware_stack is not None:
        raise RuntimeError("install_guard phải chạy trước khi app nhận request đầu tiên.")
    setup_logging()
    # Thêm vào CUỐI danh sách = nằm TRONG CORS của A, nên mọi phản hồi 413/429/500 của lớp bảo vệ vẫn có header CORS
    # (nếu đặt ngoài CORS, trình duyệt sẽ báo lỗi CORS thay vì hiện thông báo tiếng Việt).
    app.user_middleware.append(Middleware(GuardMiddleware))
    app.include_router(build_router(database, admin_only))
    # app.mount("/") của A bắt mọi đường dẫn, nên phải chuyển xuống cuối để các route mới được xét trước.
    routes = app.router.routes
    routes[:] = [r for r in routes if not isinstance(r, Mount)] + [r for r in routes if isinstance(r, Mount)]
    app.state.guard_installed = True


__all__ = ["install_guard", "GuardMiddleware"]
