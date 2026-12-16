# VISTA — ROUTE DISTANCE & TRAVEL TIME ENGINE AUDIT

**Ngày kiểm toán:** 2026-12-16  
**Mục tiêu:** Xác định và khắc phục triệt để nguyên nhân mọi chặng di chuyển trên `/planner` hiển thị giống nhau (`~1,8 km · ~10 phút`, tổng `7,2 km`).

---

## 1. NGUYÊN NHÂN GỐC (ROOT CAUSES)

1. **Frontend `computeLegDistanceKm` bỏ qua `travelDistanceKm` & không tra cứu tọa độ thực (`web/src/app/planner/page.tsx`):**
   - Hàm `computeLegDistanceKm(a, b)` trước đây chỉ kiểm tra `a.latitude && a.longitude && b.latitude && b.longitude` và rơi thẳng về `return 1.8` khi thiếu tọa độ.
   - Các lịch trình lưu cũ hoặc sau replan thiếu `latitude`/`longitude` trên object `Activity` khiến cả 4 chặng đều trả về đúng `1.8 km` (tổng `7,2 km`).
2. **Tạo tọa độ giả `latOffset` / `lngOffset` trên Frontend (`web/src/app/planner/page.tsx`):**
   - Dòng `actLat = typeof act.latitude === 'number' ? act.latitude : (matchedPlace?.latitude || latOffset(actIdx))` đã gán tọa độ giả cách đều nhau quanh tâm thành phố khi thiếu tọa độ thực, tạo ra khoảng cách giả gần `1,8 km` lặp lại.
3. **Frontend tự tính lại thời gian di chuyển bỏ qua kết quả AI (`web/src/app/planner/page.tsx`):**
   - Dù API đã trả `travelDurationFromPreviousMinutes`, UI vẫn tự tính lại `Math.round(distKm * 3.2 + 4)` từ `1.8 km` thành `10 phút`.
4. **Sàn thời gian tối thiểu cứng trong `geo_calculator.py` (`ai-service/services/geo_calculator.py`):**
   - `estimate_transit_time_minutes` đặt sàn `max(10, minutes)` cho ô tô và `max(8, minutes)` cho xe máy, khiến mọi chặng nội đô ngắn (`0.71 km`, `1.44 km`, `1.74 km`) đều ra chung `10 phút`.
5. **Tổng quãng đường ngày mặc định giả `'2,5'` (`totalDayDistanceKm`):**
   - Khi ngày chỉ có `<= 1` điểm dừng, `totalDayDistanceKm` trước đây trả về `'2,5'` thay vì `'0'`.

---

## 2. CÁC THAY ĐỔI ĐÃ TRIỂN KHAI

- **`web/src/app/planner/page.tsx`:**
  - `computeLegDistanceKm(a, b)`: Ưu tiên tính từ tọa độ thực trên `Activity` hoặc tra cứu theo tên từ `provinceRealPlaces` / `REAL_VIETNAM_PLACES` (`Haversine × 1.35`); nếu thiếu mới dùng `b.travelDistanceKm > 0`; chỉ fallback `1.8` khi hoàn toàn không có dữ liệu.
  - Bỏ gán `latOffset(actIdx)` / `lngOffset(actIdx)` vào `actLat` / `actLng` khi thiếu tọa độ.
  - Ưu tiên dùng `nextAct.travelDurationFromPreviousMinutes` từ `ai-service` trước khi fallback công thức dự phòng.
  - `totalDayDistanceKm`: trả về `'0'` khi ngày có `<= 1` hoạt động.
- **`ai-service/services/geo_calculator.py`:**
  - Điều chỉnh sàn tối thiểu `estimate_transit_time_minutes` xuống `max(5, minutes)` (ô tô) và `max(4, minutes)` (xe máy) để các chặng ngắn `0.5–2.0 km` phản ánh đúng chênh lệch thời gian thực tế.

---

## 3. KẾT QUẢ KIỂM THỬ

- **`cd web && npx tsc --noEmit`:** **PASS (exit code 0)** — 0 lỗi TypeScript.
- **`cd ai-service && python -m unittest tests/test_plausibility_regressions.py tests/test_post_audit_remediation.py tests/test_three_critical_fixes.py -v`:** **20/20 test PASS (`OK`, 32.024s)**.
- **Python AI probe trên Hà Nội (`handle_plan_request`):** Trả về khoảng cách riêng biệt theo từng chặng (`0.0 km`, `1.74 km`, `1.44 km`, `0.71 km`) thay vì giá trị cố định lặp lại.
