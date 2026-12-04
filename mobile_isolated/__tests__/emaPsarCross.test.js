import {ema5TriggerLabel} from '../src/core/utils/emaPsarCross';

describe('Daily / Weekly X-EMA5 mobile labels', () => {
  it('names the EMA5 clause that let the row through', () => {
    expect(ema5TriggerLabel('cross')).toBe('Crossed EMA5');
    expect(ema5TriggerLabel('prior_cross')).toBe('Prior EMA5 cross');
    expect(ema5TriggerLabel('above')).toBe('Above EMA5');
    expect(ema5TriggerLabel(undefined)).toBe('—');
  });
});