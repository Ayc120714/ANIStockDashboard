import { resolveAdvisorTabIndex } from './advisorTabIndex';
import { EMA_PSAR_SCANS, ema5TriggerLabel, formatEmaPsarRules } from './emaPsarCross';
import { LIVE_PAGE_CACHE_KEYS } from './livePageCacheKeys';

describe('advisor Daily / Weekly X-EMA5 tabs', () => {
  it('maps the Chartink scan deep-links without moving Compression Breakout', () => {
    expect(resolveAdvisorTabIndex('compression')).toBe(9);
    expect(resolveAdvisorTabIndex('daily')).toBe(EMA_PSAR_SCANS.daily.tab);
    expect(resolveAdvisorTabIndex('daily_x')).toBe(10);
    expect(resolveAdvisorTabIndex('dema5')).toBe(10);
    expect(resolveAdvisorTabIndex('x_dema5')).toBe(10);
    expect(resolveAdvisorTabIndex('weekly')).toBe(EMA_PSAR_SCANS.weekly.tab);
    expect(resolveAdvisorTabIndex('weekly_x')).toBe(11);
    expect(resolveAdvisorTabIndex('wema5')).toBe(11);
    expect(resolveAdvisorTabIndex('x_wema5')).toBe(11);
    expect(resolveAdvisorTabIndex('11')).toBe(11);
  });

  it('labels the EMA5 any-clause that qualified the row', () => {
    expect(ema5TriggerLabel('cross')).toBe('Crossed EMA5');
    expect(ema5TriggerLabel('prior_cross')).toBe('Prior EMA5 cross');
    expect(ema5TriggerLabel('above')).toBe('Above EMA5');
    expect(ema5TriggerLabel('')).toBe('—');
  });

  it('shows Daily_Check and Weekly_Check clauses from the scan payload', () => {
    const view = formatEmaPsarRules({
      scan_id: EMA_PSAR_SCANS.daily.scanId,
      all: ['Daily_Check greater than 0.1 — (close / close 123 candles ago) / (Nifty close / Nifty close 123 candles ago)'],
      any: ['Close crossed above 1 day ago EMA(1 day ago close, 5)'],
    });
    expect(view.scanId).toBe('DAILY_X_DEMA5_GT_DEMA21_X_PSAR');
    expect(view.all[0]).toContain('Daily_Check');
    expect(view.any[0]).toContain('1 day ago EMA');
  });

  it('keeps a distinct page cache per timeframe', () => {
    expect(LIVE_PAGE_CACHE_KEYS.emaPsarCross('daily')).toBe('advisor_x_ema_psar_v3_daily');
    expect(LIVE_PAGE_CACHE_KEYS.emaPsarCross('weekly')).toContain('weekly');
  });
});
