import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildMergeItineraryDays,
  buildTripDetailCacheDays,
  computeTripDateRange,
  formatActivityCostLabel,
  isValidUuid,
  resolveActivityCostVnd,
  resolveActivityTimeBounds,
} from '../src/utils/plannerToTripMapper.ts';

const ADMIN_UUID_1 = '11111111-1111-4111-8111-111111111111';
const ADMIN_UUID_2 = '22222222-2222-4222-8222-222222222222';
const ADMIN_UUID_3 = '33333333-3333-4333-8333-333333333333';

test('computeTripDateRange produces exact inclusive endDate (1, 3, 7 days, no Day 4)', () => {
  assert.deepEqual(computeTripDateRange('2026-12-16', 1), {
    startIso: '2026-12-16',
    endIso: '2026-12-16',
  });
  assert.deepEqual(computeTripDateRange('2026-12-16', 3), {
    startIso: '2026-12-16',
    endIso: '2026-12-18',
  });
  assert.deepEqual(computeTripDateRange('2026-12-16', 7), {
    startIso: '2026-12-16',
    endIso: '2026-12-22',
  });
  // Month boundary check
  assert.deepEqual(computeTripDateRange('2026-12-30', 3), {
    startIso: '2026-12-30',
    endIso: '2027-01-01',
  });
});

test('resolveActivityTimeBounds preserves exact timeRange and avoids hardcoded 08:00-11:30 overlap', () => {
  const m1 = resolveActivityTimeBounds('08:00 – 09:15', 'MORNING');
  const m2 = resolveActivityTimeBounds('09:30 – 11:00', 'MORNING');
  assert.equal(m1.startTime, '08:00');
  assert.equal(m1.endTime, '09:15');
  assert.equal(m1.usedFallback, false);
  assert.equal(m2.startTime, '09:30');
  assert.equal(m2.endTime, '11:00');
  assert.equal(m2.usedFallback, false);
  assert.ok(m1.endTime <= m2.startTime, 'Two morning stops must not overlap');

  const fallbackAfternoon = resolveActivityTimeBounds(undefined, 'AFTERNOON');
  assert.equal(fallbackAfternoon.startTime, '14:00');
  assert.equal(fallbackAfternoon.endTime, '17:00');
  assert.equal(fallbackAfternoon.usedFallback, true);
});

test('resolveActivityCostVnd distinguishes 0đ (free) from null (unverified/unknown)', () => {
  assert.equal(resolveActivityCostVnd({ costVnd: 0, costStatus: 'FREE' }), 0);
  assert.equal(resolveActivityCostVnd({ costVnd: 80000, costStatus: 'VERIFIED' }), 80000);
  assert.equal(resolveActivityCostVnd({ costVnd: 0, costStatus: 'UNVERIFIED' }), null);
  assert.equal(resolveActivityCostVnd({ costVnd: undefined }), null);

  assert.equal(formatActivityCostLabel(0), 'Miễn phí');
  assert.equal(formatActivityCostLabel(null), 'Chưa có giá');
  assert.equal(formatActivityCostLabel(80000), '80.000₫');
});

