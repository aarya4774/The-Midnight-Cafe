import { DAILY_PROMPTS, type DailyPromptSet } from '../data/catalog';

/**
 * Returns local calendar date in YYYY-MM-DD format.
 */
export function getTodayDateString(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes deterministic prompt index for a YYYY-MM-DD date string.
 */
export function getDailyPromptForDate(dateStr: string): { index: number; prompt: DailyPromptSet } {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  const dayNumber = Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
  const index = Math.abs(dayNumber) % DAILY_PROMPTS.length;
  return { index, prompt: DAILY_PROMPTS[index] };
}

/**
 * Calculates days difference between two YYYY-MM-DD strings (b - a).
 */
export function daysBetweenDates(earlierDate: string, laterDate: string): number {
  const [y1, m1, d1] = earlierDate.split('-').map(Number);
  const [y2, m2, d2] = laterDate.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

/**
 * Computes updated streak when both members complete today's daily moment.
 */
export function computeUpdatedStreak(
  currentStreak: number,
  lastStreakDate: string | null,
  completedDate: string
): { streakCount: number; lastStreakDate: string; incremented: boolean } {
  if (!lastStreakDate) {
    return { streakCount: 1, lastStreakDate: completedDate, incremented: true };
  }
  const diff = daysBetweenDates(lastStreakDate, completedDate);
  if (diff === 0) {
    return { streakCount: Math.max(1, currentStreak), lastStreakDate, incremented: false };
  }
  if (diff === 1) {
    return { streakCount: currentStreak + 1, lastStreakDate: completedDate, incremented: true };
  }
  // Streak was broken on an earlier gap
  return { streakCount: 1, lastStreakDate: completedDate, incremented: true };
}

/**
 * Formats a city's current time for the shared window seating indicator.
 */
export function formatTimeInTimezone(timezone: string, date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'UTC',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }
}

export function formatDurationCompact(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
