import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CopyTradingViewCsvButton from './CopyTradingViewCsvButton';

describe('CopyTradingViewCsvButton', () => {
  it('copies the filtered list once as NSE:SYM,NSE:SYM', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<CopyTradingViewCsvButton symbols={['kshintl', 'AXISBANK', 'kshintl', '']} />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy CSV (2)' }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('NSE:KSHINTL,NSE:AXISBANK');
      expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();
    });
  });

  it('stays disabled when the list has no symbols', () => {
    render(<CopyTradingViewCsvButton symbols={[]} />);
    expect(screen.getByRole('button', { name: 'Copy CSV (0)' })).toBeDisabled();
  });
});
