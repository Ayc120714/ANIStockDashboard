import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  TextField,
  Typography,
} from '@mui/material';
import Pagination from '@mui/material/Pagination';
import { FaSort, FaSortDown, FaSortUp } from 'react-icons/fa';
import { MdRefresh } from 'react-icons/md';
import { TableSection, TableWrapper, Table } from './SectorOutlook.styles';
import { fetchEmaPsarCross } from '../api/advisor';
import { SymbolWithTradingView, symbolCellTdStyle } from '../components/TradingViewLink';
import { LIVE_PAGE_CACHE_KEYS } from '../utils/livePageCacheKeys';
import { readPageCache, writePageCache } from '../utils/pageDataCache';
import { EMA_PSAR_SCANS, ema5TriggerLabel, formatEmaPsarRules } from '../utils/emaPsarCross';

const compact = { fontSize: 12, padding: '4px 6px', whiteSpace: 'nowrap' };
const PAGE_SIZE = 20;

const COLS = [
  { key: 'symbol', label: 'Symbol' },
  { key: 'sector', label: 'Sector' },
  { key: 'close', label: 'Close', numeric: true },
  { key: 'ema5', label: 'EMA5', numeric: true },
  { key: 'ema21', label: 'EMA21', numeric: true },
  { key: 'ema200', label: 'EMA200', numeric: true },
  { key: 'psar', label: 'PSAR', numeric: true },
  { key: 'volume_ratio', label: 'Vol/EMA20', numeric: true },
  { key: 'rs_now', label: 'RS', numeric: true },
  { key: 'market_cap_cr', label: 'MCap Cr', numeric: true },
  { key: 'ema5_trigger', label: 'EMA5' },
];

