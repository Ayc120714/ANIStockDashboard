import { filterPeriodCloseRows, latestColumnState, normalizePeriodTimeframe, periodArrowTitle } from './periodCloseAbove';

const ROWS = [
  { symbol: 'ETERNAL', sector: 'IT', latest_state: 'up', market_cap_bucket: 'large', ts: 9 },
  { symbol: 'TITAN', sector: 'Consumption', latest_state: 'up', market_cap_bucket: 'large', ts: 7 },
  { symbol: 'BAJFINANCE', sector: 'Financial Services', latest_state: 'side', market_cap_bucket: 'large', ts: 7 },
  { symbol: 'CARBORUNIV', sector: 'Manufacturing', latest_state: 'turn', market_cap_bucket: 'small', ts: 7 },
];

describe('periodCloseAbove', () => {
  it('keeps weekly and monthly as the only timeframes', () => {
    expect(normalizePeriodTimeframe('monthly')).toBe('monthly');
    expect(normalizePeriodTimeframe('WEEKLY')).toBe('weekly');
    expect(normalizePeriodTimeframe('')).toBe('weekly');
  });

  it('filters upside, sideways, and downside names', () => {
    expect(filterPeriodCloseRows(ROWS, { state: 'up' }).map((row) => row.symbol)).toEqual(['ETERNAL', 'TITAN']);
    expect(filterPeriodCloseRows(ROWS, { state: 'side' }).map((row) => row.symbol)).toEqual(['BAJFINANCE']);
    expect(filterPeriodCloseRows(ROWS, { state: 'turn' }).map((row) => row.symbol)).toEqual(['CARBORUNIV']);
    expect(filterPeriodCloseRows(ROWS, { state: 'up', query: 'tit', bucket: 'large' }).map((row) => row.symbol)).toEqual(['TITAN']);
    expect(filterPeriodCloseRows(ROWS, { bucket: 'small' }).map((row) => row.symbol)).toEqual(['CARBORUNIV']);
  });

  it('matches UP, SIDE, and TURN to the latest column when an older close disagrees', () => {
    const mixed = [
      {
        symbol: 'SOMANY',
        latest_state: 'up',
        market_cap_bucket: 'small',
        periods: [
          { key: '2026-11', state: 'up' },
          { key: '2026-12', state: 'turn', partial: true },
        ],
      },
      {
        symbol: 'CUPID',
        latest_state: 'turn',
        market_cap_bucket: 'small',
        periods: [
          { key: '2026-11', state: 'turn' },
          { key: '2026-12', state: 'up', partial: true },
        ],
      },
      {
        symbol: 'SIDECO',
        latest_state: 'up',
        market_cap_bucket: 'mid',
        periods: [
          { key: '2026-11', state: 'up' },
          { key: '2026-12', state: 'side', partial: true },
        ],
      },
    ];
    expect(latestColumnState(mixed[0])).toBe('turn');
    expect(filterPeriodCloseRows(mixed, { state: 'up' }).map((row) => row.symbol)).toEqual(['CUPID']);
    expect(filterPeriodCloseRows(mixed, { state: 'side' }).map((row) => row.symbol)).toEqual(['SIDECO']);
    expect(filterPeriodCloseRows(mixed, { state: 'turn' }).map((row) => row.symbol)).toEqual(['SOMANY']);
    expect(filterPeriodCloseRows(mixed, { state: 'up', bucket: 'mid' })).toEqual([]);
    const blankLatest = {
      symbol: 'DSSL',
      latest_state: 'turn',
      periods: [
        { key: '2026-11', state: 'turn' },
        { key: '2026-12', state: null, partial: true },
      ],
    };
    expect(latestColumnState(blankLatest)).toBeNull();
    expect(filterPeriodCloseRows([blankLatest], { state: 'turn' })).toEqual([]);
    expect(filterPeriodCloseRows([blankLatest], { state: 'all' }).map((row) => row.symbol)).toEqual(['DSSL']);
  });

  it('describes each period arrow from that week or month close', () => {
    expect(periodArrowTitle({ state: 'up', pct: 2.5 })).toBe('Upside, closed more than 1% above previous close (+2.50%)');
    expect(periodArrowTitle({ state: 'turn', pct: -1.5 })).toBe('Downside, closed more than 1% below previous close (-1.50%)');
    expect(periodArrowTitle({ state: 'side', pct: 0.66 })).toBe('Sideways, close within 1% of previous close (+0.66%)');
    expect(periodArrowTitle({ state: null })).toBe('No close to compare');
  });
});
