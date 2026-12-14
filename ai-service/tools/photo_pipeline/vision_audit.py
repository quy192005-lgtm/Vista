"""
VISTA Destination Photo Vision Auditor & Repair Tool
Uses Gemini Vision to detect mismatched/junk destination images (documents,
e-commerce products, logos, unrelated foreign landmarks) and repairs them using
the tightened crawler or verified category-appropriate photos.
"""

import argparse
import base64
import io
import json
import os
import sqlite3
import sys
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from PIL import Image

PIPELINE_DIR = Path(__file__).resolve().parent
AI_SERVICE_DIR = PIPELINE_DIR.parent.parent
ROOT_DIR = AI_SERVICE_DIR.parent
DB_PATH = ROOT_DIR / "database" / "vista_destinations.db"
WEBP_DIR = ROOT_DIR / "web" / "public" / "destinations"
AUDIT_OUT = AI_SERVICE_DIR / "data" / "vision_audit_results.json"
PROGRESS_FILE = AI_SERVICE_DIR / "data" / "photo_crawl_progress.json"

sys.path.insert(0, str(PIPELINE_DIR))
from crawler import find_best_photo_for_destination, search_bing_images
from optimizer import download_and_optimize_image

# Curated clean Unsplash fallback images by broad category (verified travel/food/nature)
CATEGORY_FALLBACK_URLS = {
    "cafe": [
        "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
    ],
    "food": [
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=1200&q=80",
    ],
    "beach": [
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1200&q=80",
    ],
    "stay": [
        "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80",
    ],
    "nature": [
        "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
    ],
    "culture": [
        "https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&q=80",
    ],
}


def load_gemini_config() -> Tuple[List[str], str]:
    env = {}
    env_path = AI_SERVICE_DIR / ".env"
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip()
    raw_keys = env.get("GEMINI_API_KEYS") or env.get("GEMINI_API_KEY") or os.environ.get("GEMINI_API_KEY", "")
    keys = [k.strip() for k in raw_keys.split(",") if k.strip()]
    model = env.get("LLM_MODEL") or "gemini-2.5-flash"
    return keys, model


class KeyRing:
    def __init__(self, keys: List[str]):
        self.keys = keys
        self.idx = 0
        self.lock = threading.Lock()

    def next_key(self) -> str:
        with self.lock:
            k = self.keys[self.idx % len(self.keys)]
            self.idx += 1
            return k


def encode_webp_thumb(webp_bytes_or_path) -> Optional[str]:
    try:
        if isinstance(webp_bytes_or_path, (str, Path)):
            im = Image.open(webp_bytes_or_path).convert("RGB")
        else:
            im = Image.open(io.BytesIO(webp_bytes_or_path)).convert("RGB")
        im.thumbnail((360, 240))
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=75)
        return base64.b64encode(buf.getvalue()).decode("ascii")
    except Exception:
        return None


