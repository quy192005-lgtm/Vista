# VISTA — POST-FIX LIVE DATA VERIFICATION REPORT

**Ngày kiểm chứng:** 2026-12-16  
**Môi trường thực tế:** Backend Spring Boot 4.1.1 (`http://localhost:8080`), Frontend Next.js (`http://localhost:3000`), PostgreSQL 17.11 (Supabase `aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`).

---

## 1. Trạng thái Flyway Migration & Schema PostgreSQL

Flyway đã áp dụng thành công migration `V202612161600__itinerary_item_cost_photo_category.sql` trên PostgreSQL 17.11:

```
   version    |             description             | success 
--------------+-------------------------------------+---------
 202612161600 | itinerary item cost photo category  | t
 202612161500 | destination tombstones update guard | t
 202612161400 | destination image verifications     | t
```

Các cột thực tế trong bảng `itinerary_items`:
- `destination_id` (`uuid`, `YES`)
- `custom_stop_name` (`character varying`, `YES`)
- `start_time` (`time without time zone`, `YES`)
- `end_time` (`time without time zone`, `YES`)
- `cost_vnd` (`bigint`, `YES`) — phân biệt `0` (Miễn phí) và `NULL` (Chưa có giá)
- `photo_url` (`text`, `YES`)
- `category` (`character varying`, `YES`)

---

## 2. Request Payload Thực Tế (Live API Test — Trip `e2393737-6459-4da2-a6c5-c568378d0b95`)

### `POST /api/v1/trips`
```json
{
  "title": "Kiểm chứng Đồng bộ Hà Nội 3N2Đ",
  "startDate": "2026-12-16",
  "endDate": "2026-12-18",
  "destinationSummary": "Hà Nội, Việt Nam",
  "budgetTotal": 5000000,
  "currency": "VND"
}
```

### `POST /api/v1/trips/e2393737-6459-4da2-a6c5-c568378d0b95/itinerary/merge` (Ngày 1 — 5 điểm)
```json
{
  "dayNumber": 1,
  "activities": [
    {
      "destinationId": "44ccf0ff-7163-4e7b-9553-1d4a7a652825",
      "customStopName": "Nhà tù Hỏa Lò",
      "startTime": "08:00",
      "endTime": "09:30",
      "sortOrder": 1,
      "source": "AI_GEMINI",
      "costVnd": 50000,
      "photoUrl": null,
      "category": "Bảo tàng & Lịch sử"
    },
    {
      "destinationId": "28146df5-3332-4441-8bd6-12374fa6f247",
      "customStopName": "Hồ Hoàn Kiếm & Đền Ngọc Sơn",
      "startTime": "09:45",
      "endTime": "11:15",
      "sortOrder": 2,
      "source": "AI_GEMINI",
      "costVnd": null,
      "photoUrl": null,
      "category": "Di tích & Văn hóa"
    },
    {
      "customStopName": "Bún Chả Hàng Quạt (Custom)",
      "startTime": "11:45",
      "endTime": "12:45",
      "sortOrder": 3,
      "source": "AI_GEMINI",
      "costVnd": 65000,
      "photoUrl": null,
      "category": "Ẩm thực"
    },
    {
      "destinationId": "c42a0231-84af-40d7-b220-4c2339635ad3",
      "customStopName": "Đài quan sát Lotte Center Hà Nội",
      "startTime": "14:30",
      "endTime": "16:30",
      "sortOrder": 4,
      "source": "AI_GEMINI",
      "costVnd": 0,
      "photoUrl": null,
      "category": "Công trình và kiến trúc"
    },
    {
      "destinationId": "e6028329-2c21-4749-abc2-f9a1d5d62b29",
      "customStopName": "Phở Gà Nguyệt",
      "startTime": "19:00",
      "endTime": "20:30",
      "sortOrder": 5,
      "source": "AI_GEMINI",
      "costVnd": 60000,
      "photoUrl": null,
      "category": "Ẩm thực & Mua sắm"
    }
  ]
}
```

---

## 3. API Response Thực Tế (`GET /api/v1/trips/{tripId}/itinerary` & `/itinerary/days`)

