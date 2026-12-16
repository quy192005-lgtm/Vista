import json
import os
import sys

# Ensure UTF-8 output on Windows consoles to prevent cp1252 charmap encoding crash
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

import hmac
import logging
from http.server import HTTPServer, BaseHTTPRequestHandler
import config
from rag_engine import rag_engine

logger = logging.getLogger("standalone_server")

class VistaAiRequestHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        req_origin = self.headers.get("Origin", "")
        if req_origin and req_origin in config.ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", req_origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Internal-Token")

    def _check_auth(self) -> bool:
        if not config.INTERNAL_TOKEN:
            return True
        token = self.headers.get("X-Internal-Token", "")
        return hmac.compare_digest(token, config.INTERNAL_TOKEN)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def _send_json(self, status_code: int, data: dict):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/v1/") and not self._check_auth():
            self._send_json(401, {"error": "Unauthorized: Invalid or missing X-Internal-Token"})
            return

        if self.path == "/" or self.path == "/health":
            self._send_json(200, {
                "status": "healthy",
                "service": "vista-python-llm",
                "engine": "python-standard-server",
                "model": config.LLM_MODEL,
                "loaded_destinations_count": len(rag_engine.destinations),
                "endpoints": ["/health", "/api/v1/chat", "/api/v1/recommend", "/api/v1/plan", "/api/v1/parse-intent", "/api/v1/replan"]
            })
        else:
            self._send_json(404, {"error": "Not Found", "path": self.path})

    def do_POST(self):
        if self.path.startswith("/api/v1/") and not self._check_auth():
            self._send_json(401, {"error": "Unauthorized: Invalid or missing X-Internal-Token"})
            return

        MAX_BODY_SIZE = 10 * 1024 * 1024
        try:
            content_length = int(self.headers.get("Content-Length", 0))
        except (ValueError, TypeError):
            content_length = 0

        if content_length > MAX_BODY_SIZE:
            self._send_json(413, {"error": "Payload Too Large: maximum body size is 10MB"})
            return

        raw_body = self.rfile.read(content_length).decode("utf-8") if content_length > 0 else "{}"
        try:
            body = json.loads(raw_body)
        except Exception:
            body = {}

        if self.path == "/api/v1/chat":
            question = body.get("question", "").strip()
            province = body.get("province", "").strip()
            if not question:
                self._send_json(400, {"error": "Question cannot be empty"})
                return

            grounded_places = rag_engine.search_destinations(province, question, limit=5)
            # In standard sync server, run generate_grounded_answer
            import asyncio
            try:
                answer = asyncio.run(rag_engine.generate_grounded_answer(question, province))
            except Exception:
                # If event loop exists or fails, sync fallback
                answer = rag_engine.generate_sync_grounded_answer(question, province)

            self._send_json(200, {
                "answer": answer,
                "grounded_destinations": grounded_places,
                "model": config.LLM_MODEL,
                "degraded": not bool(config.LLM_API_KEY and config.LLM_API_KEY.strip())
            })

        elif self.path == "/api/v1/recommend":
            province = body.get("province", "").strip()
            query = body.get("query", "").strip()
            try:
                raw_limit = int(body.get("limit", 10))
                limit = max(1, min(50, raw_limit))
            except (ValueError, TypeError):
                limit = 10
            places = rag_engine.search_destinations(province, query, limit=limit)
            self._send_json(200, {
                "province": province,
                "count": len(places),
                "results": places
            })

        elif self.path == "/api/v1/plan":
            from api.handlers import handle_plan_request
            hdr_inspect = self.headers.get("X-Admin-Inspect", "") if hasattr(self, "headers") and self.headers else ""
            status_code, payload = handle_plan_request(body, hdr_inspect)
            self._send_json(status_code, payload)

        elif self.path == "/api/v1/parse-intent":
            from api.handlers import handle_parse_intent_request
            status_code, payload = handle_parse_intent_request(body)
            self._send_json(status_code, payload)

        elif self.path == "/api/v1/replan":
            from api.handlers import handle_replan_request
            status_code, payload = handle_replan_request(body)
            self._send_json(status_code, payload)

        else:
            self._send_json(404, {"error": "Not Found", "path": self.path})

def run_standalone_server():
    config.validate_server_startup()
    server_address = (config.HOST, config.PORT)
    httpd = HTTPServer(server_address, VistaAiRequestHandler)
    print(f"🚀 VISTA Python LLM Server running on http://{config.HOST}:{config.PORT}")
    print(f"📍 Loaded {len(rag_engine.destinations)} destinations from dataset")
    print(f"🤖 LLM Model: {config.LLM_MODEL}")
    print("✨ Sẵn sàng tiếp nhận request từ Next.js và Spring Boot...")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n🛑 Shutting down VISTA Python LLM Server...")
        httpd.server_close()

if __name__ == "__main__":
    run_standalone_server()

