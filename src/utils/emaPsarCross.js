/** Chartink Daily / Weekly X-EMA5 tabs. Keep clause text aligned with x_ema_psar_screener.rules_for. */

export const EMA_PSAR_SCANS = {
  daily: {
    id: 'daily',
    tab: 10,
    scanId: 'DAILY_X_DEMA5_GT_DEMA21_X_PSAR',
    label: 'Daily X DEMA5',
    checkName: 'Daily_Check',
  },
  weekly: {
    id: 'weekly',
    tab: 11,
    scanId: 'WEEKLY_X_WEMA5_GT_WEMA21_X_PSAR',
    label: 'Weekly X WEMA5',
    checkName: 'Weekly_Check',
  },
};

export function ema5TriggerLabel(trigger) {
  if (trigger === 'cross') return 'Crossed EMA5';
  if (trigger === 'prior_cross') return 'Prior EMA5 cross';
  if (trigger === 'above') return 'Above EMA5';
  return '—';
}

export function formatEmaPsarRules(rules) {
  const all = Array.isArray(rules?.all) ? rules.all : [];
  const any = Array.isArray(rules?.any) ? rules.any : [];
  return { all, any, scanId: rules?.scan_id || '' };
}
