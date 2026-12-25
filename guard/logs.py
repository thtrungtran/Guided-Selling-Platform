"""Ghi log truy cập và nhật ký thao tác quản trị dạng JSON từng dòng vào thư mục logs/."""
import json
import logging
import os
from logging.handlers import RotatingFileHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
access_log = logging.getLogger("guard.access")
audit_log = logging.getLogger("guard.audit")
error_log = logging.getLogger("guard.error")


def log_dir():
    return Path(os.getenv("SHOP_LOG_DIR") or ROOT / "logs")


def setup_logging():
    if os.getenv("SHOP_LOG_DISABLE") == "1":
        return
    directory = log_dir()
    directory.mkdir(parents=True, exist_ok=True)
    (directory / ".gitignore").write_text("*\n", encoding="utf-8")  # log không bao giờ bị commit
    for logger, name in ((access_log, "access.jsonl"), (audit_log, "audit.jsonl"), (error_log, "error.log")):
        logger.setLevel(logging.INFO)
        logger.propagate = False
        target = str((directory / name).resolve())
        if not any(getattr(h, "baseFilename", None) == target for h in logger.handlers):
            handler = RotatingFileHandler(target, maxBytes=2_000_000, backupCount=3, encoding="utf-8")
            if name != "error.log":
                handler.setFormatter(logging.Formatter("%(message)s"))
            else:
                handler.setFormatter(logging.Formatter("%(asctime)s %(message)s"))
            logger.addHandler(handler)


def write(logger, **fields):
    logger.info(json.dumps(fields, ensure_ascii=False))
