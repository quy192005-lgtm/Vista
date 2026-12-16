# VISTA — AI PLANNER → TRIP DATA INTEGRITY REPORT

## 1. Tóm tắt nguyên nhân gốc (Root Causes)

| Lỗi | Vị trí gốc | Nguyên nhân |
|---|---|---|
| **1. Mất `destinationId` & Ảnh Admin** | `web/src/app/planner/page.tsx` (`handleCreateTripSubmit`), `web/src/app/trips/[tripId]/page.tsx`, `backend/.../ItineraryService.java` | Planner chỉ gửi `customStopName`, bỏ qua `destinationId` và `photoUrl`; Backend `ItineraryService.get()` không SELECT `destination_images.storage_path`; Trip UI (`fullItinDays`) gọi `resolveStopImage(...)` sinh ảnh mặc định (Bitexco) thay cho ảnh thật. |
| **2. Mất `costVnd` & Đánh đồng `0đ` với Chưa rõ** | `MergeItineraryRequest.java`, `ItineraryResponse.java`, `ItineraryService.java`, `planner/page.tsx`, `trips/[tripId]/page.tsx` | DTO & bảng `itinerary_items` chưa lưu `cost_vnd`; `planner/page.tsx` ép `a.costVnd \|\| 0`; `trips/[tripId]/page.tsx` (`fullItinDays`) hardcode `costVnd: 0, costLabel: 'Miễn phí'`. |
| **3. Chồng giờ (`08:00–11:30`)** | `web/src/app/planner/page.tsx` (`handleCreateTripSubmit`) | Không parse `a.timeRange`, gán cứng mọi hoạt động `MORNING` thành `08:00` – `11:30`, khiến các điểm buổi sáng bị Trip UI đánh dấu `Chồng giờ`. |
| **4. Thừa Ngày 4 (`Ngày 4 (Trống)`)** | `web/src/app/planner/page.tsx` (`handleCreateTripSubmit`) | Tính `endDateObj.setDate(today.getDate() + Math.max(1, daysCount))` bằng UTC `.toISOString()` và bỏ qua `startDate` người dùng chọn, khiến chuyến 3 ngày tạo 4 ngày (`start` đến `start + 3`). |

---

## 2. Các thay đổi đã triển khai

### Backend (`backend/`)
1. **Flyway Migration**: [`backend/src/main/resources/db/migration/V202612161600__itinerary_item_cost_photo_category.sql`](backend/src/main/resources/db/migration/V202612161600__itinerary_item_cost_photo_category.sql)
   - Bổ sung 3 cột nullable (tương thích ngược 100%): `cost_vnd BIGINT`, `photo_url TEXT`, `category VARCHAR(120)` vào bảng `itinerary_items`.
2. **DTOs**:
   - [`MergeItineraryRequest.java`](backend/src/main/java/com/vista/itinerary/api/dto/MergeItineraryRequest.java): Thêm `costVnd`, `photoUrl`, `category` (tùy chọn) và giữ constructor 7 tham số để tương thích ngược.
   - [`ItineraryResponse.java`](backend/src/main/java/com/vista/itinerary/api/dto/ItineraryResponse.java): Thêm `costVnd`, `photoUrl`, `category`, `destinationImageUrl`, `destinationPriceMin`, `destinationPriceMax`, `destinationCategory`, `latitude`, `longitude` (kèm constructor 10 tham số tương thích ngược).
3. **Service**: [`ItineraryService.java`](backend/src/main/java/com/vista/itinerary/application/ItineraryService.java)
   - `get(UUID tripId)`: Join `destination_categories` và truy vấn ảnh đầu tiên từ `destination_images` (`ORDER BY sort_order ASC LIMIT 1`), trả đầy đủ giá, ảnh, tọa độ, danh mục.
   - `validatePublishedDestinations` & `mergeItem`: Giữ `destinationId` nếu là UUID địa điểm đã `PUBLISHED` trong DB; nếu có `customStopName` đi kèm một ID không thuộc DB `destinations` thì tự hạ về custom stop thay vì lỗi 400; lưu `cost_vnd`, `photo_url`, `category`.
