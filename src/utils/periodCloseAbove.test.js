import { filterPeriodCloseRows, normalizePeriodTimeframe, periodArrowTitle, periodCloseInsights } from './periodCloseAbove';

const ROWS = [
  { symbol: 'ETERNAL', sector: 'IT', latest_state: 'up', turned: false, market_cap_bucket: 'large', ts: 9 },
  { symbol: 'TITAN', sector: 'Consumption', latest_state: 'up', turned: true, market_cap_bucket: 'large', ts: 7 },
  { symbol: 'BAJFINANCE', sector: 'Financial Services', latest_state: 'side', turned: false, market_cap_bucket: 'large', ts: 7 },
  { symbol: 'CARBORUNIV', sector: 'Manufacturing', latest_state: 'side', turned: true, market_cap_bucket: 'small', ts: 7 },
];

describe('periodCloseAbove', () => {
  it('keeps weekly and monthly as the only timeframes', () => {
    expect(normalizePeriodTimeframe('monthly')).toBe('monthly');
    expect(normalizePeriodTimeframe('WEEKLY')).toBe('weekly');
    expect(normalizePeriodTimeframe('')).toBe('weekly');
  });

  it('filters the closed-above list, sideways names, and turns', () => {
    expect(filterPeriodCloseRows(ROWS, { state: 'up' }).map((row) => row.symbol)).toEqual(['ETERNAL', 'TITAN']);
    expect(filterPeriodCloseRows(ROWS, { state: 'side' }).map((row) => row.symbol)).toEqual(['BAJFINANCE', 'CARBORUNIV']);
    expect(filterPeriodCloseRows(ROWS, { state: 'turn' }).map((row) => row.symbol)).toEqual(['TITAN', 'CARBORUNIV']);
    expect(filterPeriodCloseRows(ROWS, { state: 'up', query: 'tit', bucket: 'large' }).map((row) => row.symbol)).toEqual(['TITAN']);
    expect(filterPeriodCloseRows(ROWS, { bucket: 'small' }).map((row) => row.symbol)).toEqual(['CARBORUNIV']);
  });

  it('summarises how many names closed above and which sectors lead', () => {
    const insights = periodCloseInsights(ROWS);
    expect(insights).toMatchObject({ all: 4, up: 2, side: 2, turn: 2 });
    expect(insights.topSectors.map((item) => item.sector)).toEqual(['Consumption', 'IT']);
  });

  it('describes each period arrow from that week or month close', () => {
    expect(periodArrowTitle({ state: 'up', pct: 2.5 })).toBe('Closed above previous close (+2.50%)');
    expect(periodArrowTitle({ state: 'side', pct: -1 })).toBe('Did not close above previous close (-1.00%)');
    expect(periodArrowTitle({ state: null })).toBe('No close to compare');
  });
});
