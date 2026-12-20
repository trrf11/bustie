/**
 * Parse a timestamp from SQLite as UTC.
 *
 * SQLite's datetime('now') yields UTC without a zone marker ("2026-12-20 22:02:58").
 * `new Date()` would read that as local time, which is an hour or two off with
 * TZ=Europe/Amsterdam. ISO strings that already carry a zone are parsed as-is.
 * Returns NaN for unparseable input.
 */
export function parseSqliteUtc(value: string): number {
  const bare = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2}(?:\.\d+)?)$/.exec(value.trim());
  if (bare) return Date.parse(`${bare[1]}T${bare[2]}Z`);
  return Date.parse(value);
}
