import { useState, useEffect, useCallback } from "react";

const BASE_URL = window.REACT_APP_API_BASE_URL || "http://localhost:8000";

const EMPTY = {
  date: "",
  stock_code: "",
  stock_name: "",
  theme_name: "",
  bars: [],
  decisions: [],
  exits: [],
  overnight: [],
  params: {},
};

const REFRESH_INTERVAL_MS = 60 * 1000;
const MARKET_OPEN_MINUTES = 9 * 60;
const MARKET_CLOSE_MINUTES = 15 * 60 + 30;
const KST_OFFSET_MINUTES = 9 * 60;

/** KST 평일 09:00~15:30 여부 */
export const isKstMarketHours = (now = new Date()) => {
  const kst = new Date(now.getTime() + KST_OFFSET_MINUTES * 60 * 1000);
  const day = kst.getUTCDay();
  if (day === 0 || day === 6) return false;
  const minutes = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  return minutes >= MARKET_OPEN_MINUTES && minutes <= MARKET_CLOSE_MINUTES;
};

/**
 * 종목별 1분봉 + 진입 판정 좌표 훅.
 *
 * 탭을 눌러 종목을 바꿀 때마다 해당 종목만 조회한다(하루치 전 종목 분봉은 무겁다).
 * 장중(KST 평일 09:00~15:30)에는 60초마다 조용히 재조회한다(기존 차트 유지).
 *
 * @param {string} date        조회 날짜 (YYYY-MM-DD)
 * @param {string} stockCode   6자리 종목코드. 비어 있으면 조회하지 않음
 * @param {Function} authFetch 인증 fetch. null이면 비활성
 */
export const useThemeEntryChart = (date, stockCode, authFetch = null) => {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchChart = useCallback(async ({ silent = false } = {}) => {
    if (!authFetch || !date || !stockCode) {
      setData(EMPTY);
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      setError(null);
      const response = await authFetch(
        `${BASE_URL}/api/theme-surge/entry-chart?date=${date}&code=${encodeURIComponent(stockCode)}`
      );
      const result = await response.json();
      if (!response.ok || result.status !== "OK") {
        throw new Error(result.message || "판정 차트를 불러오지 못했습니다.");
      }
      setData(result.data || EMPTY);
    } catch (err) {
      setError(err.message);
      if (!silent) setData(EMPTY);
    } finally {
      setLoading(false);
    }
  }, [date, stockCode, authFetch]);

  useEffect(() => {
    fetchChart();
    const timer = setInterval(() => {
      if (isKstMarketHours()) fetchChart({ silent: true });
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [fetchChart]);

  const refresh = useCallback(() => fetchChart(), [fetchChart]);

  return { chart: data, loading, error, refresh };
};
