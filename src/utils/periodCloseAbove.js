/** Client filters for the weekly / monthly close-above audit. */

const CLOSE_STATES = new Set(['up', 'side', 'turn']);

export function normalizePeriodTimeframe(raw) {
  return String(raw || '').trim().toLowerCase() === 'monthly' ? 'monthly' : 'weekly';
}

/** State of the rightmost column. UP / SIDE / TURN match that column only. */
export function latestColumnState(row) {
  const periods = Array.isArray(row?.periods) ? row.periods : [];
  if (periods.length) {
    const state = periods[periods.length - 1]?.state;
    return CLOSE_STATES.has(state) ? state : null;
  }
  return CLOSE_STATES.has(row?.latest_state) ? row.latest_state : null;
}

export function filterPeriodCloseRows(rows, { state = 'all', query = '', bucket = 'all' } = {}) {
  const wanted = String(state || 'all').toLowerCase();
  const cap = String(bucket || 'all').toLowerCase();
  const q = String(query || '').trim().toLowerCase();
  return (Array.isArray(rows) ? rows : []).filter((row) => {
    if (CLOSE_STATES.has(wanted) && latestColumnState(row) !== wanted) return false;
    if (cap !== 'all' && String(row?.market_cap_bucket || '') !== cap) return false;
    if (q && !String(row?.symbol || '').toLowerCase().includes(q)) return false;
    return true;
  });
}

export function periodArrowTitle(period) {
  if (!period || period.state == null) return 'No close to compare';
  const pct = period.pct == null ? '' : ` (${Number(period.pct) > 0 ? '+' : ''}${Number(period.pct).toFixed(2)}%)`;
  if (period.state === 'up') return `Upside, closed more than 1% above previous close${pct}`;
  if (period.state === 'turn') return `Downside, closed more than 1% below previous close${pct}`;
  return `Sideways, close within 1% of previous close${pct}`;
}
