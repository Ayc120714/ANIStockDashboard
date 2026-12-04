import React from 'react';
import { render, screen } from '@testing-library/react';
import { fetchEmaPsarCross } from '../api/advisor';
import EmaPsarCrossTab from './EmaPsarCrossTab';

jest.mock('../api/advisor', () => ({
  fetchEmaPsarCross: jest.fn(),
}));

describe('EmaPsarCrossTab copy', () => {
  it('offers the shared TradingView Copy CSV for the filtered daily list', async () => {
    fetchEmaPsarCross.mockResolvedValue({
      data: [
        { symbol: 'KSHINTL', sector: 'Textiles', close: 1119, ema5: 1049, ema21: 1021, ema200: 830, psar: 985, volume_ratio: 8.89 },
        { symbol: 'AXISBANK', sector: 'Banks', close: 1443, ema5: 1417, ema21: 1369, ema200: 1277, psar: 1393, volume_ratio: 1.58 },
      ],
      rules: { all: ['Daily_Check greater than 0.1'], any: [] },
      scanned: 2,
    });

    render(<EmaPsarCrossTab timeframe="daily" />);

    expect(await screen.findByRole('button', { name: 'Copy CSV (2)' })).toBeEnabled();
    expect(screen.getByText('KSHINTL')).toBeInTheDocument();
    expect(screen.queryByText('MCap Cr')).not.toBeInTheDocument();
  });
});
