import { describe, expect, it } from 'vitest';
import { buildZeroFilledDailySeries } from '../../src/modules/analytics/analytics.service.js';

describe('buildZeroFilledDailySeries', () => {
  it('fills missing UTC days with 0 and preserves actual counts', () => {
    const fixedNow = new Date('2026-12-17T15:00:00.000Z');
    const { series } = buildZeroFilledDailySeries(
      7,
      [
        { date: '2026-12-12', clicks: 4 },
        { date: '2026-12-17', clicks: 9 },
      ],
      fixedNow,
    );

    expect(series).toEqual([
      { date: '2026-12-11', clicks: 0 },
      { date: '2026-12-12', clicks: 4 },
      { date: '2026-12-13', clicks: 0 },
      { date: '2026-12-14', clicks: 0 },
      { date: '2026-12-15', clicks: 0 },
      { date: '2026-12-16', clicks: 0 },
      { date: '2026-12-17', clicks: 9 },
    ]);
  });
});