Cả hai endpoint `/api/v1/trips/e2393737-6459-4da2-a6c5-c568378d0b95/itinerary` và `/api/v1/trips/e2393737-6459-4da2-a6c5-c568378d0b95/itinerary/days` đều trả về **3 ngày** (`2026-12-16` → `2026-12-18`) và đầy đủ:
- `destinationId`, `destinationName`, `customStopName`
- `costVnd` (`50000`, `null`, `65000`, `0`, `60000`)
- `destinationImageUrl` (từ bảng `destination_images`), `destinationPriceMin`, `destinationCategory`, `latitude`, `longitude`
- `startTime`, `endTime` chính xác (`08:00:00–09:30:00`, `09:45:00–11:15:00`, `11:45:00–12:45:00`, `14:30:00–16:30:00`, `19:00:00–20:30:00`)

---

## 4. Dữ liệu Database Thực Tế (PostgreSQL)

### Trip API (`e2393737-6459-4da2-a6c5-c568378d0b95`)
```
 day_number | trip_date  | sort_order |            destination_id            |         custom_stop_name         | cost_vnd |        category         | start_time | end_time 
------------+------------+------------+--------------------------------------+----------------------------------+----------+-------------------------+------------+----------
          1 | 2026-12-16 |          1 | 44ccf0ff-7163-4e7b-9553-1d4a7a652825 | Nhà tù Hỏa Lò                    |    50000 | Bảo tàng & Lịch sử      | 08:00:00   | 09:30:00
          1 | 2026-12-16 |          2 | 28146df5-3332-4441-8bd6-12374fa6f247 | Hồ Hoàn Kiếm & Đền Ngọc Sơn      |          | Di tích & Văn hóa       | 09:45:00   | 11:15:00
          1 | 2026-12-16 |          3 |                                      | Bún Chả Hàng Quạt (Custom)       |    65000 | Ẩm thực                 | 11:45:00   | 12:45:00
          1 | 2026-12-16 |          4 | c42a0231-84af-40d7-b220-4c2339635ad3 | Đài quan sát Lotte Center Hà Nội |        0 | Công trình và kiến trúc | 14:30:00   | 16:30:00
          1 | 2026-12-16 |          5 | e6028329-2c21-4749-abc2-f9a1d5d62b29 | Phở Gà Nguyệt                    |    60000 | Ẩm thực & Mua sắm       | 19:00:00   | 20:30:00
          2 | 2026-12-17 |          1 | 44ccf0ff-7163-4e7b-9553-1d4a7a652825 | Nhà tù Hỏa Lò                    |    50000 | Bảo tàng & Lịch sử      | 08:30:00   | 10:00:00
          3 | 2026-12-18 |          1 | 28146df5-3332-4441-8bd6-12374fa6f247 | Hồ Hoàn Kiếm & Đền Ngọc Sơn      |    30000 | Di tích & Văn hóa       | 09:00:00   | 10:30:00
```

### Trip Browser E2E (`9194fc5a-23f4-4540-9fea-2b467d9569f1` — tạo từ `/planner` trên trình duyệt)
```
 day_number | trip_date  | sort_order |            destination_id            |                  custom_stop_name                  | cost_vnd |       category        | start_time | end_time | version 
------------+------------+------------+--------------------------------------+----------------------------------------------------+----------+-----------------------+------------+----------+---------
          1 | 2026-12-16 |          1 | b7a52cfa-60b2-466c-b88d-8a396b83cc2b | Công Viên Thiên Đường Bảo Sơn                      |   640000 | Giải trí và công viên | 08:30:00   | 11:00:00 |       0
          1 | 2026-12-16 |          2 | 44f69901-892f-4442-a133-d349c657a856 | Phố cổ Hà Nội                                      |        0 | Văn hóa & Ẩm thực     | 11:49:00   | 13:04:00 |       0
          1 | 2026-12-16 |          3 | 8a0c662d-3e57-4c2b-b5b7-35201904270b | Bảo tàng gốm Bát Tràng                             |    60000 | Bảo tàng              | 13:29:00   | 14:29:00 |       0
          1 | 2026-12-16 |          4 | 8e1cb174-b40e-41f7-9cae-e5c60554c3a3 | Cà phê Giảng (E2E Verified)                        |        0 | Ẩm thực & Mua sắm     | 17:30:00   | 18:30:00 |       1
          2 | 2026-12-17 |          1 | d449fb0d-d26b-41e9-a288-cd9397e18fb5 | Cafe Phố Cổ                                        |    80000 | Cảnh quan & Check-in  | 08:30:00   | 09:30:00 |       0
          2 | 2026-12-17 |          2 | 2b2d1134-828e-44df-944b-c35dfa30cd88 | Hồ Hoàn Kiếm và phố cổ Hà Nội                      |        0 | Đô thị và phố cổ      | 10:03:00   | 11:33:00 |       0
          2 | 2026-12-17 |          3 | 81dc63c3-bf25-405c-98a5-dd5f0ca771a6 | Kem Tràng Tiền                                     |    30000 | Ẩm thực & Mua sắm     | 12:07:00   | 13:22:00 |       0
          2 | 2026-12-17 |          4 | e9875999-e0c0-4e24-9fd4-1412699e4274 | Chợ Đêm Hàng Đào – Đồng Xuân                       |    60000 | Tham quan & Khám phá  | 18:00:00   | 19:30:00 |       0
          3 | 2026-12-18 |          1 | 879884d3-d1d4-41db-b027-2ca9e3bffe1c | Cầu Long Biên                                      |        0 | Di tích & Cảnh quan   | 08:30:00   | 10:00:00 |       0
          3 | 2026-12-18 |          2 | 42cdd426-7c54-4fae-924a-b22d087e8e80 | Nhà thờ Chính tòa Thánh Giuse (Nhà thờ Lớn Hà Nội) |        0 | Cảnh quan & Lịch sử   | 10:20:00   | 11:50:00 |       0
          3 | 2026-12-18 |          3 | 27e05bec-0d5c-41a4-a32e-1ef356800d27 | Tràng Tiền Plaza                                   |        0 | Ẩm thực & Mua sắm     | 12:10:00   | 13:25:00 |       0
```

