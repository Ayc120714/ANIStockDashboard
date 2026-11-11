import React, { useMemo, useState } from 'react';
import { Autocomplete, TextField } from '@mui/material';
import { filterWatchlistAddOptions } from '../utils/watchlistSymbolPicker';

/**
 * Add-stock box for Short Term / Long Term.
 * The menu only receives symbols that already match the typed text.
 * Giving Autocomplete the full universe let it paint A–Z names (AARTIDRUGS, …)
 * while the field showed "LT".
 */
export default function WatchlistAddSymbolPicker({ options, value, onChange }) {
  const [query, setQuery] = useState('');
  const selected = Array.isArray(value) ? value : [];
  const choices = useMemo(
    () => filterWatchlistAddOptions(options, query),
    [options, query],
  );
  const typed = query.trim();

  return (
    <Autocomplete
      multiple
      size="small"
      options={choices}
      inputValue={query}
      onInputChange={(_, next, reason) => {
        if (reason === 'input' || reason === 'clear') setQuery(next);
      }}
      filterOptions={(opts) => opts}
      getOptionLabel={(opt) => (typeof opt === 'string' ? opt : String(opt?.symbol || ''))}
      isOptionEqualToValue={(opt, val) => (
        String(opt?.symbol || opt || '').toUpperCase() === String(val?.symbol || val || '').toUpperCase()
      )}
      noOptionsText={typed ? `No stocks start with “${typed.toUpperCase()}”` : 'IPO stocks, or type a symbol to search'}
      openOnFocus
      clearOnBlur={false}
      value={selected}
      onChange={(_, next) => onChange(Array.isArray(next) ? next : [])}
      renderInput={(params) => (
        <TextField {...params} placeholder="Search & select stocks…" />
      )}
      renderTags={() => null}
      sx={{ minWidth: 320, flex: 1 }}
      autoHighlight
      disableCloseOnSelect
      slotProps={{ listbox: { style: { maxHeight: 320 } } }}
    />
  );
}
