import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import Pagination from '@mui/material/Pagination';
import { MdBarChart, MdFilterList, MdRefresh } from 'react-icons/md';
import { TableSection, TableWrapper, Table } from './SectorOutlook.styles';
import { fetchPeriodCloseAbove } from '../api/advisor';
import { SymbolWithTradingView, symbolCellTdStyle } from '../components/TradingViewLink';
import CopyTradingViewCsvButton from '../components/CopyTradingViewCsvButton';
import { LIVE_PAGE_CACHE_KEYS } from '../utils/livePageCacheKeys';
import { readPageCache, writePageCache } from '../utils/pageDataCache';
import {
  filterPeriodCloseRows,
  normalizePeriodTimeframe,
  periodArrowTitle,
  periodCloseInsights,
} from '../utils/periodCloseAbove';

const PAGE_SIZE = 10;
const NAVY = '#1a3c5e';
const TEAL = '#0e7c86';

const STATE_FILTERS = [
  { id: 'all', label: 'ALL' },
  { id: 'up', label: 'UP' },
  { id: 'side', label: 'SIDE' },
  { id: 'turn', label: 'TURN' },
];

const CAP_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'large', label: 'Large Cap' },
  { id: 'mid', label: 'Mid Cap' },
  { id: 'small', label: 'Small Cap' },
];