test('E2E 3-day x 5-stop itinerary mapping preserves destinationId, photoUrl, costVnd, timeRange without fake image fallback', () => {
  const sampleDays = [1, 2, 3].map((dayNumber) => ({
    dayNumber,
    title: `Ngày ${dayNumber} — Hà Nội`,
    activities: [
      {
        id: ADMIN_UUID_1,
        timeSlot: 'MORNING',
        timeRange: '08:00 – 09:15',
        title: 'Bảo tàng Hà Nội',
        description: 'Tham quan lịch sử thủ đô',
        costVnd: 0,
        costStatus: 'FREE',
        category: 'Văn hóa & Lịch sử',
        photoUrl: 'https://cdn.vista.vn/admin/bao-tang-ha-noi.jpg',
        latitude: 21.007,
        longitude: 105.784,
      },
      {
        id: ADMIN_UUID_2,
        timeSlot: 'MORNING',
        timeRange: '09:30 – 11:00',
        title: 'Nhà thờ Lớn Hà Nội',
        description: 'Kiến trúc Gothic cổ kính',
        costVnd: 50000,
        costStatus: 'VERIFIED',
        category: 'Di tích',
        photoUrl: null, // Admin destination WITHOUT image -> must stay null, never Bitexco!
        latitude: 21.028,
        longitude: 105.849,
      },
      {
        id: 'osm-node-987654',
        timeSlot: 'NOON',
        timeRange: '11:30 – 12:45',
        title: 'Bún Chả Hàng Quạt (Custom)',
        description: 'Ăn trưa đặc sản phố cổ',
        costVnd: 65000,
        category: 'Ẩm thực',
        photoUrl: 'https://cdn.vista.vn/custom/bun-cha.jpg',
      },
      {
        id: ADMIN_UUID_3,
        timeSlot: 'AFTERNOON',
        timeRange: '14:00 – 16:30',
        title: 'Tràng Tiền Plaza',
        description: 'Mua sắm & dạo phố',
        costVnd: 0,
        costStatus: 'UNVERIFIED', // Unknown price -> must stay null, NOT 0đ free
        category: 'Mua sắm',
        photoUrl: 'https://cdn.vista.vn/admin/trang-tien.jpg',
      },
      {
        id: 'custom-evening-stop',
        timeSlot: 'EVENING',
        timeRange: '19:00 – 21:00',
        title: 'Phố đi bộ Hồ Gươm',
        description: 'Dạo mát buổi tối',
        costVnd: 0,
        costStatus: 'FREE',
        category: 'Cảnh quan',
        photoUrl: null,
      },
    ],
  }));

  const mergeDays = buildMergeItineraryDays(sampleDays);
  assert.equal(mergeDays.length, 3);

  for (let d = 0; d < 3; d++) {
    const day = mergeDays[d];
    assert.equal(day.dayNumber, d + 1);
    assert.equal(day.activities.length, 5);

    // 1. Admin destination with image
    const a0 = day.activities[0];
    assert.equal(a0.destinationId, ADMIN_UUID_1);
    assert.equal(isValidUuid(a0.destinationId), true);
    assert.equal(a0.photoUrl, 'https://cdn.vista.vn/admin/bao-tang-ha-noi.jpg');
    assert.equal(a0.costVnd, 0);
    assert.equal(a0.startTime, '08:00');
    assert.equal(a0.endTime, '09:15');
    assert.equal(a0.sortOrder, 1);

    // 2. Admin destination without image (second morning stop, no overlap)
    const a1 = day.activities[1];
    assert.equal(a1.destinationId, ADMIN_UUID_2);
    assert.equal(a1.photoUrl, null);
    assert.equal(a1.costVnd, 50000);
    assert.equal(a1.startTime, '09:30');
    assert.equal(a1.endTime, '11:00');
    assert.equal(a1.sortOrder, 2);

    // 3. Custom stop (non-UUID id)
    const a2 = day.activities[2];
    assert.equal(a2.destinationId, undefined);
    assert.equal(a2.customStopName, 'Bún Chả Hàng Quạt (Custom)');
    assert.equal(a2.costVnd, 65000);
    assert.equal(a2.startTime, '11:30');
    assert.equal(a2.endTime, '12:45');

    // 4. Unverified price -> null (not 0)
    const a3 = day.activities[3];
    assert.equal(a3.destinationId, ADMIN_UUID_3);
    assert.equal(a3.costVnd, null);
    assert.equal(a3.startTime, '14:00');
    assert.equal(a3.endTime, '16:30');

    // 5. Evening stop
    const a4 = day.activities[4];
    assert.equal(a4.startTime, '19:00');
    assert.equal(a4.endTime, '21:00');
    assert.equal(a4.costVnd, 0);
  }

  // Idempotency check (calling multiple times produces identical output)
  const mergeDaysSecondRun = buildMergeItineraryDays(sampleDays);
  assert.deepEqual(mergeDaysSecondRun, mergeDays);

  // Cache days check
  const cacheDays = buildTripDetailCacheDays(sampleDays, 'Hà Nội', '2026-12-16');
  assert.equal(cacheDays.length, 3);
  assert.equal(cacheDays[0].dateStr, '2026-12-16');
  assert.equal(cacheDays[2].dateStr, '2026-12-18');
  assert.equal(cacheDays[0].activities[0].timeRange, '08:00 – 09:15');
  assert.equal(cacheDays[0].activities[3].costLabel, 'Chưa có giá');
  assert.equal(cacheDays[0].activities[1].photoUrl, undefined);
});
