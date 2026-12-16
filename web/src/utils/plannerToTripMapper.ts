import type { MergeItineraryDay, MergeItineraryItem } from '@/services/itineraryService';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toLocalIsoDateOffset(startDateStr?: string, dayOffset = 0): string {
  let base = new Date();
  if (startDateStr) {
    const clean = startDateStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      const [y, m, d] = clean.split('-').map(Number);
      base = new Date(y, m - 1, d);
    } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(clean)) {
      const [d, m, y] = clean.split('/').map(Number);
      base = new Date(y, m - 1, d);
    }
  }
  base.setDate(base.getDate() + dayOffset);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseTimeRangeSimple(timeStr?: string): { startTime?: string; endTime?: string } {
  if (!timeStr) return {};
  const parts = timeStr.split(/[-–—]/);
  const formatPart = (part?: string): string | undefined => {
    if (!part) return undefined;
    const m = part.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return undefined;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (Number.isNaN(h) || Number.isNaN(min) || h < 0 || h > 23 || min < 0 || min > 59) {
      return undefined;
    }
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  };
  const startTime = formatPart(parts[0]);
  const endTime = formatPart(parts[1]);
  if (startTime && endTime && endTime <= startTime) {
    return { startTime };
  }
  return { startTime, endTime };
}

export interface PlannerActivityInput {
  id?: string;
  destinationId?: string;
  timeSlot?: string;
  timeRange?: string;
  title: string;
  description?: string;
  location?: string;
  costVnd?: number | null;
  costStatus?: string;
  costLabel?: string;
  priceLabel?: string;
  category?: string;
  photoUrl?: string | null;
  latitude?: number;
  longitude?: number;
}

export interface PlannerDayInput {
  dayNumber: number;
  title?: string;
  dateStr?: string;
  activities: PlannerActivityInput[];
}

export function isValidUuid(value?: string | null): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function computeTripDateRange(
  startDateInput?: string,
  daysCount = 1,
): { startIso: string; endIso: string } {
  const safeDays = Math.max(1, Math.floor(Number(daysCount) || 1));
  const startIso = toLocalIsoDateOffset(startDateInput, 0);
  const endIso = toLocalIsoDateOffset(startIso, safeDays - 1);
  return { startIso, endIso };
}

function getSlotDefaultRange(timeSlot?: string): { startTime: string; endTime: string } {
  const slot = (timeSlot || '').toUpperCase();
  if (slot === 'NOON' || slot === 'LUNCH') {
    return { startTime: '11:30', endTime: '13:00' };
  }
  if (slot === 'AFTERNOON') {
    return { startTime: '14:00', endTime: '17:00' };
  }
  if (slot === 'EVENING' || slot === 'DINNER' || slot === 'NIGHT') {
    return { startTime: '19:00', endTime: '21:30' };
  }
  return { startTime: '08:00', endTime: '11:30' };
}

function toHhMm(timeStr?: string): string | undefined {
  if (!timeStr) return undefined;
  const match = timeStr.trim().match(/^(\d{2}:\d{2})/);
  return match ? match[1] : undefined;
}

export function resolveActivityTimeBounds(
  timeRange?: string,
  timeSlot?: string,
): { startTime: string; endTime: string; timeRangeLabel: string; usedFallback: boolean } {
  const parsed = parseTimeRangeSimple(timeRange);
  const parsedStart = toHhMm(parsed.startTime);
  const parsedEnd = toHhMm(parsed.endTime);

  if (parsedStart && parsedEnd && parsedEnd > parsedStart) {
    return {
      startTime: parsedStart,
      endTime: parsedEnd,
      timeRangeLabel: `${parsedStart} – ${parsedEnd}`,
      usedFallback: false,
    };
  }

  if (parsedStart) {
    const [h, m] = parsedStart.split(':').map(Number);
    const totalEndMins = Math.min(23 * 60 + 55, h * 60 + m + 60);
    const endHh = String(Math.floor(totalEndMins / 60)).padStart(2, '0');
    const endMm = String(totalEndMins % 60).padStart(2, '0');
    const endTime = `${endHh}:${endMm}`;
    return {
      startTime: parsedStart,
      endTime,
      timeRangeLabel: `${parsedStart} – ${endTime}`,
      usedFallback: false,
    };
  }

  const fallback = getSlotDefaultRange(timeSlot);
  return {
    startTime: fallback.startTime,
    endTime: fallback.endTime,
    timeRangeLabel: `${fallback.startTime} – ${fallback.endTime}`,
    usedFallback: true,
  };
}

