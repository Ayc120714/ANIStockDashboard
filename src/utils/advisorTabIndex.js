/**
 * Map ?advisorTab= query / deep-link keys to Financial Advisor tab index.
 * Keep in sync with MUI <Tabs> order on FinancialAdvisorPage.
 * 10 = Daily X DEMA5, 11 = Weekly X WEMA5.
 */
export function resolveAdvisorTabIndex(advisorTab) {
  const key = String(advisorTab || '').trim().toLowerCase();
  if (!key) return 0;
  if (key === 'signals' || key === 'sig' || key === 'alerts') return 0;
  if (key === 'renko' || key === 'renko_smart' || key === 'renkosmart') return 1;
  if (key === 'trend' || key === 'reversal' || key === 'trend_reversal') return 2;
  if (key === 'chart' || key === 'fundamental') return 3;
  if (key === 'analysis' || key === 'ai') return 4;
  if (key === 'portfolio') return 5;
  if (
    key === 'hot' ||
    key === 'hot_subsectors' ||
    key === 'hotsubsectors' ||
    key === 'subsectors'
  ) {
    return 6;
  }
  if (key === 'ml' || key === 'ml_setups' || key === 'mlsetups' || key === 'live_ml') {
    return 7;
  }
  if (
    key === 'stage'
    || key === 'entry'
    || key === 'stage_entry'
    || key === 'weinstein'
    || key === 'minervini'
    || key === 'ffip'
    || key === 'stage_analysis'
  ) {
    return 8;
  }
  if (
    key === 'compression'
    || key === 'breakout'
    || key === 'vcp'
    || key === 'compression_breakout'
    || key === 'retest'
  ) {
    return 9;
  }
  if (
    key === 'daily'
    || key === 'daily_x'
    || key === 'dema5'
    || key === 'x_dema5'
    || key === 'daily_dema5'
  ) {
    return 10;
  }
  if (
    key === 'weekly'
    || key === 'weekly_x'
    || key === 'wema5'
    || key === 'x_wema5'
    || key === 'weekly_wema5'
  ) {
    return 11;
  }
  const n = Number(key);
  return Number.isFinite(n) && n >= 0 && n <= 11 ? n : 0;
}
