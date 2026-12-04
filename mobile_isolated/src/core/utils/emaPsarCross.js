export function ema5TriggerLabel(trigger) {
  if (trigger === 'cross') return 'Crossed EMA5';
  if (trigger === 'prior_cross') return 'Prior EMA5 cross';
  if (trigger === 'above') return 'Above EMA5';
  return '—';
}
