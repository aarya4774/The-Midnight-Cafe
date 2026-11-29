import { describe, it, expect } from 'vitest';
import {
  computeUpdatedStreak,
  daysBetweenDates,
  formatDurationCompact,
  getDailyPromptForDate,
} from '../src/lib/streaks';

describe('Daily Streaks & Time Utilities', () => {
  it('selects deterministic shared prompt for the same date', () => {
    const a = getDailyPromptForDate('2026-11-29');
    const b = getDailyPromptForDate('2026-11-29');
    expect(a.index).toBe(b.index);
    expect(a.prompt.question).toBe(b.prompt.question);
  });

  it('computes daily streaks across consecutive nights and resets on missed gaps', () => {
    expect(daysBetweenDates('2026-11-28', '2026-11-29')).toBe(1);

    const first = computeUpdatedStreak(0, null, '2026-11-28');
    expect(first).toEqual({ streakCount: 1, lastStreakDate: '2026-11-28', incremented: true });

    const second = computeUpdatedStreak(1, '2026-11-28', '2026-11-29');
    expect(second).toEqual({ streakCount: 2, lastStreakDate: '2026-11-29', incremented: true });

    const sameDay = computeUpdatedStreak(2, '2026-11-29', '2026-11-29');
    expect(sameDay).toEqual({ streakCount: 2, lastStreakDate: '2026-11-29', incremented: false });

    const broken = computeUpdatedStreak(5, '2026-11-20', '2026-11-29');
    expect(broken).toEqual({ streakCount: 1, lastStreakDate: '2026-11-29', incremented: true });
  });

  it('formats shared window time duration', () => {
    expect(formatDurationCompact(45)).toBe('45s');
    expect(formatDurationCompact(125)).toBe('2m 05s');
  });
});