---

## 5. So sánh Trước và Sau

| Hạng mục | Trước khi sửa | Sau khi sửa & kiểm chứng thực tế |
|---|---|---|
| Tên địa điểm | Hiển thị `"Điểm dừng"` trên `/trips/[tripId]` | Hiển thị đúng tên thật (`Công Viên Thiên Đường Bảo Sơn`, `Phố cổ Hà Nội`, `Bảo tàng gốm Bát Tràng`, `Cà phê Giảng (E2E Verified)`) |
| Ảnh địa điểm | Mất ảnh hoặc fallback sang ảnh Bitexco | Hiển thị đúng ảnh Admin (`destination_images.storage_path`, HTTP 200) |
| Chi phí & Ngân sách | `0đ` hoặc `"Chưa có giá"` cho mọi điểm | Giữ chính xác `640.000đ`, `60.000đ`, `Miễn phí vé` (`0`), `Chưa có giá` (`NULL`); tổng Ngày 1: `700.000đ` |
| Giờ hoạt động | Gán cứng `08:00–11:30` gây `Chồng giờ` | Giữ đúng `timeRange` (`08:30–11:00`, `11:49–13:04`, `13:29–14:29`, `17:30–18:30`) |
| Số ngày chuyến đi | 3 ngày bị thừa thành 4 ngày (`Ngày 4 (Trống)`) | Đúng 3 ngày (`16/12`, `17/12`, `18/12`), không có Ngày 4 |

---

## 6. Nguyên nhân lỗi tên `"Điểm dừng"` & sửa lỗi bổ sung

1. **`/trips/{tripId}/itinerary/days` thiếu metadata địa điểm**: `web/src/app/trips/[tripId]/page.tsx` gọi cả `/itinerary/days` (`mappedDays`) và `/itinerary` (`fullItinDays`), trong đó `mappedDays` có độ ưu tiên cao hơn (`SSOT Priority: hasMappedActivities > hasFullActivities`). Tuy nhiên `com.vista.collaboration.itinerary.ItineraryItemResponse` trước đó không trả `destinationName`, `destinationImageUrl`, `costVnd`, `category`, đồng thời `ItineraryService.mergeItem` lại xóa `customStopName = null` khi có `destinationId`. Khi `persistedActById.get(item.id)` không khớp UUID mới sinh trong DB, UI rơi về `'Điểm dừng'`.
   - **Khắc phục**: Mở rộng `com.vista.collaboration.itinerary.ItineraryItem`, `ItineraryItemResponse`, `ItineraryDayResponse`, `ItineraryService.getDays` để batch-load `Destination` (tên, ảnh, giá, danh mục, tọa độ) và cột `cost_vnd`, `photo_url`, `category`; giữ `customStopName` khi `mergeItem`; và mở rộng lookup cache theo `destinationId` / `sortOrder` trên Frontend.
