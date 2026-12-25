"""Điểm khởi chạy có Phần C:  uvicorn app_c:app --reload"""
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()  # tự động đọc biến môi trường từ file .env

from fastapi.staticfiles import StaticFiles

from advisor import router as advisor_router
from guard import install_guard
from main import admin_only, app, database

UPLOAD_DIR = Path("static/uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

app.include_router(advisor_router)
install_guard(app, database=database, admin_only=admin_only)
