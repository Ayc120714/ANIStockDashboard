import React from 'react';
import {Alert, Pressable, Share, StyleSheet, Text} from 'react-native';
import {buildTradingViewSymbolsCsv} from '@core/utils/tradingViewCsv';

/** Same TradingView paste string as the web Copy CSV button. */
export async function shareTradingViewSymbolsCsv(symbols, title = 'TradingView CSV') {
  const csv = buildTradingViewSymbolsCsv(symbols);
  if (!csv) {
    Alert.alert('Copy CSV', 'No symbols to copy.');
    return '';
  }
  try {
    await Share.share({message: csv, title});
    return csv;
  } catch (e) {
    const message = String(e?.message || 'Could not share CSV');
    if (!/cancel/i.test(message)) Alert.alert('Copy CSV', message);
    return '';
  }
}

export function CopyTradingViewCsvChip({symbols, title = 'TradingView CSV', style, textStyle}) {
  const csv = buildTradingViewSymbolsCsv(symbols);
  const count = csv ? csv.split(',').length : 0;
  return (
    <Pressable
      onPress={() => shareTradingViewSymbolsCsv(symbols, title)}
      style={[styles.chip, style]}
      accessibilityRole="button">
      <Text style={[styles.chipText, textStyle]}>Copy CSV ({count})</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
});