export function resolveActivityCostVnd(activity: Pick<PlannerActivityInput, 'costVnd' | 'costStatus'>): number | null {
  if (activity.costStatus === 'UNVERIFIED') {
    return null;
  }
  if (typeof activity.costVnd === 'number' && Number.isFinite(activity.costVnd) && activity.costVnd >= 0) {
    return Math.round(activity.costVnd);
  }
  return null;
}

export function formatActivityCostLabel(
  costVnd: number | null,
  costLabel?: string,
  priceLabel?: string,
): string {
  if (costLabel && costLabel.trim()) return costLabel.trim();
  if (priceLabel && priceLabel.trim()) return priceLabel.trim();
  if (costVnd === null) return 'Chưa có giá';
  if (costVnd === 0) return 'Miễn phí';
  return `${costVnd.toLocaleString('vi-VN')}₫`;
}

export function buildMergeItineraryDays(itineraryDays: PlannerDayInput[]): MergeItineraryDay[] {
  return itineraryDays
    .filter((d) => Array.isArray(d.activities) && d.activities.length > 0)
    .map((d) => ({
      dayNumber: d.dayNumber,
      activities: d.activities.map((a, idx): MergeItineraryItem => {
        const candidateDestId = a.destinationId || a.id;
        const destinationId = isValidUuid(candidateDestId) ? candidateDestId.trim() : undefined;
        const { startTime, endTime } = resolveActivityTimeBounds(a.timeRange, a.timeSlot);
        const costVnd = resolveActivityCostVnd(a);
        const photoUrl = a.photoUrl && a.photoUrl.trim() ? a.photoUrl.trim() : null;
        const category = a.category && a.category.trim() ? a.category.trim() : null;

        return {
          destinationId,
          customStopName: a.title,
          note: a.description || undefined,
          startTime,
          endTime,
          sortOrder: idx + 1,
          source: 'AI_GEMINI',
          costVnd,
          photoUrl,
          category,
        };
      }),
    }));
}

export function buildTripDetailCacheDays(
  itineraryDays: PlannerDayInput[],
  destination: string,
  startIso?: string,
) {
  return itineraryDays.map((d) => {
    const computedDate = startIso ? toLocalIsoDateOffset(startIso, Math.max(0, d.dayNumber - 1)) : undefined;
    return {
      dayNumber: d.dayNumber,
      title: d.title || `Ngày ${d.dayNumber} — ${destination}`,
      dateStr: d.dateStr || computedDate || `Ngày ${d.dayNumber}`,
      activities: d.activities.map((a, idx) => {
        const { timeRangeLabel } = resolveActivityTimeBounds(a.timeRange, a.timeSlot);
        const costVnd = resolveActivityCostVnd(a);
        const candidateDestId = a.destinationId || a.id;
        const destinationId = isValidUuid(candidateDestId) ? candidateDestId.trim() : undefined;
        return {
          id: a.id || `act-${d.dayNumber}-${idx + 1}`,
          destinationId,
          timeSlot: timeRangeLabel,
          timeRange: a.timeRange || timeRangeLabel,
          title: a.title,
          description: a.description || '',
          location: a.location || destination,
          costVnd: costVnd ?? 0,
          rawCostVnd: costVnd,
          costStatus: a.costStatus || (costVnd === null ? 'UNVERIFIED' : costVnd === 0 ? 'FREE' : 'VERIFIED'),
          costLabel: formatActivityCostLabel(costVnd, a.costLabel, a.priceLabel),
          category: a.category || 'Tham quan',
          sortOrder: idx + 1,
          photoUrl: a.photoUrl || undefined,
          latitude: a.latitude,
          longitude: a.longitude,
        };
      }),
    };
  });
}
