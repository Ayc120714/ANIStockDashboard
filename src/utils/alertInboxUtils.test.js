import fs from 'fs';
import path from 'path';
import {
  HOT_ALERT_RETENTION_DAYS,
  LIVE_TA_BREAKOUT_TYPES,
  ML_ALERT_MIN_SCORE,
  isEnabledLiveMlSetup,
  isInboxItemRead,
  isMlHighConvictionAlert,
  isTaBreakoutAlert,
  isVwapCrossAlert,
  mlScoreFromAlert,
  normalizeLiveAdvisorRows,
  relatedInboxReadKeys,
} from './alertInboxUtils';

function hoursAgoIso(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

describe('live inbox ML alert policy', () => {
  it('keeps only last 3 days of ML setups scoring at least 0.70 and drops VWAP', () => {
    expect(HOT_ALERT_RETENTION_DAYS).toBe(3);
    expect(ML_ALERT_MIN_SCORE).toBe(0.7);
    expect(isVwapCrossAlert({ alert_type: 'vwap_cross_above' })).toBe(true);

    const kept = normalizeLiveAdvisorRows([
      { id: 1, symbol: 'HAL', alert_type: 'weekly_cross_up_high', timestamp: hoursAgoIso(8), ml_score: 0.81, source: 'ml_setup' },
      { id: 5, symbol: 'VARROC', alert_type: 'weekly_cross_up_low', timestamp: hoursAgoIso(2), ml_score: 0.74, source: 'ml_setup' },
      { id: 2, symbol: 'TCS', alert_type: 'vwap_cross_below', timestamp: hoursAgoIso(1), ml_score: 0.99, source: 'ml_setup' },
      { id: 3, symbol: 'INFY', alert_type: 'unusual_volume', timestamp: hoursAgoIso(2), ml_score: 0.55, source: 'ml_setup' },
      { id: 4, symbol: 'SBIN', alert_type: 'renko_smart_long', timestamp: hoursAgoIso(24 * 5), ml_score: 0.92, source: 'ml_setup' },
    ]);
    expect(kept.map((row) => row.id)).toEqual(['5', '1']);
    expect(isMlHighConvictionAlert({ alert_type: 'renko_smart_long', ml_score: 74 })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'unusual_volume', ml_score: 0.8, vol_ratio: 2.1 })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'weekly_cross_up_low', ml_score: 0.8 })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'weekly_cross_up_mid', ml_score: 0.8 })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'macd_bull', ml_score: 74 })).toBe(false);
  });

  it('treats live and weekly copies of the same id as read together', () => {
    const keys = new Set(relatedInboxReadKeys({ source: 'live', id: 91 }));
    expect(isInboxItemRead({ source: 'weekly_cross', id: 91 }, keys)).toBe(true);
    expect(isInboxItemRead({ source: 'live', id: 92 }, keys)).toBe(false);
  });

  it('keeps prev-day R1 EMA-stack alerts on the live inbox without ML score', () => {
    expect(isMlHighConvictionAlert({ alert_type: 'pdr1_cross_1m', source: 'ml_setup' })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'pdr1_cross_1m', source: 'demo' })).toBe(false);
    expect(isMlHighConvictionAlert({ alert_type: 'cup60_1d', source: 'live' })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'ta_breakout_bullish', source: 'live', ml_score: 0.82 })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'ta_breakout_bearish', source: 'live', ml_score: 0.5 })).toBe(false);
    expect(isMlHighConvictionAlert({ alert_type: 'compression_breakout', source: 'live', ml_score: 0.74 })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'stage_analysis_pullback', source: 'live' })).toBe(false);
    const kept = normalizeLiveAdvisorRows([
      { id: 9, symbol: 'TCS', alert_type: 'pdr1_cross_1m', timestamp: hoursAgoIso(1), source: 'ml_setup' },
      { id: 10, symbol: 'INFY', alert_type: 'macd_bull', timestamp: hoursAgoIso(1), ml_score: 0.9, source: 'ml_setup' },
    ]);
    expect(kept.map(r => r.symbol)).toEqual(['TCS']);
  });
});

