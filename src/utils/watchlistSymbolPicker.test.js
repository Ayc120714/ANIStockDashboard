import fs from 'fs';
import path from 'path';
import {filterWatchlistAddOptions} from './watchlistSymbolPicker';

describe('filterWatchlistAddOptions', () => {
  const opts = [
    {symbol: 'RELIANCE', sector: 'Energy', subsector: 'Oil'},
    {symbol: 'TCS', sector: 'IT', subsector: 'Software'},
    {symbol: 'INFY', sector: 'IT', subsector: 'Software'},
    {symbol: 'LUMINO', sector: 'IPO', subsector: 'Lumino Industries', is_ipo: true},
    {symbol: 'BHARATCOAL', sector: 'Energy', subsector: 'Coal', is_ipo: true},
  ];

  it('does not dump the full master list when the ST/LT search box is empty', () => {
    expect(filterWatchlistAddOptions(opts, '').map((o) => o.symbol)).toEqual(['LUMINO', 'BHARATCOAL']);
    expect(filterWatchlistAddOptions(opts, '   ').map((o) => o.symbol)).toEqual(['LUMINO', 'BHARATCOAL']);
  });

  it('matches IPO tickers by stock name, not by sector or company subsector', () => {
    expect(filterWatchlistAddOptions(opts, 'lumino').map((o) => o.symbol)).toEqual(['LUMINO']);
    expect(filterWatchlistAddOptions(opts, 'bharatcoal').map((o) => o.symbol)).toEqual(['BHARATCOAL']);
    expect(filterWatchlistAddOptions(opts, 'ipo')).toEqual([]);
    expect(filterWatchlistAddOptions(opts, 'industries')).toEqual([]);
  });

  it('matches only the stock name and returns the complete prefix list', () => {
    expect(filterWatchlistAddOptions(opts, 'tcs').map(o => o.symbol)).toEqual(['TCS']);
    expect(filterWatchlistAddOptions(opts, 'software')).toEqual([]);
    expect(filterWatchlistAddOptions(opts, 'oil')).toEqual([]);
    const letterGroup = Array.from({length: 80}, (_, i) => ({
      symbol: `L${i}`,
      sector: 'IT',
      subsector: 'Software',
    }));
    expect(filterWatchlistAddOptions(letterGroup, 'l')).toHaveLength(80);
  });

  it('lists every symbol that starts with the typed letter, including LT', () => {
    const containsLetter = Array.from({length: 55}, (_, i) => ({
      symbol: `AA${String(i).padStart(2, '0')}L`,
      sector: 'Misc',
      subsector: '',
    }));
    const universe = [
      ...containsLetter,
      {symbol: 'LT', sector: 'Capital Goods', subsector: 'Engineering'},
      {symbol: 'LTTS', sector: 'IT', subsector: 'Software'},
      {symbol: 'LTIM', sector: 'IT', subsector: 'Software'},
      {symbol: 'RELIANCE', sector: 'Energy', subsector: 'Oil'},
    ];
    const shown = filterWatchlistAddOptions(universe, 'L').map((o) => o.symbol);
    expect(shown).toEqual(['LT', 'LTTS', 'LTIM']);
    expect(shown).not.toContain('AA00L');
    expect(shown).not.toContain('RELIANCE');

    const letterGroup = Array.from({length: 80}, (_, i) => ({
      symbol: `L${String(i).padStart(3, '0')}`,
      sector: 'X',
      subsector: '',
    }));
    letterGroup.push({symbol: 'LT', sector: 'Capital Goods', subsector: 'Engineering'});
    const allStartingWithL = filterWatchlistAddOptions(letterGroup, 'l').map((o) => o.symbol);
    expect(allStartingWithL).toHaveLength(81);
    expect(allStartingWithL).toContain('LT');
  });

  it('is wired into Short Term and Long Term add-stock Autocomplete', () => {
    const st = fs.readFileSync(path.join(__dirname, '../pages/ShortTermPage.js'), 'utf8');
    const lt = fs.readFileSync(path.join(__dirname, '../pages/LongTermPage.js'), 'utf8');
    const picker = fs.readFileSync(path.join(__dirname, '../components/WatchlistAddSymbolPicker.js'), 'utf8');
    expect(st).toMatch(/WatchlistAddSymbolPicker/);
    expect(lt).toMatch(/WatchlistAddSymbolPicker/);
    expect(picker).toMatch(/filterWatchlistAddOptions\(options, query\)/);
    expect(picker).toMatch(/filterOptions=\{\(opts\) => opts\}/);
    expect(picker).not.toMatch(/opt\.sector/);
    expect(picker).not.toMatch(/subsector/);
  });
});
