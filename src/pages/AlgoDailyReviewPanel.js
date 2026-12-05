import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { fetchPaper50kDaily } from '../api/advisor';

const fmt = (v, d = 2) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(d) : '—';
};

const inr = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : '';
  return `${sign}₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const pnlColor = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n === 0) return 'inherit';
  return n > 0 ? '#15803d' : '#b91c1c';
};

function actionLabel(row) {
  return row?.action || row?.skipped || '—';
}

function setupLine(rows) {
  const items = Array.isArray(rows) ? rows : [];
  if (!items.length) return 'None this pass.';
  return items
    .map((row) => `${row.symbol || '—'} ${row.side || ''} ${fmt(row.close, 2)}`.trim())
    .join(' · ');
}

export default function AlgoDailyReviewPanel() {
  const [paper, setPaper] = useState(null);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedCycle, setSelectedCycle] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetchPaper50kDaily()
        .then((data) => {
          if (!cancelled) {
            setPaper(data || null);
            setError('');
          }
        })
        .catch((err) => {
          if (!cancelled) setError(err?.message || 'Could not load the ₹50K paper setup.');
        });
    };
    load();
    const timer = setInterval(load, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const summary = paper?.summary || null;
  const config = paper?.config || {};
  const days = paper?.days || [];
  const cycles = (paper?.cycles || []).filter((row) => row.action !== 'outside_live_market');
  const selectedDay = days.find((d) => d.date === selectedDate) || null;
  const latest = cycles[selectedCycle] || cycles[0] || null;
  const signal = latest?.signal || null;
  const openPos = summary?.open_position || null;

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 800, color: '#1e3a8a', mb: 0.5 }}>
        ₹50K paper setup
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Daily X DEMA5 and Weekly X WEMA5 enable the buys. A 15-minute setup and a 5-minute setup
        turn on only after the 1-day and 1-hour bars agree in that same direction.
        The last completed bar of that timeframe has to close through the prior bar in the same direction.
        The book still takes one 5-minute trade, and only when that stop has a 1:2 path. Room inside the
        prior day is Intraday and is sold at 15:10 IST. Room that needs the prior week is an MTF hold.
        Once open, the position is checked every minute. Older verifier algos are not shown here.
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
        <Chip size="small" color="primary" label={`Mode ${config.mode || 'A'}`} />
        <Chip size="small" variant="outlined" label={config.execution_mode || 'paper_only'} />
        <Chip
          size="small"
          color={config.live_enabled ? 'success' : 'default'}
          label={config.live_enabled ? 'Live on' : 'Live off'}
        />
        <Chip size="small" variant="outlined" label={config.enabled === false ? 'Scheduler off' : 'Scheduler on'} />
      </Box>

      {error ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      {summary ? (
        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          {[
            { label: 'Cash', value: inr(summary.cash) },
            { label: 'Today net', value: inr(summary.daily_net_pnl_today), color: pnlColor(summary.daily_net_pnl_today) },
            { label: 'Closed trades', value: String(summary.total_trades ?? 0) },
            { label: 'Win rate', value: `${fmt(summary.win_rate_pct, 1)}%` },
            { label: 'Net P&L', value: inr(summary.net_pnl), color: pnlColor(summary.net_pnl) },
            { label: 'Charges', value: inr(summary.total_charges) },
            { label: 'Worst day', value: inr(summary.worst_day_pnl), color: pnlColor(summary.worst_day_pnl) },
            { label: 'Days −₹1,000 halt', value: String(summary.days_hit_1k_halt ?? 0) },
          ].map((k) => (
            <Grid size={{ xs: 6, sm: 4, md: 3 }} key={k.label}>
              <Card variant="outlined">
                <CardContent sx={{ py: 1.25, '&:last-child': { pb: 1.25 } }}>
                  <Typography variant="caption" color="text.secondary">
                    {k.label}
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: k.color || '#1e3a8a' }}>
                    {k.value}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : null}

      {openPos ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Open: <strong>{openPos.symbol}</strong> {openPos.side} · mode {openPos.mode} · {openPos.product} · qty{' '}
          {openPos.qty} · entry {fmt(openPos.entry_price, 2)} · {openPos.setup}. The stop stays internal.
        </Alert>
      ) : null}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e3a8a', mb: 1 }}>
          Latest cycle
        </Typography>
        {!latest ? (
          <Alert severity="info">
            No market-hours cycle has been saved yet. The 5-minute job records each pass here while NSE is open
            (09:15–15:30 IST).
          </Alert>
        ) : (
          <Box>
            <Typography variant="body2" sx={{ mb: 1 }}>
              <strong>{actionLabel(latest)}</strong>
              {latest.symbol ? ` · ${latest.symbol}` : ''} · {latest.at || latest.as_of || '—'}
              {latest.reason ? ` · ${latest.reason}` : ''}
            </Typography>
            {signal ? (
              <Typography variant="body2" color="text.secondary">
                {signal.setup} · {signal.side} · score {signal.score ?? '—'} · RVOL {fmt(signal.rvol, 2)} · RS{' '}
                {fmt(signal.rs, 2)} · {signal.order_flow_bias || '—'}
                {signal.darvas_breakout ? ` · Darvas ${signal.darvas_breakout}` : ''}. {signal.rationale || ''}
              </Typography>
            ) : null}
            {latest.gate === 'x_dema5_x_wema5' ? (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Daily X DEMA5 {latest.funnel?.daily_x_dema5 ?? 0} · Weekly X WEMA5{' '}
                {latest.funnel?.weekly_x_wema5 ?? 0} · Both {latest.funnel?.both ?? 0} · In session{' '}
                {latest.funnel?.in_session ?? latest.candidates ?? 0} · 5m checked {latest.five_min_checked ?? 0}
              </Typography>
            ) : latest.gate === 'daily_b1_b2_rs' ? (
              <Typography variant="body2" sx={{ mt: 1 }}>
                B1 early {latest.funnel?.b1_early ?? 0} · B2 stock {latest.funnel?.b2_stock ?? 0} · RS fast{' '}
                {latest.funnel?.rs_fast ?? 0} · Enabled {latest.funnel?.enabled ?? 0} · 5m checked{' '}
                {latest.five_min_checked ?? 0}
              </Typography>
            ) : latest.gate === 'all_shares' ? (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Shares reviewed {latest.candidates ?? latest.funnel?.universe ?? 0} · 5m checked{' '}
                {latest.five_min_checked ?? 0}
              </Typography>
            ) : latest.funnel ? (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Monthly {latest.funnel.monthly ?? 0} · Weekly {latest.funnel.weekly ?? 0} · Daily{' '}
                {latest.funnel.daily ?? 0} · Enabled {latest.funnel.enabled ?? latest.candidates ?? 0} · 5m checked{' '}
                {latest.five_min_checked ?? 0}
              </Typography>
            ) : null}
            <Typography variant="body2" sx={{ mt: 1.25, fontWeight: 700 }}>
              15-min setups from 1-day + 1-hour ({latest.setups_15m_count ?? (latest.setups_15m || []).length})
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {setupLine(latest.setups_15m)}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1, fontWeight: 700 }}>
              5-min setups from 1-day + 1-hour ({latest.setups_5m_count ?? (latest.setups_5m || []).length})
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {setupLine(latest.setups_5m)}
            </Typography>
          </Box>
        )}
      </Paper>

      <Paper sx={{ mb: 2 }}>
        <Box sx={{ px: 2, pt: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e3a8a' }}>
            Cycle log
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Newest first. Outside-session skips are hidden.
          </Typography>
        </Box>
        {!cycles.length ? (
          <Alert severity="info" sx={{ m: 2 }}>
            The log is empty.
          </Alert>
        ) : (
          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Time</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Symbol</TableCell>
                  <TableCell>Setup</TableCell>
                  <TableCell align="right">Score</TableCell>
                  <TableCell>Note</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {cycles.map((row, idx) => (
                  <TableRow
                    key={`${row.at || idx}-${row.action}`}
                    hover
                    selected={selectedCycle === idx}
                    onClick={() => setSelectedCycle(idx)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>{row.at || row.as_of || '—'}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{actionLabel(row)}</TableCell>
                    <TableCell>{row.symbol || row.trade?.symbol || '—'}</TableCell>
                    <TableCell>{row.signal?.setup || row.trade?.setup || '—'}</TableCell>
                    <TableCell align="right">{row.signal?.score ?? '—'}</TableCell>
                    <TableCell>{row.reason || row.trade?.exit_reason || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Paper sx={{ mb: 2 }}>
        <Box sx={{ px: 2, pt: 2, pb: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1e3a8a' }}>
            Closed days
          </Typography>
        </Box>
        {!days.length ? (
          <Alert severity="info" sx={{ m: 2 }}>
            No closed paper trades yet. Today&apos;s net is {inr(summary?.daily_net_pnl_today)}
            {summary?.halted_today ? ' · new entries halted.' : '.'}
          </Alert>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Exit day</TableCell>
                  <TableCell align="right">Trades</TableCell>
                  <TableCell align="right">W / L / Flat</TableCell>
                  <TableCell align="right">Charges</TableCell>
                  <TableCell align="right">Net</TableCell>
                  <TableCell>Symbols</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {days.map((d) => (
                  <TableRow
                    key={d.date}
                    hover
                    selected={selectedDate === d.date}
                    onClick={() => setSelectedDate((cur) => (cur === d.date ? '' : d.date))}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell sx={{ fontWeight: 700 }}>{d.date}</TableCell>
                    <TableCell align="right">{d.trades}</TableCell>
                    <TableCell align="right">
                      {d.wins} / {d.losses} / {d.flat}
                    </TableCell>
                    <TableCell align="right">{inr(d.charges)}</TableCell>
                    <TableCell align="right" sx={{ color: pnlColor(d.net_pnl), fontWeight: 700 }}>
                      {inr(d.net_pnl)}
                    </TableCell>
                    <TableCell>{(d.symbols || []).join(', ')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {selectedDay ? (
          <TableContainer sx={{ px: 2, pb: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Symbol</TableCell>
                  <TableCell>Setup</TableCell>
                  <TableCell>Side</TableCell>
                  <TableCell align="right">Net</TableCell>
                  <TableCell>Exit</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(selectedDay.trades_detail || []).map((t, idx) => (
                  <TableRow key={`${t.symbol}-${idx}`}>
                    <TableCell sx={{ fontWeight: 700 }}>{t.symbol}</TableCell>
                    <TableCell>{t.setup}</TableCell>
                    <TableCell>{t.side}</TableCell>
                    <TableCell align="right" sx={{ color: pnlColor(t.net_pnl), fontWeight: 700 }}>
                      {inr(t.net_pnl)}
                    </TableCell>
                    <TableCell>{t.exit_reason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : null}
      </Paper>
    </Box>
  );
}
