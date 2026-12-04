import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, View, Pressable} from 'react-native';
import {ListPagePager} from '@components/ListPagePager';
import {TradingViewLink} from '@components/TradingViewLink';
import {advisorService} from '@core/api/services/advisorService';
import {API_TIMEOUT_MS} from '@core/config/apiTimeouts';
import {formatINR} from '@core/utils/formatMarket';
import {safeFetch} from '@core/utils/safeFetch';
import {usePagedList} from '@hooks/usePagedList';
import {CopyTradingViewCsvChip} from '@components/CopyTradingViewCsvChip';
import {AYC, mobileStyles} from '@core/theme/mobileStyles';

const PAGE_SIZE = 15;

export function EmaPsarCrossSection({timeframe = 'daily'}) {
  const [rows, setRows] = useState([]);
  const [rules, setRules] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scanned, setScanned] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await safeFetch(
        () =>
          advisorService.fetchEmaPsarCross({
            timeframe,
            limit: 300,
            symbol_limit: 2000,
            timeoutMs: API_TIMEOUT_MS.screenHeavy,
          }),
        {label: timeframe === 'weekly' ? 'Weekly X WEMA5' : 'Daily X DEMA5', timeoutMs: API_TIMEOUT_MS.screenHeavy, retries: 1},
      );
      setRows(Array.isArray(res?.data) ? res.data : []);
      setRules(res?.rules || null);
      setScanned(res?.scanned || 0);
    } catch (e) {
      setError(String(e?.message || 'Could not load the EMA × PSAR scan'));
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    load();
  }, [load]);

  const {page, setPage, totalPages, pagedItems, totalItems} = usePagedList(rows, {
    pageSize: PAGE_SIZE,
    resetDeps: [timeframe, rows.length],
  });

  const title = timeframe === 'weekly' ? 'Weekly X WEMA5' : 'Daily X DEMA5';
  const scanId = rules?.scan_id || (timeframe === 'weekly'
    ? 'WEEKLY_X_WEMA5_GT_WEMA21_X_PSAR'
    : 'DAILY_X_DEMA5_GT_DEMA21_X_PSAR');
  const allLines = useMemo(() => (Array.isArray(rules?.all) ? rules.all : []), [rules]);
  const anyLines = useMemo(() => (Array.isArray(rules?.any) ? rules.any : []), [rules]);

  return (
    <View>
      <Text style={mobileStyles.subtitle}>
        {title} · {rows.length} matches{scanned ? ` · scanned ${scanned}` : ''}
      </Text>
      <Text style={styles.scanId}>{scanId}</Text>
      <Text style={styles.hint}>
        {allLines.length
          ? `All of: ${allLines.join(' · ')}`
          : `${timeframe === 'weekly' ? 'Weekly_Check' : 'Daily_Check'} is close vs Nifty over ${timeframe === 'weekly' ? '52 weekly' : '123 daily'} candles, and must be above 0.1.`}
      </Text>
      {anyLines.length ? <Text style={styles.hint}>Any one: {anyLines.join(' · ')}</Text> : null}
      <Pressable onPress={load} style={styles.chip}>
        <Text style={styles.chipText}>Refresh</Text>
      </Pressable>
      <CopyTradingViewCsvChip symbols={rows.map((row) => row.symbol)} title={title} />

      {loading && !rows.length ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={AYC.blue} />
          <Text style={styles.loadingText}>Scanning {title}…</Text>
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!loading && !rows.length && !error ? (
        <Text style={styles.empty}>
          No names pass this scan right now. Close must be up and above EMA 21 and EMA 200, volume above 1.2× its {timeframe === 'weekly' ? '20-week' : '20-day'} EMA, PSAR crossed this bar, market cap above 2,000 Cr, and {timeframe === 'weekly' ? 'Weekly_Check' : 'Daily_Check'} above 0.1.
        </Text>
      ) : null}

      {pagedItems.length > 0 ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              <View style={styles.thRow}>
                <Text style={[styles.th, styles.colSym]}>Symbol</Text>
                <Text style={[styles.th, styles.colTv]} />
                <Text style={[styles.th, styles.colPx]}>Close</Text>
                <Text style={[styles.th, styles.colPx]}>EMA5</Text>
                <Text style={[styles.th, styles.colPx]}>EMA21</Text>
                <Text style={[styles.th, styles.colPx]}>EMA200</Text>
                <Text style={[styles.th, styles.colNum]}>Vol×</Text>
              </View>
              {pagedItems.map((row, index) => (
                <View key={`${row.symbol}-${index}`} style={[styles.tr, index % 2 === 0 ? styles.trAlt : null]}>
                  <Text style={[styles.td, styles.colSym, styles.symBold]} numberOfLines={1}>{row.symbol}</Text>
                  <View style={[styles.td, styles.colTv]}>
                    <TradingViewLink symbol={row.symbol} />
                  </View>
                  <Text style={[styles.td, styles.colPx]}>{row.close != null ? formatINR(row.close) : '—'}</Text>
                  <Text style={[styles.td, styles.colPx]}>{row.ema5 != null ? formatINR(row.ema5) : '—'}</Text>
                  <Text style={[styles.td, styles.colPx]}>{row.ema21 != null ? formatINR(row.ema21) : '—'}</Text>
                  <Text style={[styles.td, styles.colPx]}>{row.ema200 != null ? formatINR(row.ema200) : '—'}</Text>
                  <Text style={[styles.td, styles.colNum]}>{row.volume_ratio != null ? Number(row.volume_ratio).toFixed(1) : '—'}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
          <ListPagePager page={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scanId: {fontSize: 11, color: '#1565c0', fontWeight: '700', marginBottom: 4},
  hint: {fontSize: 11, color: '#78909c', marginBottom: 6, lineHeight: 15},
  chip: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#cfd8dc',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  chipText: {fontSize: 12, color: '#455a64', fontWeight: '600'},
  loadingWrap: {alignItems: 'center', paddingVertical: 24, gap: 8},
  loadingText: {fontSize: 12, color: '#78909c'},
  error: {color: '#c62828', fontSize: 12, marginVertical: 8},
  empty: {color: '#78909c', fontSize: 13, marginVertical: 16, lineHeight: 18},
  thRow: {flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#eceff1', paddingBottom: 6},
  th: {fontSize: 11, fontWeight: '700', color: '#546e7a'},
  tr: {flexDirection: 'row', paddingVertical: 7, alignItems: 'center'},
  trAlt: {backgroundColor: '#fafafa'},
  td: {fontSize: 12, color: '#37474f'},
  symBold: {fontWeight: '700'},
  colSym: {width: 88},
  colTv: {width: 28},
  colPhase: {width: 110},
  colNum: {width: 52, textAlign: 'right'},
  colPx: {width: 78, textAlign: 'right'},
});
