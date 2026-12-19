import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fetchPeriodCloseAbove } from '../api/advisor';
import PeriodCloseAbovePage from './PeriodCloseAbovePage';

jest.mock('../api/advisor', () => ({
  fetchPeriodCloseAbove: jest.fn(),
}));

jest.mock('../components/TradingViewLink', () => ({
  SymbolWithTradingView: ({ symbol }) => <span>{symbol}</span>,
  symbolCellTdStyle: (base = {}, maxWidth = 140) => ({ ...base, maxWidth }),
}));

jest.mock('../components/CopyTradingViewCsvButton', () => ({
  __esModule: true,
  default: () => <button type="button">Copy CSV</button>,
}));

const weeklyPayload = {
  timeframe: 'weekly',
  as_of: '2026-12-19',
  scanned: 2,
  columns: [
    { key: '2026-12-11', label: '11DEC', partial: false },
    { key: '2026-12-18', label: '18DEC', partial: false },
  ],
  rules: {
    check: 'Every week is checked: did that week\'s close finish above the previous week\'s close?',
    ts: 'Trend score: how many of the last 12 weeks closed above the prior week.',
    partial: 'The newest column is still in progress until that week ends.',
  },
  data: [
    {
      symbol: 'ETERNAL',
      sector: 'IT',
      subsector: 'Consumer Platforms',
      market_cap: 'Large Cap',
      market_cap_bucket: 'large',
      ts: 9,
      latest_state: 'up',
      turned: false,
      periods: [
        { key: '2026-12-11', label: '11DEC', state: 'up', pct: 1.2 },
        { key: '2026-12-18', label: '18DEC', state: 'up', pct: 2.4 },
      ],
    },
    {
      symbol: 'BAJFINANCE',
      sector: 'Financial Services',
      subsector: 'NBFCs',
      market_cap: 'Large Cap',
      market_cap_bucket: 'large',
      ts: 7,
      latest_state: 'turn',
      periods: [
        { key: '2026-12-11', label: '11DEC', state: 'turn', pct: -0.4 },
        { key: '2026-12-18', label: '18DEC', state: 'turn', pct: -0.2 },
      ],
    },
    {
      symbol: 'SOMANY',
      sector: 'Industrials',
      subsector: 'Building Products',
      market_cap: 'Small Cap',
      market_cap_bucket: 'small',
      ts: 8,
      latest_state: 'up',
      periods: [
        { key: '2026-12-11', label: '11DEC', state: 'up', pct: 1.1 },
        { key: '2026-12-18', label: '18DEC', state: 'turn', pct: -2.4 },
      ],
    },
  ],
};

const monthlyPayload = {
  ...weeklyPayload,
  timeframe: 'monthly',
  columns: [{ key: '2026-10', label: 'OCT26', partial: false }],
  rules: {
    check: 'Every month is checked: did that month\'s close finish above the previous month\'s close?',
    ts: 'Trend score: how many of the last 12 months closed above the prior month.',
  },
  data: [
    {
      symbol: 'TITAN',
      sector: 'Consumption',
      subsector: 'Jewelry',
      market_cap: 'Large Cap',
      market_cap_bucket: 'large',
      ts: 8,
      latest_state: 'up',
      turned: true,
      periods: [{ key: '2026-10', label: 'OCT26', state: 'up', pct: 3.1 }],
    },
  ],
};

function renderPage(path = '/close-above') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PeriodCloseAbovePage />
    </MemoryRouter>,
  );
}

describe('PeriodCloseAbovePage', () => {
  beforeEach(() => {
    fetchPeriodCloseAbove.mockImplementation(async ({ timeframe } = {}) => (
      timeframe === 'monthly' ? monthlyPayload : weeklyPayload
    ));
  });

  it('shows the weekly audit with the closed-above and sideways arrows', async () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'weekly' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'monthly' })).toBeInTheDocument();
    expect(await screen.findByText('ETERNAL')).toBeInTheDocument();
    expect(screen.getByText('BAJFINANCE')).toBeInTheDocument();
    expect(screen.getByText('18DEC')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /insights/i })).not.toBeInTheDocument();
    expect(screen.getAllByLabelText(/Upside, closed more than 1% above previous close/).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/Downside, closed more than 1% below previous close/).length).toBeGreaterThan(0);
  });

  it('filters to names whose latest column matches UP, SIDE, and TURN', async () => {
    renderPage();
    expect(await screen.findByText('ETERNAL')).toBeInTheDocument();
    expect(screen.getByText('SOMANY')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'UP' }));
    expect(screen.getByText('ETERNAL')).toBeInTheDocument();
    expect(screen.queryByText('BAJFINANCE')).not.toBeInTheDocument();
    expect(screen.queryByText('SOMANY')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Downside, closed more than 1% below previous close/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'TURN' }));
    expect(screen.getByText('SOMANY')).toBeInTheDocument();
    expect(screen.getByText('BAJFINANCE')).toBeInTheDocument();
    expect(screen.queryByText('ETERNAL')).not.toBeInTheDocument();
  });

  it('uses the Screens timeframe and hides its own weekly/monthly switcher', async () => {
    render(
      <MemoryRouter>
        <PeriodCloseAbovePage timeframe="weekly" />
      </MemoryRouter>,
    );
    expect(await screen.findByText('ETERNAL')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'weekly' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'monthly' })).not.toBeInTheDocument();
    expect(fetchPeriodCloseAbove).toHaveBeenCalledWith(expect.objectContaining({ timeframe: 'weekly' }));
  });

  it('loads the monthly setup on the monthly tab', async () => {
    renderPage('/close-above?tf=monthly');
    expect(await screen.findByText('TITAN')).toBeInTheDocument();
    expect(screen.getByText('OCT26')).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchPeriodCloseAbove).toHaveBeenCalledWith(expect.objectContaining({ timeframe: 'monthly' }));
    });
  });
});
