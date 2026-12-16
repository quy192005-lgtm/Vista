# VISTA AI — POST AUDIT REMEDIATION REPORT

**Ngày hoàn tất:** 2026-12-16  
**Mục tiêu:** Khắc phục toàn bộ các lỗi được phát hiện trong `VISTA_INDEPENDENT_AUDIT_REPORT.md` mà không phá vỡ API contract hiện tại.

---

## 1. DANH SÁCH FILE ĐÃ THAY ĐỔI

### Frontend (`web/`)
1. `web/src/services/aiPlannerService.ts`: Bổ sung `sessionId?: string` vào `AiItinerarySuggestionRequest`.
2. `web/src/app/planner/page.tsx`:
   - Khởi tạo `plannerSessionId` ổn định theo phiên trong `sessionStorage` (`vista_planner_session_id`, chỉ chứa UUID, không lưu PII).
   - Bổ sung `resetPlannerSession()` khi bắt đầu lập lịch trình mới hoàn toàn.
   - Truyền `sessionId` vào `requestAiItinerary` (`/api/ai/quick-plan`) và cả 2 luồng `fetch('/api/ai/replan')`.

### AI Service (`ai-service/`)
3. `ai-service/intent/intent_parser.py`:
   - Sửa false-positive `has_elderly`: không bật `has_elderly=True` cho triệu chứng đơn lẻ/đau tay (ví dụ `"hôm qua tôi bị đau khớp tay nhẹ"`).
   - Tách `mobility_constraints` (`wheelchair_accessible`, `no_stairs`, `light_walking`) ra khỏi suy diễn tuổi tác; câu như `"mẹ đau khớp"` bật `mobility_constraints` + `pace="RELAXED"` mà không suy diễn `has_elderly=True` khi thiếu căn cứ tuổi.
4. `ai-service/models/destination.py`: Bổ sung `tag_source: str = "NONE"` (`"VERIFIED"` | `"INFERRED"` | `"NONE"`).
5. `ai-service/data/loader.py`: Cập nhật `derive_destination_tags(...)` trả về `(tags, tag_source)`; bỏ suy diễn `"mát mẻ"` từ `"bảo tàng"` / `"nhà hàng"` và bỏ suy diễn `"yên tĩnh"`/`"ngắm cảnh"` khi thiếu từ khóa thực tế.
6. `ai-service/engine/planner.py`: Bổ sung cảnh báo minh bạch khi một lịch trình cả ngày kết thúc trước `17:30` mà không có điểm buổi tối phù hợp.
7. `ai-service/engine/feedback.py`:
   - Lưu bền vững dạng JSON nguyên tử (`ai-service/data/feedback_store.json`) qua `tempfile` + `os.replace`.
   - Suy giảm trọng số theo thời gian (`HALF_LIFE_DAYS = 14.0`, `MAX_PENALTY = 20.0`).
   - Cô lập theo phiên (`session_hash` SHA-256, không PII): 1 người đổi điểm không làm tụt hạng toàn cục cho phiên khác; chỉ áp dụng toàn cục khi `>= 2` phiên độc lập cùng từ chối. Bỏ qua `reason == "MISSING_PHOTO"`.
8. `ai-service/engine/replanner.py`: Tự động ghi nhận `feedback_tracker.record_rejection(...)` cho các mục `replaced` và `dropped` trong `replan_diff`.
9. `ai-service/engine/scoring.py`: Truyền `session_id` vào `feedback_tracker.get_penalty(...)`.
10. `ai-service/api/handlers.py`: Gắn `session_id` an toàn bằng `setattr` trên `UserConstraints` trong `handle_plan_request` và `constraints["session_id"]` trong `handle_replan_request`.

### Kiểm thử (`ai-service/tests/`)
11. `ai-service/tests/test_post_audit_remediation.py` (mới): 5 nhóm test cho Task 1, Task 2 (30 case `has_elderly` / `mobility_constraints`), Task 4 (tags không suy diễn máy lạnh), Task 6 (10 tỉnh cả ngày + cảnh báo kết thúc sớm), Task 7 (persistence qua restart, time-decay, session isolation, replanner hook).
12. `ai-service/tests/test_intelligence_roadmap.py`: Cập nhật assertion `mobility_constraints` phù hợp quy tắc không tự suy diễn tuổi.

---

## 2. KẾT QUẢ KIỂM THỬ THỰC TẾ

| Hạng mục kiểm thử | Lệnh / Phạm vi | Kết quả | Trạng thái |
|---|---|---|---|
| **Python Compilation** | `py_compile` các file đã sửa trong `ai-service/` | Exit code `0` | **VERIFIED** |
| **7 Bộ Test Python** | `test_post_audit_remediation.py`, `test_intelligence_roadmap.py`, `test_three_critical_fixes.py`, `test_e2e_100_scenarios.py`, `test_hybrid_ai_upgrades.py`, `test_plausibility_regressions.py`, `test_server_contract.py` | **36/36 PASS (`OK`, 118.056s)** | **VERIFIED (Offline CSV)** |
| **Frontend TypeScript** | `cd web && npx tsc --noEmit` | Exit code `0` (0 lỗi) | **VERIFIED** |
| **Live LLM API thật** | Gửi câu tiếng Việt tới Gemini API ngoài sandbox | Không có mạng ngoài trong sandbox | **NOT TESTED** |
| **Live Backend Sync (`:8080` ↔ `:8000`) & Live Image Upload (`:3000`)** | Upload/thay/xóa ảnh trên Admin UI & đồng bộ PostgreSQL | Các cổng `8080`, `8000`, `3000` không chạy trong sandbox | **NOT TESTED** |

---

## 3. HƯỚNG DẪN XÁC MINH LIVE NGOÀI SANDBOX

1. Khởi động `backend (:8080)`, `ai-service (:8000)` và `web (:3000)` trên máy.
2. Tại `http://localhost:3000/destinations`: thử upload ảnh mới / thay ảnh / xóa ảnh cho 1 điểm tại Huế hoặc Đà Nẵng, sau đó tạo lịch tại `http://localhost:3000/planner` và tải lại trang để xác minh ảnh + `vista_planner_session_id` hoạt động live end-to-end.