4. **Backend Test**: [`ItineraryControllerTest.java`](backend/src/test/java/com/vista/itinerary/api/ItineraryControllerTest.java) — thêm test `memberCanMergeWithCostPhotoAndDestinationMetadata`.

### Frontend (`web/`)
1. **Service Types**: [`web/src/services/itineraryService.ts`](web/src/services/itineraryService.ts) — mở rộng `MergeItineraryItem` và `ItineraryResponse` với các trường đồng bộ mới.
2. **Mapper chuẩn hóa**: [`web/src/utils/plannerToTripMapper.ts`](web/src/utils/plannerToTripMapper.ts)
   - `computeTripDateRange`: tính `endIso = startIso + (daysCount - 1)` theo ngày local `YYYY-MM-DD`, tránh lệch múi giờ UTC và loại bỏ Ngày 4 thừa.
   - `resolveActivityTimeBounds`: tách `startTime` / `endTime` chính xác từ `a.timeRange`, chỉ fallback theo `timeSlot` khi thiếu giờ.
   - `resolveActivityCostVnd` & `formatActivityCostLabel`: phân biệt rõ `0` (`Miễn phí`) với `null` / `UNVERIFIED` (`Chưa có giá`).
   - `buildMergeItineraryDays`: giữ `destinationId` (khi là UUID hợp lệ), `customStopName`, `photoUrl`, `costVnd`, `category`, `startTime`, `endTime`, `sortOrder`.
3. **Planner Submit**: [`web/src/app/planner/page.tsx`](web/src/app/planner/page.tsx) — cập nhật `handleCreateTripSubmit` dùng `computeTripDateRange`, `buildTripDetailCacheDays`, `buildMergeItineraryDays`.
4. **Trip View**: [`web/src/app/trips/[tripId]/page.tsx`](web/src/app/trips/%5BtripId%5D/page.tsx) & [`web/src/data/sampleItineraries.ts`](web/src/data/sampleItineraries.ts)
   - Thứ tự ưu tiên ảnh thống nhất: `destinationImageUrl` (Admin DB) → `photoUrl` (AI/Item) → `cached.photoUrl/image` → `''` (không dùng `resolveStopImage` để tự bịa ảnh Bitexco hoặc địa điểm khác).
   - Giữ đúng `costVnd` (`null` = `Chưa có giá`, `0` = `Miễn phí`, `> 0` = số tiền), `startTime`/`endTime`, `category`, `latitude`, `longitude`.

---

## 3. Kết quả kiểm thử đã chạy

| Hạng mục | Lệnh chạy | Kết quả quan sát |
|---|---|---|
| TypeScript Check (`web`) | `cd web; npx tsc --noEmit` | **PASS** (exit code 0, 0 lỗi) |
| Data Integrity & E2E 3N2Đ Mapper Tests (`web`) | `cd web; node --experimental-strip-types --test scripts/test-planner-to-trip-integrity.mjs` | **PASS 4/4** (`computeTripDateRange` 1/3/7 ngày, `resolveActivityTimeBounds` không chồng giờ, `resolveActivityCostVnd` phân biệt `0đ` vs `null`, E2E 3 ngày × 5 điểm + idempotency) |
| Web Regression Suite (`web`) | `cd web; npm test` | **PASS** (map-gps, route-planner, routing-server, và **16/16** `test-api-auth.mjs`) |
| Backend Maven Tests (`backend`) | `mvn test` | **NOT RUN** — `mvn` / `mvnw.cmd` không có trong môi trường sandbox hiện tại (chỉ có `java.exe` 25.0.2.0). |
| Live PostgreSQL + Browser E2E (`localhost:3000` / `:8080`) | N/A | **NOT RUN** — Cần chạy trên máy ngoài sandbox với PostgreSQL, Backend `:8080` (áp dụng Flyway `V202612161600`) và Web `:3000` đang hoạt động. |
