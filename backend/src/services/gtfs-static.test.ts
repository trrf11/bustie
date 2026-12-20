import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  RouteData,
  pickNewestRouteData,
  loadRouteData,
  getRouteData,
  isKnownRouteId,
  isKnownTripId,
} from './gtfs-static';

function makeRouteData(opts: {
  routeId: string;
  gtfsLastModified: string;
  extractedAt?: string;
}): RouteData {
  return {
    metadata: {
      extractedAt: opts.extractedAt ?? '2026-01-01T00:00:00.000Z',
      gtfsLastModified: opts.gtfsLastModified,
      gtfsEtag: `"${opts.routeId}"`,
    },
    routeIds: [opts.routeId],
    tripIds: [`trip-${opts.routeId}`],
    shapes: {},
    tripShapeMap: {},
    tripDirectionMap: {},
    stops: { route: { direction1: [], direction2: [] } },
  };
}

const FEB = 'Thu, 19 Feb 2026 03:24:32 GMT';
const DEC = 'Sun, 20 Dec 2026 20:31:56 GMT';

describe('pickNewestRouteData', () => {
  it('picks the candidate from the newest GTFS feed', () => {
    const old = { id: 'old', data: makeRouteData({ routeId: 'a', gtfsLastModified: FEB }) };
    const fresh = { id: 'fresh', data: makeRouteData({ routeId: 'b', gtfsLastModified: DEC }) };
    expect(pickNewestRouteData([old, fresh])?.id).toBe('fresh');
    expect(pickNewestRouteData([fresh, old])?.id).toBe('fresh');
  });

  it('breaks feed ties by extraction time, then by order', () => {
    const early = {
      id: 'early',
      data: makeRouteData({ routeId: 'a', gtfsLastModified: DEC, extractedAt: '2026-12-20T21:00:00Z' }),
    };
    const late = {
      id: 'late',
      data: makeRouteData({ routeId: 'a', gtfsLastModified: DEC, extractedAt: '2026-12-20T22:00:00Z' }),
    };
    expect(pickNewestRouteData([early, late])?.id).toBe('late');
    expect(pickNewestRouteData([early, { ...early, id: 'second' }])?.id).toBe('early');
  });

  it('returns null when there are no candidates', () => {
    expect(pickNewestRouteData([])).toBeNull();
  });
});

describe('loadRouteData', () => {
  let dir: string;
  let persisted: string;
  let bundled: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'route-data-'));
    persisted = join(dir, 'persisted.json');
    bundled = join(dir, 'bundled.json');
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('prefers the persisted volume copy when it is newer than the bundled one', async () => {
    writeFileSync(persisted, JSON.stringify(makeRouteData({ routeId: 'vol', gtfsLastModified: DEC })));
    writeFileSync(bundled, JSON.stringify(makeRouteData({ routeId: 'git', gtfsLastModified: FEB })));

    await loadRouteData([persisted, bundled]);

    expect(getRouteData()?.routeIds).toEqual(['vol']);
    expect(isKnownRouteId('vol')).toBe(true);
    expect(isKnownRouteId('git')).toBe(false);
    expect(isKnownTripId('trip-vol')).toBe(true);
  });

  it('prefers the bundled copy when a redeploy ships newer data than the volume', async () => {
    writeFileSync(persisted, JSON.stringify(makeRouteData({ routeId: 'vol', gtfsLastModified: FEB })));
    writeFileSync(bundled, JSON.stringify(makeRouteData({ routeId: 'git', gtfsLastModified: DEC })));

    await loadRouteData([persisted, bundled]);

    expect(getRouteData()?.routeIds).toEqual(['git']);
  });

  it('falls back to the bundled copy when the volume copy is missing or corrupt', async () => {
    writeFileSync(bundled, JSON.stringify(makeRouteData({ routeId: 'git', gtfsLastModified: FEB })));

    await loadRouteData([persisted, bundled]);
    expect(getRouteData()?.routeIds).toEqual(['git']);

    writeFileSync(persisted, '{ not json');
    await loadRouteData([persisted, bundled]);
    expect(getRouteData()?.routeIds).toEqual(['git']);
  });
});
