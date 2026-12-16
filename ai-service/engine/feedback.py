import hashlib
import json
import os
import tempfile
import threading
import time
from typing import Any, Dict, List, Optional


DEFAULT_FEEDBACK_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "data", "feedback_store.json")
)


class FeedbackTracker:
    """
    Ghi nhận phản hồi ẩn danh (không PII) khi người dùng xóa hoặc đổi điểm trên lịch trình.
    - Lưu bền vững dạng JSON nguyên tử (atomic write) qua các lần khởi động lại.
    - Suy giảm trọng số theo thời gian (half-life = 14 ngày).
    - Cô lập theo phiên: 1 người dùng đơn lẻ đổi điểm không làm tụt hạng toàn cục cho người khác;
      chỉ tác động toàn cục khi >= 2 phiên độc lập cùng từ chối.
    """

    HALF_LIFE_DAYS = 14.0
    MAX_PENALTY = 20.0

    def __init__(self, store_path: Optional[str] = DEFAULT_FEEDBACK_PATH):
        self._lock = threading.Lock()
        self._store_path = store_path
        self._records: Dict[str, Dict[str, Any]] = {}
        self._load_from_disk()

    @staticmethod
    def _hash_session(session_id: Optional[str]) -> str:
        raw = str(session_id or "anonymous").strip()
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:12]

    def _load_from_disk(self) -> None:
        if not self._store_path or not os.path.exists(self._store_path):
            return
        try:
            with open(self._store_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, dict):
                self._records = data
        except Exception:
            self._records = {}

    def _save_to_disk(self) -> None:
        if not self._store_path:
            return
        try:
            parent = os.path.dirname(self._store_path)
            if parent:
                os.makedirs(parent, exist_ok=True)
            fd, tmp_path = tempfile.mkstemp(prefix="fb_", suffix=".json", dir=parent or ".")
            try:
                with os.fdopen(fd, "w", encoding="utf-8") as f:
                    json.dump(self._records, f, ensure_ascii=False, indent=2)
                os.replace(tmp_path, self._store_path)
            finally:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)
        except Exception:
            pass

    def record_rejection(
        self,
        dest_id: str,
        province: str = "",
        reason: str = "USER_REJECTED",
        session_id: Optional[str] = None,
        timestamp: Optional[float] = None,
    ) -> None:
        clean_id = str(dest_id or "").strip()
        if not clean_id or reason == "MISSING_PHOTO":
            return
        now_ts = float(timestamp if timestamp is not None else time.time())
        sess_hash = self._hash_session(session_id)
        with self._lock:
            entry = self._records.get(clean_id) or {
                "destination_id": clean_id,
                "province": province,
                "events": [],
            }
            events = list(entry.get("events") or [])
            events.append({"ts": now_ts, "session_hash": sess_hash, "reason": str(reason or "USER_REJECTED")})
            entry["events"] = events[-50:]
            self._records[clean_id] = entry
            self._save_to_disk()

    def get_penalty(
        self,
        dest_id: str,
        session_id: Optional[str] = None,
        now_ts: Optional[float] = None,
    ) -> float:
        clean_id = str(dest_id or "").strip()
        if not clean_id:
            return 0.0
        now = float(now_ts if now_ts is not None else time.time())
        sess_hash = self._hash_session(session_id) if session_id else None

        with self._lock:
            entry = self._records.get(clean_id)
            if not entry:
                return 0.0
            events = list(entry.get("events") or [])

        if not events:
            return 0.0

        distinct_sessions = {e.get("session_hash") for e in events if e.get("session_hash")}
        session_matched = bool(sess_hash and sess_hash in distinct_sessions)

        # Single-user preference never unfairly penalizes other sessions
        if not session_matched and len(distinct_sessions) < 2:
            return 0.0

        effective_weight = 0.0
        for ev in events:
            if session_matched or len(distinct_sessions) >= 2:
                age_days = max(0.0, (now - float(ev.get("ts", now))) / 86400.0)
                decay = 0.5 ** (age_days / self.HALF_LIFE_DAYS)
                effective_weight += decay

        return -round(min(self.MAX_PENALTY, 4.0 * effective_weight), 2)

    def get_summary(self, limit: int = 20) -> List[Dict[str, Any]]:
        with self._lock:
            items = [
                {
                    "destination_id": k,
                    "province": v.get("province", ""),
                    "count": len(v.get("events") or []),
                    "distinct_sessions": len({e.get("session_hash") for e in (v.get("events") or [])}),
                }
                for k, v in self._records.items()
            ]
        items.sort(key=lambda x: x["count"], reverse=True)
        return items[:limit]

    def reset(self, remove_file: bool = False) -> None:
        with self._lock:
            self._records.clear()
            if remove_file and self._store_path and os.path.exists(self._store_path):
                try:
                    os.remove(self._store_path)
                except Exception:
                    pass
            elif self._store_path and os.path.exists(self._store_path):
                self._save_to_disk()


feedback_tracker = FeedbackTracker()
