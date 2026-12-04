import React, { useState } from 'react';
import { Button } from '@mui/material';
import { buildTradingViewSymbolsCsv } from './TradingViewLink';

/** One clipboard action for every stock list: filtered symbols, display order, `NSE:SYM,NSE:SYM`. */
export async function writeTradingViewSymbolsCsv(symbols) {
  const csv = buildTradingViewSymbolsCsv(symbols);
  if (!csv) return '';
  await navigator.clipboard.writeText(csv);
  return csv;
}

export default function CopyTradingViewCsvButton({
  symbols,
  disabled = false,
  onError,
  variant = 'contained',
}) {
  const [copied, setCopied] = useState(false);
  const csv = buildTradingViewSymbolsCsv(symbols);
  const count = csv ? csv.split(',').length : 0;

  const handleClick = async () => {
    try {
      const written = await writeTradingViewSymbolsCsv(symbols);
      if (!written) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      if (onError) onError('Could not copy CSV (use HTTPS or allow clipboard access)');
    }
  };

  return (
    <Button
      size="small"
      variant={variant}
      disabled={disabled || count === 0}
      onClick={handleClick}
      sx={{ textTransform: 'none', fontSize: 12, whiteSpace: 'nowrap' }}
    >
      {copied ? 'Copied!' : `Copy CSV (${count})`}
    </Button>
  );
}
