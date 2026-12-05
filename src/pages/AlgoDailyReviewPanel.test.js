import React from 'react';
import { render, screen } from '@testing-library/react';
import { fetchPaper50kDaily } from '../api/advisor';
import AlgoDailyReviewPanel from './AlgoDailyReviewPanel';

jest.mock('../api/advisor', () => ({
  fetchPaper50kDaily: jest.fn(),
}));

describe('AlgoDailyReviewPanel', () => {
  beforeEach(() => {
    fetchPaper50kDaily.mockResolvedValue({
      setup: 'paper_50k',
      config: { name: 'paper_50k', mode: 'A', execution_mode: 'paper_only', live_enabled: false, enabled: true },
      summary: {
        trading_days: 0,
        total_trades: 0,
        win_rate_pct: 0,
        net_pnl: 0,
        total_charges: 0,
        worst_day_pnl: 0,
        days_hit_1k_halt: 0,
        cash: 50000,
        daily_net_pnl_today: 0,
        halted_today: false,
        open_position: null,
      },
      days: [],
      cycles: [
        { action: 'outside_live_market', at: '2026-12-02T18:00:00+05:30' },
        {
          action: 'preview',
          at: '2026-12-02T15:20:00+05:30',
          symbol: 'HDFCBANK',
          candidates: 2,
          five_min_checked: 2,
          funnel: { monthly: 12, weekly: 9, daily: 4, enabled: 2 },
          enabled_symbols: ['HDFCBANK'],
          setups_15m_count: 1,
          setups_5m_count: 1,
          setups_15m: [{ symbol: 'HDFCBANK', side: 'BUY', close: 1700.5 }],
          setups_5m: [{ symbol: 'INFY', side: 'SELL', close: 1520.25 }],
          signal: {
            setup: 'ema_cross_long_limit',
            side: 'BUY',
            score: 82,
            rvol: 1.4,
            rs: 0.2,
            order_flow_bias: 'BULLISH',
            rationale: 'close crossed EMA5',
          },
        },
      ],
    });
  });

  test('shows the 50k book and hides outside-session skips and old algos', async () => {
    render(<AlgoDailyReviewPanel />);
    expect(await screen.findByText('HDFCBANK')).toBeInTheDocument();
    expect(screen.getByText('ema_cross_long_limit')).toBeInTheDocument();
    expect(screen.queryByText('ALGO1')).not.toBeInTheDocument();
    expect(screen.queryByText('outside_live_market')).not.toBeInTheDocument();
    expect(screen.queryByText(/internal_sl/i)).not.toBeInTheDocument();
    expect(screen.getByText(/close crossed EMA5/)).toBeInTheDocument();
    expect(screen.getByText(/Monthly 12 · Weekly 9 · Daily 4 · Enabled 2/)).toBeInTheDocument();
    expect(screen.getByText(/^15-min setups from 1-day \+ 1-hour \(1\)$/)).toBeInTheDocument();
    expect(screen.getByText(/^5-min setups from 1-day \+ 1-hour \(1\)$/)).toBeInTheDocument();
    expect(screen.getByText(/Daily X DEMA5 and Weekly X WEMA5 enable the buys/)).toBeInTheDocument();
    expect(screen.getByText(/15-minute setup and a 5-minute setup/)).toBeInTheDocument();
    expect(screen.getByText(/15:10 IST/)).toBeInTheDocument();
    expect(screen.getByText(/HDFCBANK BUY 1700.50/)).toBeInTheDocument();
    expect(screen.getByText(/INFY SELL 1520.25/)).toBeInTheDocument();
  });
});
