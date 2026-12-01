import { fetchMtfTaSetups } from './advisor';
import { apiGet } from './apiClient';

jest.mock('./apiClient', () => ({
  apiGet: jest.fn(),
}));

describe('fetchMtfTaSetups', () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiGet.mockResolvedValue({ count: 0, setups: [] });
  });

  it('requests the MTF TA setups endpoint with the high-conviction default gate', async () => {
    await fetchMtfTaSetups();
    expect(apiGet).toHaveBeenCalledTimes(1);
    const url = apiGet.mock.calls[0][0];
    expect(url).toMatch(/^\/advisor\/signals\/mtf-ta-setups\?/);
    const params = new URLSearchParams(url.split('?')[1]);
    expect(params.get('timeframes')).toBe('1w,1d,4h,1h,15m,5m');
    expect(params.get('min_probability')).toBe('70');
    expect(params.get('limit')).toBe('200');
    expect(params.get('symbol_limit')).toBe('600');
    expect(params.get('cache_ttl_sec')).toBe('180');
    expect(params.get('breakouts_only')).toBeNull();
    expect(params.get('side')).toBeNull();
    expect(params.get('refresh')).toBeNull();
  });

  it('passes breakout, side, and refresh flags without leaving blank side params', async () => {
    await fetchMtfTaSetups({
      min_probability: 85,
      breakouts_only: true,
      side: ' buy ',
      refresh: true,
      limit: 50,
    });
    const url = apiGet.mock.calls[0][0];
    const params = new URLSearchParams(url.split('?')[1]);
    expect(params.get('min_probability')).toBe('85');
    expect(params.get('breakouts_only')).toBe('true');
    expect(params.get('side')).toBe('BUY');
    expect(params.get('refresh')).toBe('true');
    expect(params.get('limit')).toBe('50');

    apiGet.mockClear();
    await fetchMtfTaSetups({ side: '   ' });
    const blankParams = new URLSearchParams(apiGet.mock.calls[0][0].split('?')[1]);
    expect(blankParams.get('side')).toBeNull();
    expect(blankParams.get('breakouts_only')).toBeNull();
  });
});