const fmtPx = (v) => {
  if (v == null || Number.isNaN(Number(v))) return '—';
  return `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const fmtNum = (v, d = 2) => {
  if (v == null || Number.isNaN(Number(v))) return '—';
  return Number(v).toFixed(d);
};

function EmaPsarCrossTab({ timeframe = 'daily' }) {
  const scan = EMA_PSAR_SCANS[timeframe] || EMA_PSAR_SCANS.daily;
  const [rows, setRows] = useState([]);
  const [rules, setRules] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [warning, setWarning] = useState(null);
  const [asOf, setAsOf] = useState(null);
  const [scanned, setScanned] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'volume_ratio', ascending: false });

  const load = useCallback(async ({ refresh = false } = {}) => {
    const cacheKey = LIVE_PAGE_CACHE_KEYS.emaPsarCross(scan.id);
    if (!refresh) {
      const cached = readPageCache(cacheKey);
      if (cached?.data && Array.isArray(cached.data.rows)) {
        setRows(cached.data.rows);
        setRules(cached.data.rules || null);
        setScanned(cached.data.scanned || 0);
        setLoading(false);
      } else {
        setLoading(true);
      }
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await fetchEmaPsarCross({
        timeframe: scan.id,
        limit: 300,
        symbol_limit: 800,
        refresh,
        cache_ttl_sec: 180,
      });
      const data = Array.isArray(res?.data) ? res.data : [];
      const nextRules = res?.rules || null;
      writePageCache(cacheKey, { rows: data, rules: nextRules, scanned: res?.scanned || 0 });
      setRows(data);
      setRules(nextRules);
      setScanned(res?.scanned || 0);
      setWarning(res?.warning || null);
      setAsOf(res?.as_of || null);
      setPage(1);
    } catch (e) {
      setError(e?.message || `Failed to load ${scan.label}.`);
    } finally {
      setLoading(false);
    }
  }, [scan.id, scan.label]);

  useEffect(() => {
    load({ refresh: false });
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? rows.filter((r) => `${r.symbol || ''} ${r.sector || ''}`.toLowerCase().includes(q))
      : rows;
    const { key, ascending } = sortConfig;
    const mul = ascending ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a?.[key];
      const bv = b?.[key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * mul;
      return String(av).localeCompare(String(bv)) * mul;
    });
  }, [rows, search, sortConfig]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const ruleView = formatEmaPsarRules(rules);

  const requestSort = (key) => {
    setSortConfig((prev) => (
      prev.key === key ? { key, ascending: !prev.ascending } : { key, ascending: false }
    ));
  };

  const sortIcon = (key) => {
    if (sortConfig.key !== key) return <FaSort style={{ opacity: 0.35 }} />;
    return sortConfig.ascending ? <FaSortUp /> : <FaSortDown />;
  };

  return (
    <TableSection>
      <Box mb={1.5}>
        <Typography variant="h6" sx={{ color: '#1565c0', fontWeight: 700, mb: 0.5 }}>
          {scan.label}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {scan.scanId}
          {asOf ? ` · as of ${String(asOf).replace('T', ' ').slice(0, 19)} IST` : ''}
          {scanned ? ` · scanned ${scanned}` : ''}
          {` · ${filtered.length} matches`}
        </Typography>
        <Alert severity="info" sx={{ py: 0.5, mb: 1.5, fontSize: 12 }}>
          <div>
            All of: {(ruleView.all.length ? ruleView.all : [`${scan.checkName} is the advisor RS cross above 0`]).join(' · ')}
          </div>
          {ruleView.any.length ? (
            <div>Any one: {ruleView.any.join(' · ')}</div>
          ) : null}
        </Alert>
        {warning ? <Alert severity="warning" sx={{ py: 0.5, mb: 1 }}>{warning}</Alert> : null}
      </Box>

      <Box display="flex" flexWrap="wrap" gap={1.5} alignItems="center" mb={1.5}>
        <TextField
          size="small"
          label="Search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          sx={{ minWidth: 180 }}
        />
        <Button
          size="small"
          variant="outlined"
          startIcon={<MdRefresh />}
          onClick={() => load({ refresh: true })}
          disabled={loading}
          sx={{ textTransform: 'none' }}
        >
          Refresh
        </Button>
        {loading ? <CircularProgress size={22} /> : null}
      </Box>

      {error ? <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert> : null}

      <TableWrapper>
        <Table>
          <thead>
            <tr>
              {COLS.map((c) => (
                <th
                  key={c.key}
                  style={{ ...compact, cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => requestSort(c.key)}
                >
                  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                    {c.label}
                    {sortIcon(c.key)}
                  </Box>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!loading && !pageRows.length ? (
              <tr>
                <td colSpan={COLS.length} style={{ ...compact, textAlign: 'center', padding: 24, color: '#78909c' }}>
                  No names pass this scan right now. Volume must be more than 1.2× its {scan.id === 'weekly' ? '20-week' : '20-day'} EMA, and PSAR plus the RS check must both cross on this bar.
                </td>
              </tr>
            ) : null}
            {pageRows.map((row) => (
              <tr key={`${scan.id}-${row.symbol}`}>
                <td style={{ ...compact, ...symbolCellTdStyle }}>
                  <SymbolWithTradingView symbol={row.symbol} />
                </td>
                <td style={compact}>{row.sector || '—'}</td>
                <td style={compact}>{fmtPx(row.close)}</td>
                <td style={compact}>{fmtPx(row.ema5)}</td>
                <td style={compact}>{fmtPx(row.ema21)}</td>
                <td style={compact}>{fmtPx(row.ema200)}</td>
                <td style={compact}>{fmtPx(row.psar)}</td>
                <td style={compact}>{fmtNum(row.volume_ratio)}</td>
                <td style={compact}>{row.rs_now != null ? fmtNum(row.rs_now, 3) : '—'}</td>
                <td style={compact}>{fmtNum(row.market_cap_cr, 0)}</td>
                <td style={compact}>{ema5TriggerLabel(row.ema5_trigger)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </TableWrapper>

      {pageCount > 1 ? (
        <Box display="flex" justifyContent="center" mt={2}>
          <Pagination count={pageCount} page={page} onChange={(_, p) => setPage(p)} size="small" />
        </Box>
      ) : null}
    </TableSection>
  );
}

export default EmaPsarCrossTab;
