import React, {useState} from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WatchlistAddSymbolPicker from '../components/WatchlistAddSymbolPicker';

const options = [
  ...Array.from({length: 80}, (_, i) => ({
    symbol: `A${String(i).padStart(3, '0')}`,
    sector: 'Misc',
  })),
  {symbol: 'AARTIDRUGS', sector: 'Healthcare'},
  {symbol: 'ABB', sector: 'Industrials'},
  {symbol: 'LT', sector: 'Capital Goods'},
  {symbol: 'LTF', sector: 'Financials'},
  {symbol: 'LTFOODS', sector: 'FMCG'},
  {symbol: 'LTTS', sector: 'IT'},
  {symbol: 'RELIANCE', sector: 'Energy'},
];

function Harness() {
  const [value, setValue] = useState([]);
  return (
    <WatchlistAddSymbolPicker options={options} value={value} onChange={setValue} />
  );
}

describe('WatchlistAddSymbolPicker', () => {
  it('typing LT lists only symbols that start with LT, not the A universe', async () => {
    render(<Harness />);
    const input = screen.getByPlaceholderText('Search & select stocks…');
    await userEvent.type(input, 'LT');
    expect(input).toHaveValue('LT');
    const labels = screen.getAllByRole('option').map((el) => el.textContent);
    expect(labels).toEqual(['LT', 'LTF', 'LTFOODS', 'LTTS']);
    expect(labels.join(' ')).not.toMatch(/AARTIDRUGS|ABB/);
  });
});