2. **Thứ tự ưu tiên tên sau khi sửa (`Sửa` → `Lưu thay đổi` → `Reload`)**: Trong quá trình E2E, khi sửa `Cà phê Giảng` thành `Cà phê Giảng (E2E Verified)`, Backend lưu vào `custom_stop_name` (`version: 1`) nhưng Frontend trước đó ưu tiên `destinationName || customStopName`.
   - **Khắc phục**: Đổi thành `item.customStopName || item.destinationName || cached?.title || 'Điểm dừng'` trong [page.tsx](web/src/app/trips/%5BtripId%5D/page.tsx) và đã xác minh sau hard reload hiển thị đúng `Cà phê Giảng (E2E Verified)`.

---

## 7. Kết quả Ảnh Admin (HTTP Verified)

Tất cả 4 URL ảnh Admin kiểm tra trực tiếp qua HTTP HEAD/GET đều trả `200 OK`:
1. `Nhà tù Hỏa Lò` (`44ccf0ff-...`): `200` — `https://cyqvqehhjpvwovdzscxm.supabase.co/storage/v1/object/public/vista-media/destinations/migrated-44ccf0ff-7163-4e7b-9553-1d4a7a652825-ceed5758d4c5.jpg`
2. `Hồ Hoàn Kiếm & Đền Ngọc Sơn` (`28146df5-...`): `200` — `https://upload.wikimedia.org/wikipedia/commons/4/41/Den_Ngoc_Son%2C_Ho_Hoan_Kiem%2C_Old_Quarter%2C_Hanoi%2C_Vietnam_%285245679383%29.jpg`
3. `Đài quan sát Lotte Center Hà Nội` (`c42a0231-...`): `200` — `https://upload.wikimedia.org/wikipedia/commons/6/60/Lotte_Tower_Hanoi_2_-_NKS.jpg`
4. `Phở Gà Nguyệt` (`e6028329-...`): `200` — `https://cyqvqehhjpvwovdzscxm.supabase.co/storage/v1/object/public/vista-media/destinations/1797353618229_uzpzbbj.jpg`

---

## 8. Kết quả Chi Phí & Thời Gian

- **Chi phí**:
  - Có giá (`50000`, `65000`, `60000`, `640000`, `60000`) lưu và hiển thị chính xác.
  - Miễn phí (`0`) giữ nguyên `0` / `Miễn phí vé` (không biến thành `null`).
  - Chưa xác minh (`null`) giữ nguyên `NULL` trong PostgreSQL / `Chưa có giá` (không biến thành `0`).
- **Thời gian & Ngày**:
  - Chuyến 3N2Đ tạo đúng 3 ngày (`2026-12-16`, `2026-12-17`, `2026-12-18`), không có Ngày 4.
  - Giữ nguyên khung giờ AI (`08:30–11:00`, `11:49–13:04`, `13:29–14:29`, `17:30–18:30`), có đầy đủ hoạt động sáng, trưa, chiều, tối, không bị chồng giờ.

---

## 9. Browser E2E & Screenshots

- **Trip URL**: `http://localhost:3000/trips/9194fc5a-23f4-4540-9fea-2b467d9569f1`
- **Luồng đã thực thi**: Mở `/planner` → Tạo lịch trình Hà Nội 3N2Đ → Nhấn `Tạo chuyến đi` → Mở `/trips/[tripId]` → Reload trang → Sửa điểm #4 thành `Cà phê Giảng (E2E Verified)` → Lưu → Hard Reload kiểm tra lại.
- **Screenshots đã lưu**:
  - Sau tạo chuyến đi: `C:\Users\Lenovo LEGION 5\.gemini\antigravity\brain\1f266ad9-af3d-4594-b683-79ce33c38de0\e2e_trip_initial.png`
  - Sau sửa tên & hard reload: `C:\Users\Lenovo LEGION 5\.gemini\antigravity\brain\1f266ad9-af3d-4594-b683-79ce33c38de0\e2e_trip_verified.png`

---

## 10. Bộ Test Tự Động

- `cd web; npx tsc --noEmit`: **PASS** (0 lỗi)
- `cd web; node --experimental-strip-types --test scripts/test-planner-to-trip-integrity.mjs`: **PASS 4/4**
- `cd backend; .\gradlew.bat test --tests "com.vista.itinerary.*"`: **PASS** (`BUILD SUCCESSFUL`)