function PeriodArrow({ period }) {
  const title = periodArrowTitle(period);
  if (!period || period.state == null) {
    return <span title={title} style={{ color: '#b0bec5' }}>—</span>;
  }
  const up = period.state === 'up';
  return (
    <span title={title} aria-label={title} style={{ display: 'inline-flex', color: up ? '#2e7d32' : '#1565c0' }}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
        {up ? (
          <path d="M4 13 L12 5 M12 5 H7 M12 5 V10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M3 9 H14 M14 9 L10 5 M14 9 L10 13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </span>
  );
}

function PeriodCloseAbovePage({ timeframe: timeframeProp } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const controlled = timeframeProp != null && String(timeframeProp).trim() !== '';
  const timeframe = controlled
    ? normalizePeriodTimeframe(timeframeProp)
    : normalizePeriodTimeframe(searchParams.get('tf'));
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [rules, setRules] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [asOf, setAsOf] = useState(null);
  const [scanned, setScanned] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [bucket, setBucket] = useState('all');
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'ts', ascending: false });

  const load = useCallback(async ({ refresh = false } = {}) => {
    const cacheKey = LIVE_PAGE_CACHE_KEYS.periodCloseAbove(timeframe);
    if (!refresh) {
      const cached = readPageCache(cacheKey);
      if (cached?.data && Array.isArray(cached.data.rows)) {
        setRows(cached.data.rows);
        setColumns(cached.data.columns || []);
        setRules(cached.data.rules || null);
        setScanned(cached.data.scanned || 0);
        setAsOf(cached.data.asOf || null);
        setLoading(false);
      } else {
        setLoading(true);
      }
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await fetchPeriodCloseAbove({ timeframe, refresh });
      const data = Array.isArray(res?.data) ? res.data : [];
      const nextColumns = Array.isArray(res?.columns) ? res.columns : [];
      writePageCache(cacheKey, {
        rows: data,
        columns: nextColumns,
        rules: res?.rules || null,
        scanned: res?.scanned || 0,
        asOf: res?.as_of || null,
      });
      setRows(data);
      setColumns(nextColumns);
      setRules(res?.rules || null);
      setScanned(res?.scanned || 0);
      setAsOf(res?.as_of || null);
      setPage(1);
    } catch (err) {
      setError(err?.message || 'Failed to load the close-above list.');
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    load({ refresh: false });
  }, [load]);

  const filtered = useMemo(() => {
    const list = filterPeriodCloseRows(rows, { state: stateFilter, query: search, bucket });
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
  }, [rows, stateFilter, search, bucket, sortConfig]);

  const insights = useMemo(() => periodCloseInsights(rows), [rows]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const periodName = timeframe === 'monthly' ? 'month' : 'week';

  const setTimeframe = (next) => {
    const tf = normalizePeriodTimeframe(next);
    const params = new URLSearchParams(searchParams);
    params.set('tf', tf);
    setSearchParams(params);
    setPage(1);
  };

  const resetFilters = () => {
    setStateFilter('all');
    setBucket('all');
    setSearch('');
    setPage(1);
  };

  const requestSort = (key) => {
    setSortConfig((prev) => (
      prev.key === key ? { key, ascending: !prev.ascending } : { key, ascending: key === 'symbol' }
    ));
    setPage(1);
  };

  return (
    <TableSection>
      {controlled ? null : (
        <Box
          sx={{
            display: 'flex',
            gap: 3,
            borderBottom: '1px solid #e0e0e0',
            mb: 2,
          }}
        >
          {['weekly', 'monthly'].map((tf) => {
            const active = timeframe === tf;
            return (
              <Button
                key={tf}
                onClick={() => setTimeframe(tf)}
                sx={{
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  fontWeight: 700,
                  fontSize: 14,
                  color: active ? '#1565c0' : '#90a4ae',
                  borderRadius: 0,
                  borderBottom: active ? '3px solid #1565c0' : '3px solid transparent',
                  px: 0.5,
                  pb: 1,
                }}
              >
                {tf}
              </Button>
            );
          })}
        </Box>
      )}

      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {rules?.check || `Every ${periodName}, keep names whose close finished above the previous ${periodName}.`}
        {asOf ? ` As of ${asOf}.` : ''}
        {scanned ? ` Scanned ${scanned}.` : ''}
        {` Showing ${filtered.length}.`}
      </Typography>

      <Box display="flex" flexWrap="wrap" gap={1.25} alignItems="center" mb={1.5}>
        <Button
          size="small"
          variant="outlined"
          aria-label="Reset filters"
          onClick={resetFilters}
          sx={{ minWidth: 40, px: 1, color: NAVY, borderColor: '#cfd8dc' }}
        >
          <MdFilterList size={18} />
        </Button>
        <TextField
          size="small"
          placeholder="Search with Symbol"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          sx={{ minWidth: 200, bgcolor: 'white' }}
        />
        <TextField
          select
          size="small"
          label="Market Cap"
          value={bucket}
          onChange={(e) => { setBucket(e.target.value); setPage(1); }}
          sx={{ minWidth: 150, bgcolor: 'white' }}
        >
          {CAP_OPTIONS.map((opt) => (
            <MenuItem key={opt.id} value={opt.id}>{opt.label}</MenuItem>
          ))}
        </TextField>
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {STATE_FILTERS.map((item) => {
            const active = stateFilter === item.id;
            return (
              <Button
                key={item.id}
                size="small"
                variant={active ? 'contained' : 'outlined'}
                onClick={() => { setStateFilter(item.id); setPage(1); }}
                sx={{
                  minWidth: 64,
                  fontWeight: 700,
                  letterSpacing: 0.4,
                  bgcolor: active ? NAVY : 'white',
                  color: active ? 'white' : NAVY,
                  borderColor: '#cfd8dc',
                  '&:hover': { bgcolor: active ? '#14324e' : '#f5f8fc' },
                }}
              >
                {item.label}
              </Button>
            );
          })}
        </Box>
        <Box sx={{ flex: 1 }} />
        <Button
          size="small"
          variant="contained"
          startIcon={<MdBarChart />}
          onClick={() => setInsightsOpen((open) => !open)}
          sx={{ bgcolor: NAVY, textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: '#14324e' } }}
        >
          INSIGHTS
        </Button>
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
        <CopyTradingViewCsvButton symbols={filtered.map((row) => row.symbol)} disabled={loading} onError={setError} />
        {loading ? <CircularProgress size={22} /> : null}
      </Box>

      {insightsOpen ? (
        <Alert severity="info" sx={{ mb: 1.5 }}>
          <div>
            UP {insights.up} closed above the previous {periodName}. SIDE {insights.side} did not. TURN {insights.turn} changed direction this {periodName}.
          </div>
          <div>{rules?.ts}</div>
          {insights.topSectors.length ? (
            <div>
              Leading sectors among names that closed above:{' '}
              {insights.topSectors.map((item) => `${item.sector} (${item.count})`).join(' · ')}
            </div>
          ) : null}
          {rules?.partial ? <div>{rules.partial}</div> : null}
        </Alert>
      ) : null}

      {error ? <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert> : null}

      <TableWrapper>
        <Table>
          <thead>
            <tr>
              <th>#</th>
              <th onClick={() => requestSort('symbol')}>SYMBOL</th>
              <th onClick={() => requestSort('sector')}>SECTOR</th>
              <th>SUB SECTOR</th>
              <th>MC</th>
              <th onClick={() => requestSort('ts')} title={rules?.ts || 'Trend score'}>TS</th>
              {columns.map((col) => (
                <th key={col.key} title={col.partial ? 'This period is still in progress' : col.label}>
                  {col.label}{col.partial ? '*' : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!loading && !pageRows.length ? (
              <tr>
                <td colSpan={6 + columns.length} style={{ textAlign: 'center', padding: 24, color: '#78909c' }}>
                  No names match this {periodName}ly check. A name is UP when its {periodName} close is above the previous {periodName} close.
                </td>
              </tr>
            ) : null}
            {pageRows.map((row, index) => {
              const byKey = {};
              (row.periods || []).forEach((period) => {
                if (period?.key) byKey[period.key] = period;
              });
              const rank = String((safePage - 1) * PAGE_SIZE + index + 1).padStart(2, '0');
              return (
                <tr key={`${timeframe}-${row.symbol}`}>
                  <td style={{ color: '#90a4ae' }}>{rank}</td>
                  <td style={symbolCellTdStyle({}, 160)}>
                    <SymbolWithTradingView
                      symbol={row.symbol}
                      labelStyle={{ color: TEAL, fontWeight: 700 }}
                    />
                  </td>
                  <td>{row.sector || '—'}</td>
                  <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.subsector || '—'}</td>
                  <td>{row.market_cap || '—'}</td>
                  <td>{row.ts ?? '—'}</td>
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: 'center' }}>
                      <PeriodArrow period={byKey[col.key]} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </Table>
      </TableWrapper>

      {pageCount > 1 ? (
        <Box display="flex" justifyContent="flex-end" alignItems="center" gap={2} mt={1.5}>
          <Typography variant="caption" color="text.secondary">Table Info</Typography>
          <Pagination
            count={pageCount}
            page={safePage}
            onChange={(_, next) => setPage(next)}
            size="small"
            siblingCount={2}
            boundaryCount={1}
          />
        </Box>
      ) : null}
    </TableSection>
  );
}

export default PeriodCloseAbovePage;