describe('MTF TA breakout live inbox gate', () => {
  it('recognizes bullish and bearish TA breakout types, including case and whitespace', () => {
    expect(LIVE_TA_BREAKOUT_TYPES).toEqual(['ta_breakout_bullish', 'ta_breakout_bearish']);
    expect(isTaBreakoutAlert({ alert_type: 'ta_breakout_bullish' })).toBe(true);
    expect(isTaBreakoutAlert({ alert_type: 'ta_breakout_bearish' })).toBe(true);
    expect(isTaBreakoutAlert({ alert_type: ' TA_BREAKOUT_BULLISH ' })).toBe(true);
    expect(isTaBreakoutAlert({ alert_type: 'compression_breakout' })).toBe(false);
    expect(isTaBreakoutAlert({ alert_type: 'ta_breakout' })).toBe(false);
    expect(isTaBreakoutAlert({})).toBe(false);
  });

  it('treats TA breakouts as enabled live setups even when the score is missing', () => {
    expect(isEnabledLiveMlSetup({ alert_type: 'ta_breakout_bullish' })).toBe(true);
    expect(isEnabledLiveMlSetup({ alert_type: 'ta_breakout_bearish', ml_score: 0.4 })).toBe(true);
  });

  it('requires probability >= 0.70 and does not treat missing scores like PDR1/cup60', () => {
    expect(isMlHighConvictionAlert({ alert_type: 'ta_breakout_bullish', source: 'live', ml_score: 0.7 })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'ta_breakout_bearish', source: 'live', ml_score: 70 })).toBe(true);
    expect(isMlHighConvictionAlert({
      alert_type: 'ta_breakout_bullish',
      source: 'live',
      signal_detail: { ml_score: 0.81 },
    })).toBe(true);
    expect(isMlHighConvictionAlert({ alert_type: 'ta_breakout_bullish', source: 'live', ml_score: 0.69 })).toBe(false);
    expect(isMlHighConvictionAlert({ alert_type: 'ta_breakout_bearish', source: 'live' })).toBe(false);
    expect(isMlHighConvictionAlert({ alert_type: 'ta_breakout_bullish', source: 'demo', ml_score: 0.99 })).toBe(false);
    expect(mlScoreFromAlert({ ml_score: 82 })).toBeCloseTo(0.82);
  });

  it('shows high-conviction TA breakouts in the live inbox and drops weak or stale rows', () => {
    const kept = normalizeLiveAdvisorRows([
      { id: 11, symbol: 'RELIANCE', alert_type: 'ta_breakout_bullish', timestamp: hoursAgoIso(1), ml_score: 0.82, source: 'live' },
      { id: 12, symbol: 'TCS', alert_type: 'ta_breakout_bearish', timestamp: hoursAgoIso(2), ml_score: 0.7, source: 'live' },
      { id: 13, symbol: 'INFY', alert_type: 'ta_breakout_bullish', timestamp: hoursAgoIso(1), ml_score: 0.5, source: 'live' },
      { id: 14, symbol: 'SBIN', alert_type: 'ta_breakout_bearish', timestamp: hoursAgoIso(1), source: 'live' },
      { id: 15, symbol: 'HAL', alert_type: 'ta_breakout_bullish', timestamp: hoursAgoIso(24 * 5), ml_score: 0.95, source: 'live' },
      { id: 16, symbol: 'DEMO', alert_type: 'ta_breakout_bullish', timestamp: hoursAgoIso(1), ml_score: 0.99, source: 'live' },
    ]);
    expect(kept.map((row) => row.symbol)).toEqual(['RELIANCE', 'TCS']);
  });

  it('keeps the mobile inbox helper on the same TA breakout score gate', () => {
    const mobile = fs.readFileSync(
      path.join(__dirname, '../../mobile_isolated/src/core/utils/alertInboxUtils.js'),
      'utf8',
    );
    expect(mobile).toMatch(/LIVE_TA_BREAKOUT_TYPES = Object\.freeze\(\[\s*'ta_breakout_bullish',\s*'ta_breakout_bearish',/);
    expect(mobile).toMatch(/if \(isTaBreakoutAlert\(row\)\) \{\s*const score = mlScoreFromAlert\(row\);\s*return score != null && score >= ML_ALERT_MIN_SCORE;/);
    expect(mobile).toMatch(/isPdr1CrossAlert\(row\) \|\| isCup60Alert\(row\) \|\| isStructure5mAlert\(row\) \|\| isTaBreakoutAlert\(row\)/);
  });
});
