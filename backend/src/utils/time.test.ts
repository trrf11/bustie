import { describe, it, expect } from 'vitest';
import { parseSqliteUtc } from './time';

describe('parseSqliteUtc', () => {
  it('reads bare SQLite datetimes as UTC', () => {
    expect(parseSqliteUtc('2026-12-20 22:02:58')).toBe(Date.UTC(2026, 11, 20, 22, 2, 58));
    expect(parseSqliteUtc('2026-12-20T22:02:58.250')).toBe(Date.UTC(2026, 11, 20, 22, 2, 58, 250));
  });

  it('keeps explicit zones as given', () => {
    expect(parseSqliteUtc('2026-12-20T22:02:58.000Z')).toBe(Date.UTC(2026, 11, 20, 22, 2, 58));
    expect(parseSqliteUtc('2026-12-20T23:02:58+01:00')).toBe(Date.UTC(2026, 11, 20, 22, 2, 58));
  });

  it('returns NaN for garbage', () => {
    expect(parseSqliteUtc('not a date')).toBeNaN();
  });
});
