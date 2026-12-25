"""Giới hạn tần suất kiểu cửa sổ trượt, lưu trong bộ nhớ (đủ cho một tiến trình, đúng với bản demo)."""
import math
import threading
import time
from collections import defaultdict, deque


class SlidingWindowLimiter:
    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._hits = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, key, limit, window):
        """Ghi một lượt gọi. Trả (được_phép, số_giây_phải_chờ)."""
        now = self._clock()
        with self._lock:
            hits = self._hits[key]
            while hits and hits[0] <= now - window:
                hits.popleft()
            if len(hits) >= limit:
                return False, max(1, math.ceil(hits[0] + window - now))
            hits.append(now)
            if len(self._hits) > 10000:  # dọn khóa đã hết hạn để bộ nhớ không phình mãi
                for stale in [k for k, v in self._hits.items() if not v or v[-1] <= now - window]:
                    self._hits.pop(stale, None)
            return True, 0

    def reset(self):
        with self._lock:
            self._hits.clear()
