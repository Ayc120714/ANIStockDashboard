/** Client filters for the weekly / monthly close-above audit. */

export function normalizePeriodTimeframe(raw) {
  return String(raw || '').trim().toLowerCase() === 'monthly' ? 'monthly' : 'weekly';
}

export function filterPeriodCloseRows(rows, { state = 'all', query = '', bucket = 'all' } = {}) {
  const wanted = String(state || 'all').toLowerCase();
  const cap = String(bucket || 'all').toLowerCase();
  const q = String(query || '').trim().toLowerCase();
  return (Array.isArray(rows) ? rows : []).filter((row) => {
    if (wanted === 'up' && row?.latest_state !== 'up') return false;
    if (wanted === 'side' && row?.latest_state !== 'side') return false;
    if (wanted === 'turn' && !row?.turned) return false;
    if (cap !== 'all' && String(row?.market_cap_bucket || '') !== cap) return false;
    if (q && !String(row?.symbol || '').toLowerCase().includes(q)) return false;
    return true;
  });
}

export function periodCloseInsights(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const sectors = {};
  let up = 0;
  let side = 0;
  let turn = 0;
  list.forEach((row) => {
    if (row?.latest_state === 'up') {
      up += 1;
      const name = String(row.sector || 'Unknown');
      sectors[name] = (sectors[name] || 0) + 1;
    } else if (row?.latest_state === 'side') {
      side += 1;
    }
    if (row?.turned) turn += 1;
  });
  const topSectors = Object.entries(sectors)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([sector, count]) => ({ sector, count }));
  return { all: list.length, up, side, turn, topSectors };
}

export function periodArrowTitle(period) {
  if (!period || period.state == null) return 'No close to compare';
  const pct = period.pct == null ? '' : ` (${Number(period.pct) > 0 ? '+' : ''}${Number(period.pct).toFixed(2)}%)`;
  if (period.state === 'up') return `Closed above previous close${pct}`;
  return `Did not close above previous close${pct}`;
}
