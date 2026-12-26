export const INTERVIEW_TIMEZONE = 'Asia/Kolkata';
export const INTERVIEW_TIMEZONE_LABEL = 'IST (UTC+05:30)';
export const SLOT_DURATION_MINUTES = 30;

/**
 * Normalize Postgres TIME values ('HH:MM:SS' or 'HH:MM') to 'HH:MM'.
 */
export function normalizeTimeHHMM(rawTime: string): string {
  const parts = rawTime.trim().split(':');
  const hh = (parts[0] || '00').padStart(2, '0');
  const mm = (parts[1] || '00').padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Return today's calendar date in IST as 'YYYY-MM-DD'.
 */
export function getTodayISTDateKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: INTERVIEW_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Add days to a 'YYYY-MM-DD' date key without local timezone drift.
 */
export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Build ISO strings representing an exact 30-minute slot in IST (+05:30).
 */
export function buildSlotTimestamps(
  slotDate: string,
  startTimeHHMM: string
): { startsAt: string; endsAt: string } {
  const hhmm = normalizeTimeHHMM(startTimeHHMM);
  const startMs = new Date(`${slotDate}T${hhmm}:00+05:30`).getTime();
  const endMs = startMs + SLOT_DURATION_MINUTES * 60 * 1000;
  return {
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
  };
}

/**
 * Return true if the slot start timestamp is already in the past.
 */
export function isSlotInPast(slotDate: string, startTimeHHMM: string, nowMs = Date.now()): boolean {
  const hhmm = normalizeTimeHHMM(startTimeHHMM);
  const startMs = new Date(`${slotDate}T${hhmm}:00+05:30`).getTime();
  return startMs <= nowMs;
}

/**
 * Generate 30-minute start time strings ('HH:MM') between startHour (inclusive) and endHour (exclusive).
 */
export function generateHalfHourTimes(startHour = 9, endHour = 21): string[] {
  const slots: string[] = [];
  for (let hour = startHour; hour < endHour; hour++) {
    const h = String(hour).padStart(2, '0');
    slots.push(`${h}:00`, `${h}:30`);
  }
  return slots;
}

/**
 * Format 'HH:MM' (24h) as '9:30 AM'.
 */
export function formatTime12h(startTimeHHMM: string): string {
  const [hStr, mStr] = normalizeTimeHHMM(startTimeHHMM).split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Format a 30-minute slot range as '10:00 AM – 10:30 AM'.
 */
export function formatSlotRange(startTimeHHMM: string): string {
  const [hStr, mStr] = normalizeTimeHHMM(startTimeHHMM).split(':');
  const startTotal = Number(hStr) * 60 + Number(mStr);
  const endTotal = (startTotal + SLOT_DURATION_MINUTES) % (24 * 60);
  const endHH = String(Math.floor(endTotal / 60)).padStart(2, '0');
  const endMM = String(endTotal % 60).padStart(2, '0');
  return `${formatTime12h(startTimeHHMM)} – ${formatTime12h(`${endHH}:${endMM}`)}`;
}

/**
 * Format a 'YYYY-MM-DD' date key nicely, e.g. 'Mon, 28 Dec 2026'.
 */
export function formatDateKey(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00+05:30`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString('en-IN', {
    timeZone: INTERVIEW_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Format compact date parts for calendar pill buttons.
 */
export function getDatePillParts(dateKey: string): {
  weekday: string;
  day: string;
  month: string;
  isToday: boolean;
  isTomorrow: boolean;
} {
  const today = getTodayISTDateKey();
  const tomorrow = addDaysToDateKey(today, 1);
  const date = new Date(`${dateKey}T12:00:00+05:30`);
  const weekday = date.toLocaleDateString('en-IN', {
    timeZone: INTERVIEW_TIMEZONE,
    weekday: 'short',
  });
  const day = date.toLocaleDateString('en-IN', {
    timeZone: INTERVIEW_TIMEZONE,
    day: 'numeric',
  });
  const month = date.toLocaleDateString('en-IN', {
    timeZone: INTERVIEW_TIMEZONE,
    month: 'short',
  });
  return {
    weekday,
    day,
    month,
    isToday: dateKey === today,
    isTomorrow: dateKey === tomorrow,
  };
}

export function getDayPeriodLabel(startTimeHHMM: string): 'Morning' | 'Afternoon' | 'Evening' {
  const hour = Number(normalizeTimeHHMM(startTimeHHMM).split(':')[0]);
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
}

export const SLOT_PRESETS = [
  { id: 'morning', label: 'Morning (9 AM – 12 PM)', times: generateHalfHourTimes(9, 12) },
  { id: 'afternoon', label: 'Afternoon (12 PM – 5 PM)', times: generateHalfHourTimes(12, 17) },
  { id: 'evening', label: 'Evening (5 PM – 9 PM)', times: generateHalfHourTimes(17, 21) },
] as const;
