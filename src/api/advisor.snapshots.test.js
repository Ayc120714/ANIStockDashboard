import { apiGet } from './apiClient';
import {
  fetchCustomRsMacdSetup,
  fetchEarlyDetectionRecent,
  fetchLatestSignalsPayload,
  fetchMonthlyMacdSetup,
  fetchRsRvolEma5mSignals,
} from './advisor';

jest.mock('./apiClient', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiRequest: jest.fn(),
}));

const queryOf = (url) => new URLSearchParams(String(url).split('?')[1] || '');

describe('Advisor snapshot since / unchanged contract', () => {
  beforeEach(() => {
    apiGet.mockReset();
    apiGet.mockResolvedValue({ data: [], unchanged: false });
  });

  describe('fetchLatestSignalsPayload', () => {
    it('omits since unless a watermark is provided', async () => {
      await fetchLatestSignalsPayload(250);
      expect(apiGet).toHaveBeenCalledTimes(1);
      const url = apiGet.mock.calls[0][0];
      expect(url).toMatch(/^\/advisor\/signals\/latest\?/);
      const params = queryOf(url);
      expect(params.get('limit')).toBe('250');
      expect(params.get('since')).toBeNull();
    });

    it('forwards since so a matching watermark can return unchanged', async () => {
      const payload = { unchanged: true, updated_at: '2026-12-03T01:00:00Z', data: [] };
      apiGet.mockResolvedValue(payload);

      const result = await fetchLatestSignalsPayload(250, { since: '2026-12-03T01:00:00Z' });

      const params = queryOf(apiGet.mock.calls[0][0]);
      expect(params.get('since')).toBe('2026-12-03T01:00:00Z');
      expect(result).toEqual(payload);
    });

    it('does not send a blank since from a missing or non-object options arg', async () => {
      await fetchLatestSignalsPayload(50, { since: '' });
      expect(queryOf(apiGet.mock.calls[0][0]).get('since')).toBeNull();

      apiGet.mockClear();
      await fetchLatestSignalsPayload(50, null);
      expect(queryOf(apiGet.mock.calls[0][0]).get('since')).toBeNull();
    });
  });

  describe('fetchMonthlyMacdSetup', () => {
    it('returns an object, not a raw array, so callers can skip unchanged polls', async () => {
      apiGet.mockResolvedValue({
        data: [{ symbol: 'TCS' }],
        updated_at: '2026-12-03T02:00:00Z',
      });

      const result = await fetchMonthlyMacdSetup(300);

      expect(Array.isArray(result)).toBe(false);
      expect(result).toEqual({
        unchanged: false,
        updated_at: '2026-12-03T02:00:00Z',
        data: [{ symbol: 'TCS' }],
      });
      expect(queryOf(apiGet.mock.calls[0][0]).get('limit')).toBe('300');
      expect(queryOf(apiGet.mock.calls[0][0]).get('since')).toBeNull();
    });

    it('keeps data empty on unchanged so the page does not wipe cached rows', async () => {
      apiGet.mockResolvedValue({
        unchanged: true,
        updated_at: '2026-12-03T02:00:00Z',
        data: [{ symbol: 'SHOULD_NOT_APPLY' }],
      });

      const result = await fetchMonthlyMacdSetup(200, { since: '2026-12-03T02:00:00Z' });

      expect(queryOf(apiGet.mock.calls[0][0]).get('since')).toBe('2026-12-03T02:00:00Z');
      expect(result.unchanged).toBe(true);
      expect(result.data).toEqual([]);
      expect(result.updated_at).toBe('2026-12-03T02:00:00Z');
    });

    it('falls back to the request since when an unchanged payload omits updated_at', async () => {
      apiGet.mockResolvedValue({ unchanged: true });

      const result = await fetchMonthlyMacdSetup(200, { since: 'watermark-1' });

      expect(result).toEqual({
        unchanged: true,
        updated_at: 'watermark-1',
        data: [],
      });
    });

    it('treats missing or non-array data as an empty list instead of throwing', async () => {
      apiGet.mockResolvedValue({ data: { symbol: 'TCS' }, updated_at: 'ts' });
      await expect(fetchMonthlyMacdSetup()).resolves.toEqual({
        unchanged: false,
        updated_at: 'ts',
        data: [],
      });

      apiGet.mockResolvedValue(null);
      await expect(fetchMonthlyMacdSetup()).resolves.toEqual({
        unchanged: false,
        updated_at: null,
        data: [],
      });
    });
  });

  describe('snapshot since is opt-in on sibling Advisor fetches', () => {
    it('fetchEarlyDetectionRecent only adds since when set', async () => {
      await fetchEarlyDetectionRecent({ timeframe: 'weekly', limit: 100 });
      let params = queryOf(apiGet.mock.calls[0][0]);
      expect(apiGet.mock.calls[0][0]).toMatch(/^\/advisor\/signals\/early-detection\/recent\?/);
      expect(params.get('timeframe')).toBe('weekly');
      expect(params.get('limit')).toBe('100');
      expect(params.get('since')).toBeNull();

      apiGet.mockClear();
      await fetchEarlyDetectionRecent({ since: '2026-12-03T03:00:00Z' });
      params = queryOf(apiGet.mock.calls[0][0]);
      expect(params.get('since')).toBe('2026-12-03T03:00:00Z');
    });

    it('fetchCustomRsMacdSetup keeps setup_mode and only adds since when set', async () => {
      await fetchCustomRsMacdSetup({ setup_mode: 'strict', refresh: true });
      let params = queryOf(apiGet.mock.calls[0][0]);
      expect(apiGet.mock.calls[0][0]).toMatch(/^\/advisor\/signals\/custom-rs-macd-weekly-setup\?/);
      expect(params.get('setup_mode')).toBe('strict');
      expect(params.get('refresh')).toBe('true');
      expect(params.get('since')).toBeNull();

      apiGet.mockClear();
      await fetchCustomRsMacdSetup({ since: 'snap-2' });
      expect(queryOf(apiGet.mock.calls[0][0]).get('since')).toBe('snap-2');
    });

    it('fetchRsRvolEma5mSignals forwards since without dropping rvol filters', async () => {
      await fetchRsRvolEma5mSignals({
        symbol_limit: 1500,
        rvol_min: 1.5,
        refresh: true,
        since: 'snap-5m',
      });
      const params = queryOf(apiGet.mock.calls[0][0]);
      expect(apiGet.mock.calls[0][0]).toMatch(/^\/advisor\/signals\/rs-rvol-ema5m\?/);
      expect(params.get('symbol_limit')).toBe('1500');
      expect(params.get('rvol_min')).toBe('1.5');
      expect(params.get('refresh')).toBe('true');
      expect(params.get('since')).toBe('snap-5m');

      apiGet.mockClear();
      await fetchRsRvolEma5mSignals({});
      expect(queryOf(apiGet.mock.calls[0][0]).get('since')).toBeNull();
    });
  });
});
