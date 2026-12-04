import {apiGet, apiRequest} from '@core/api/apiClient';
import {API_TIMEOUT_MS} from '@core/config/apiTimeouts';
import {
  parseAdvisorListResponse,
  parseWeeklyEntriesResponse,
} from '@core/utils/webParity';

const T = API_TIMEOUT_MS.advisor;

const toQuery = params => {
  const q = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.append(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
};

export const advisorService = {
  fetchRatings: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.recommendation) params.set('recommendation', filters.recommendation);
    if (filters.horizon) params.set('horizon', filters.horizon);
    if (filters.limit) params.set('limit', String(filters.limit));
    const qs = params.toString();
    const resp = await apiGet(`/advisor/ratings${qs ? `?${qs}` : ''}`, {timeoutMs: filters.timeoutMs ?? T});
    return parseAdvisorListResponse(resp);
  },
  fetchAdvisorWeeklyEntries: async ({
    limit = 25,
    max_entry_gap_pct = 5,
    signal_limit = 250,
    timeoutMs,
  } = {}) => {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    params.set('max_entry_gap_pct', String(max_entry_gap_pct));
    params.set('signal_limit', String(signal_limit));
    return parseWeeklyEntriesResponse(
      await apiGet(`/advisor/signals/weekly-entries?${params.toString()}`, {timeoutMs: timeoutMs ?? T}),
    );
  },
  fetchLatestSignalsPayload: (params = {}) => {
    const q = new URLSearchParams();
    q.set('limit', String(params.limit ?? 200));
    if (params.max_entry_gap_pct != null) {
      q.set('max_entry_gap_pct', String(params.max_entry_gap_pct));
    }
    if (params.monthly_entry_only) {
      q.set('monthly_entry_only', 'true');
    }
    return apiGet(`/advisor/signals/latest?${q.toString()}`, {timeoutMs: params.timeoutMs ?? T});
  },
  fetchMonthlyMacdSetup: async (limit = 300, opts = {}) =>
    parseAdvisorListResponse(
      await apiGet(`/advisor/monthly-macd-setup?limit=${limit}`, {timeoutMs: opts.timeoutMs ?? T}),
    ),
  fetchCustomRsMacdSetup: async ({limit = 400, setup_mode = 'or_signal', refresh = false, timeoutMs} = {}) =>
    parseAdvisorListResponse(
      await apiGet(
        `/advisor/signals/custom-rs-macd-weekly-setup${toQuery({
          limit,
          setup_mode,
          ...(refresh ? {refresh: 'true'} : {}),
        })}`,
        {timeoutMs: timeoutMs ?? T},
      ),
    ),
  fetchMondayPrevWeekHighCross: async ({limit = 500, refresh = false, timeoutMs} = {}) =>
    parseAdvisorListResponse(
      await apiGet(
        `/advisor/signals/monday-prev-week-high-cross${toQuery({
          limit,
          universe: 'all',
          require_cross: 'true',
          ...(refresh ? {refresh: 'true'} : {}),
        })}`,
        {timeoutMs: timeoutMs ?? T},
      ),
    ),
  fetchAnalysis: (symbol, limit = 10, opts = {}) =>
    apiGet(`/advisor/analysis/${encodeURIComponent(symbol)}${toQuery({limit})}`, {
      timeoutMs: opts.timeoutMs ?? T,
    }),
  triggerAnalyze: (symbol, analysisType = 'earnings') =>
    apiRequest(`/advisor/analyze/${encodeURIComponent(symbol)}${toQuery({analysis_type: analysisType})}`, {
      method: 'POST',
    }),
  fetchPortfolioHealth: (symbols, opts = {}) =>
    apiGet(`/advisor/portfolio-health${toQuery({symbols: String(symbols || '').trim()})}`, {
      timeoutMs: opts.timeoutMs ?? T,
    }),
  fetchIndicatorScreener: ({
    timeframe = 'weekly',
    indicator = 'rsi',
    condition = 'cross_above',
    value = 50,
    universe = 'watchlist',
    limit = 150,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/indicator-screener${toQuery({
        timeframe,
        indicator,
        condition,
        value,
        universe,
        limit,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchBuyTierCardGrid: ({refresh = false, symbol_limit = 800, lite = true, timeoutMs} = {}) =>
    apiGet(
      `/advisor/signals/buy-tier-cards${toQuery({
        symbol_limit,
        lite: lite ? 'true' : 'false',
        ...(refresh ? {refresh: 'true'} : {}),
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchChartFundamentalAgent: ({
    refresh = false,
    limit = 300,
    symbol_limit = 800,
    rvol_min = 1.2,
    scan_profile = 'chartink_rs_daily',
    min_gates = 4,
    include_partial = false,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/chart-fundamental-agent${toQuery({
        limit,
        symbol_limit,
        rvol_min,
        scan_profile,
        min_gates,
        ...(include_partial ? {include_partial: 'true'} : {}),
        ...(refresh ? {refresh: 'true'} : {}),
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchRsRvolEma5mSignals: async ({
    limit = 500,
    symbol_limit = 1500,
    rvol_min = 1.5,
    refresh = false,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/rs-rvol-ema5m${toQuery({
        limit,
        symbol_limit,
        rvol_min,
        ...(refresh ? {refresh: 'true'} : {}),
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchRenkoSmartSignals: async ({
    limit = 10,
    symbol_limit = 1500,
    hits_only = true,
    refresh = false,
    rvol_min = 1.2,
    timeoutMs,
  } = {}) =>
    // Renko Smart: combined 5m upper Renko 44-50 + EMA cloud green + ST flip.
    apiGet(
      `/advisor/signals/renko-smart${toQuery({
        limit,
        symbol_limit,
        hits_only: hits_only ? 'true' : 'false',
        ...(refresh ? {refresh: 'true'} : {}),
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchEarlyDetectionRecent: async ({
    lookback_days = null,
    timeframe = 'daily',
    limit = 300,
    dedupe_symbol = true,
    sqz_set = '',
    sort_by = 'wealth_rank',
    sort_dir = 'desc',
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/early-detection/recent${toQuery({
        timeframe,
        limit,
        dedupe_symbol: dedupe_symbol ? 'true' : 'false',
        sort_by,
        sort_dir,
        ...(lookback_days != null ? {lookback_days} : {}),
        ...(sqz_set && sqz_set !== 'all' ? {sqz_set} : {}),
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  /** Quarterly Earnings Setup: prev-quarter earnings growth + near-breakout price action. */
  fetchQuarterlyEarningsSetup: ({limit = 30, near_breakout_pct = 5, min_rsi = 50, timeoutMs} = {}) =>
    apiGet(
      `/advisor/signals/quarterly-earnings-setup${toQuery({
        limit,
        near_breakout_pct,
        min_rsi,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  /** Hot Subsectors: ALL > 75 with top stocks by CHG% per subsector. */
  fetchHotSubsectors: ({
    all_threshold = 75,
    top_stocks = 5,
    max_subsectors = 40,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/hot-subsectors${toQuery({
        all_threshold,
        top_stocks,
        max_subsectors,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  /** Ranked live-market setups for Advisor → ML Setups. */
  fetchMlSetups: ({min_score = 0.55, setup_type = '', side = '', limit = 500, timeoutMs} = {}) =>
    apiGet(
      `/advisor/signals/ml-setups${toQuery({
        min_score,
        setup_type: setup_type || undefined,
        side: side === '' || side == null ? undefined : side,
        limit,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  /** FFIP Stage Analysis & Entry Timing (Weinstein + Minervini). */
  fetchStageEntryTiming: ({
    limit = 300,
    symbol_limit = 800,
    min_market_cap_cr = 2000,
    stage = 2,
    min_template_score = 6,
    require_rs_70 = false,
    rs_cross_above_70 = false,
    require_weekly_confirm = false,
    require_mtf_confirm = true,
    entry_timing = '',
    timeframe = '1d',
    refresh = false,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/stage-entry-timing${toQuery({
        limit,
        symbol_limit,
        min_market_cap_cr,
        stage,
        min_template_score,
        timeframe,
        require_rs_70: require_rs_70 ? true : undefined,
        rs_cross_above_70: rs_cross_above_70 ? true : undefined,
        require_mtf_confirm: require_mtf_confirm || require_weekly_confirm ? true : undefined,
        require_weekly_confirm: require_mtf_confirm || require_weekly_confirm ? true : undefined,
        entry_timing: entry_timing || undefined,
        refresh: refresh ? true : undefined,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  /** Compression → breakout → light retest → renewed participation (1d / 1w). */
  fetchCompressionBreakout: ({
    timeframe = 'all',
    limit = 300,
    symbol_limit = 800,
    min_market_cap_cr = 2000,
    phase = '',
    min_evidence = 3,
    include_compression = false,
    refresh = false,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/compression-breakout${toQuery({
        timeframe,
        limit,
        symbol_limit,
        min_market_cap_cr,
        min_evidence,
        phase: phase || undefined,
        include_compression: include_compression ? true : undefined,
        refresh: refresh ? true : undefined,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchEmaPsarCross: ({
    timeframe = 'daily',
    limit = 300,
    symbol_limit = 2000,
    min_market_cap_cr = 2000,
    refresh = false,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/x-ema-psar${toQuery({
        timeframe,
        limit,
        symbol_limit,
        min_market_cap_cr,
        refresh: refresh ? true : undefined,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchCupSixty: ({
    timeframe = 'all',
    limit = 200,
    symbol_limit = 800,
    min_market_cap_cr = 2000,
    require_weekly_compression = false,
    refresh = false,
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/cup-sixty${toQuery({
        timeframe,
        limit,
        symbol_limit,
        min_market_cap_cr,
        require_weekly_compression: require_weekly_compression ? true : undefined,
        refresh: refresh ? true : undefined,
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
  fetchEarlyDetectionHistory: async ({
    from_date,
    to_date,
    timeframe = 'daily',
    limit = 1000,
    sqz_set = '',
    sort_by = 'wealth_rank',
    sort_dir = 'desc',
    timeoutMs,
  } = {}) =>
    apiGet(
      `/advisor/signals/early-detection/history${toQuery({
        timeframe,
        from_date: String(from_date || '').slice(0, 10),
        to_date: String(to_date || '').slice(0, 10),
        limit,
        sort_by,
        sort_dir,
        ...(sqz_set && sqz_set !== 'all' ? {sqz_set} : {}),
      })}`,
      {timeoutMs: timeoutMs ?? T},
    ),
};