def call_gemini_vision(items: List[Dict], keyring: KeyRing, model: str) -> List[Dict]:
    """
    items: list of {id, name, province, category, b64}
    Returns list of {id, ok, reason}.
    """
    lines = [
        "You are auditing travel destination photos for Vietnam (VISTA platform).",
        "Each numbered image below corresponds to the matching [idx] item.",
        "Return ONLY a JSON array of objects: [{\"idx\": 0, \"ok\": true/false, \"reason\": \"short\"}].",
        "Set ok=false ONLY if the image is clearly broken or mismatched:",
        "- document, text page, screenshot, QR code, logo, blank/solid image",
        "- e-commerce product photo (clothes, shoes, toilet/sink, furniture on white bg, gadgets, product packaging)",
        "- clearly unrelated place/object (e.g. US/European highway for a Vietnam spot, unrelated animal/person portrait)",
        "Set ok=true if it is a plausible real photo of the destination, food/drink, cafe interior, hotel room, beach, or landscape matching the category.",
        ""
    ]
    parts = []
    valid_items = []
    for item in items:
        if not item.get("b64"):
            continue
        idx = len(valid_items)
        valid_items.append(item)
        lines.append(f"[{idx}] id={item['id']} | {item['name']} | {item['province']} | {item['category']}")

    if not valid_items:
        return []

    parts.append({"text": "\n".join(lines)})
    for item in valid_items:
        parts.append({"inlineData": {"mimeType": "image/jpeg", "data": item["b64"]}})

    payload = json.dumps({
        "contents": [{"parts": parts}],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }).encode("utf-8")

    models_to_try = [model]
    if model != "gemini-2.5-flash":
        models_to_try.append("gemini-2.5-flash")

    last_err = None
    for m in models_to_try:
        for attempt in range(3):
            key = keyring.next_key()
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={key}"
            req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                txt = data["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(txt)
                out = []
                by_idx = {int(r["idx"]): r for r in parsed if isinstance(r, dict) and "idx" in r}
                for idx, item in enumerate(valid_items):
                    r = by_idx.get(idx, {"ok": True, "reason": "unparsed"})
                    out.append({
                        "id": item["id"],
                        "ok": bool(r.get("ok", True)),
                        "reason": str(r.get("reason", ""))[:120],
                    })
                return out
            except Exception as e:
                last_err = e
                time.sleep(1.0 + attempt)
    raise RuntimeError(f"Gemini Vision failed: {last_err}")


def category_bucket(category: str) -> str:
    c = (category or "").lower()
    if any(k in c for k in ["cà phê", "cafe", "trà", "thư giãn"]):
        return "cafe"
    if any(k in c for k in ["ẩm thực", "ăn vặt", "nhà hàng", "chợ đêm"]):
        return "food"
    if any(k in c for k in ["biển", "đảo", "vịnh"]):
        return "beach"
    if any(k in c for k in ["khách sạn", "homestay", "resort", "nghỉ dưỡng"]):
        return "stay"
    if any(k in c for k in ["thiên nhiên", "núi", "rừng", "thác", "hang", "công viên"]):
        return "nature"
    return "culture"


def smoke_test(keyring: KeyRing, model: str):
    test_cases = [
        ("dest-18e41739", "Bảo tàng Cội Nguồn Phú Quốc", "Kiên Giang", "Bảo tàng & Di tích lịch sử"),
        ("osm-node-10928954005", "Scenic roadway", "Cao Bằng", "Thiên nhiên & Ngắm cảnh"),
        ("osm-node-2091401443", "Cava", "Quảng Nam", "Ẩm thực bản địa"),
        ("osm-node-1758586686", "Hồ Xuân Hương", "Lâm Đồng", "Thiên nhiên & Ngắm cảnh"),
    ]
    items = []
    for pid, name, prov, cat in test_cases:
        b64 = encode_webp_thumb(WEBP_DIR / f"{pid}.webp")
        items.append({"id": pid, "name": name, "province": prov, "category": cat, "b64": b64})
    res = call_gemini_vision(items, keyring, model)
    print(json.dumps(res, ensure_ascii=False, indent=2))


def run_audit(keyring: KeyRing, model: str, scope: str = "crawler", limit: int = 0):
    existing = {}
    if AUDIT_OUT.exists():
        existing = json.loads(AUDIT_OUT.read_text(encoding="utf-8"))

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    if scope == "crawler":
        cur.execute(
            "SELECT id, name, province, category, photo_source FROM destinations "
            "WHERE photo_source = 'WEB_TRAVEL_CRAWLER' ORDER BY id"
        )
    elif scope == "all":
        cur.execute("SELECT id, name, province, category, photo_source FROM destinations ORDER BY id")
    else:
        cur.execute(
            "SELECT id, name, province, category, photo_source FROM destinations "
            "WHERE photo_source != 'USER_VERIFIED' ORDER BY id"
        )
    rows = cur.fetchall()
    conn.close()

    todo = []
    for pid, name, prov, cat, psrc in rows:
        if pid in existing:
            continue
        p = WEBP_DIR / f"{pid}.webp"
        if not p.exists():
            continue
        todo.append((pid, name, prov, cat, psrc, p))

    if limit > 0:
        todo = todo[:limit]

    print(f"Audit scope={scope}, already_audited={len(existing)}, remaining={len(todo)}")
    if not todo:
        return existing

    batch_size = 10
    batches = [todo[i:i + batch_size] for i in range(0, len(todo), batch_size)]
    lock = threading.Lock()
    done_count = 0

    def process_batch(batch):
        items = []
        for pid, name, prov, cat, psrc, path in batch:
            b64 = encode_webp_thumb(path)
            if b64:
                items.append({"id": pid, "name": name, "province": prov, "category": cat, "b64": b64, "source": psrc})
        if not items:
            return []
        res = call_gemini_vision(items, keyring, model)
        meta = {it["id"]: it for it in items}
        for r in res:
            m = meta[r["id"]]
            r["name"] = m["name"]
            r["province"] = m["province"]
            r["category"] = m["category"]
            r["source"] = m["source"]
        return res

    with ThreadPoolExecutor(max_workers=min(4, max(1, len(keyring.keys)))) as ex:
        futs = {ex.submit(process_batch, b): b for b in batches}
        for fut in as_completed(futs):
            try:
                res = fut.result()
                with lock:
                    for r in res:
                        existing[r["id"]] = r
                    done_count += len(res)
                    if done_count % 100 < batch_size or done_count == len(todo):
                        AUDIT_OUT.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
                        bad = sum(1 for v in existing.values() if not v.get("ok", True))
                        print(f"Progress: {done_count}/{len(todo)} | total_audited={len(existing)} | flagged_bad={bad}")
            except Exception as e:
                print(f"Batch error: {e}")

    AUDIT_OUT.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
    return existing


def repair_flagged(keyring: KeyRing, model: str, max_fix: int = 0):
    if not AUDIT_OUT.exists():
        print("No audit file found.", flush=True)
        return
    audit = json.loads(AUDIT_OUT.read_text(encoding="utf-8"))
    bad_items = [v for v in audit.values() if not v.get("ok", True) and not v.get("repaired")]
    if max_fix > 0:
        bad_items = bad_items[:max_fix]

    print(f"Found {len(bad_items)} flagged items to repair.", flush=True)
    if not bad_items:
        return

    prog = {}
    if PROGRESS_FILE.exists():
        prog = json.loads(PROGRESS_FILE.read_text(encoding="utf-8"))
    proc = prog.setdefault("processed_ids", {})

    fallback_cache: Dict[str, bytes] = {}
    cache_lock = threading.Lock()
    state_lock = threading.Lock()
    counters = {"done": 0, "crawled": 0, "fallback": 0}

    def get_fallback_bytes(bucket: str, pid: str) -> bytes:
        urls = CATEGORY_FALLBACK_URLS[bucket]
        pick_url = urls[abs(hash(pid)) % len(urls)]
        with cache_lock:
            if pick_url not in fallback_cache:
                fallback_cache[pick_url] = download_and_optimize_image(pick_url) or b""
            return fallback_cache[pick_url]

    def repair_one(item: Dict):
        pid = item["id"]
        name = item["name"]
        prov = item["province"]
        cat = item["category"]
        prev_src = item.get("source", "")
        new_webp = None
        new_source = None
        new_attr = None

        # If Wikimedia gave a document/logo, go straight to Bing travel search first
        res = None
        if prev_src == "WIKIMEDIA_COMMONS":
            res = search_bing_images(f"{name} {prov} du lịch Việt Nam")
        if not res:
            res = find_best_photo_for_destination(name, prov, cat)

        if res:
            cands = res.get("candidate_urls") or [res.get("source_url")]
            for u in cands[:4]:
                if not u:
                    continue
                wb = download_and_optimize_image(u)
                if not wb:
                    continue
                b64 = encode_webp_thumb(wb)
                if not b64:
                    continue
                try:
                    ver = call_gemini_vision(
                        [{"id": pid, "name": name, "province": prov, "category": cat, "b64": b64}],
                        keyring,
                        model,
                    )
                    if ver and ver[0].get("ok"):
                        new_webp = wb
                        new_source = res.get("source", "WEB_TRAVEL_CRAWLER")
                        new_attr = res.get("attribution", "Public Travel Review Index")
                        break
                except Exception:
                    pass

        used_fallback = False
        if not new_webp:
            bucket = category_bucket(cat)
            fb = get_fallback_bytes(bucket, pid)
            if fb:
                new_webp = fb
                new_source = "CATEGORY_VERIFIED"
                new_attr = "Unsplash Verified Category Photo"
                used_fallback = True

        return pid, name, new_webp, new_source, new_attr, used_fallback

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = [ex.submit(repair_one, it) for it in bad_items]
        for fut in as_completed(futs):
            try:
                pid, name, new_webp, new_source, new_attr, used_fallback = fut.result()
                with state_lock:
                    counters["done"] += 1
                    if new_webp:
                        if used_fallback:
                            counters["fallback"] += 1
                        else:
                            counters["crawled"] += 1
                        out_path = WEBP_DIR / f"{pid}.webp"
                        out_path.write_bytes(new_webp)
                        cur.execute(
                            "UPDATE destinations SET photo_url = ?, photo_source = ? WHERE id = ?",
                            (f"/destinations/{pid}.webp", new_source, pid),
                        )
                        proc[pid] = {
                            "name": name,
                            "file": f"{pid}.webp",
                            "size_kb": round(len(new_webp) / 1024),
                            "source": new_source,
                            "attribution": new_attr,
                        }
                        audit[pid]["ok"] = True
                        audit[pid]["repaired"] = new_source

                    if counters["done"] % 25 == 0 or counters["done"] == len(bad_items):
                        conn.commit()
                        AUDIT_OUT.write_text(json.dumps(audit, ensure_ascii=False, indent=2), encoding="utf-8")
                        PROGRESS_FILE.write_text(json.dumps(prog, ensure_ascii=False, indent=2), encoding="utf-8")
                        print(
                            f"Repair progress: {counters['done']}/{len(bad_items)} "
                            f"(crawled={counters['crawled']}, fallback={counters['fallback']})",
                            flush=True,
                        )
            except Exception as e:
                print(f"Repair worker error: {e}", flush=True)

    conn.commit()
    conn.close()
    print(f"Done repairing! crawled={counters['crawled']}, fallback={counters['fallback']}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--smoke", action="store_true")
    parser.add_argument("--audit", action="store_true")
    parser.add_argument("--repair", action="store_true")
    parser.add_argument("--scope", default="crawler", choices=["crawler", "all", "non_verified"])
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    keys, model = load_gemini_config()
    if not keys:
        raise SystemExit("No GEMINI_API_KEY(S) found in ai-service/.env")
    kr = KeyRing(keys)

    if args.smoke:
        smoke_test(kr, model)
    if args.audit:
        run_audit(kr, model, scope=args.scope, limit=args.limit)
    if args.repair:
        repair_flagged(kr, model, max_fix=args.limit)
