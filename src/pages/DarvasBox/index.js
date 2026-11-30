import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";

import AppHeader from "components/AppHeader";
import routes from "routes";
import { useAuth } from "contexts/AuthContext";
import { getApiBaseUrl } from "utils/apiClient";
import { COLORS } from "constants/styles";
import { DarvasBoxChart, DarvasStockList } from "components/DarvasBox";

const TOP_N = 20;
const EMPTY_CHART = { code: null, name: "", ohlcv: [], channels: [] };

const fetchJson = async (fetcher, path) => {
  const response = await fetcher(`${getApiBaseUrl()}${path}`);
  const body = await response.json();
  if (!response.ok || body.status !== "OK") {
    throw new Error(body.message || "데이터를 불러오지 못했습니다");
  }
  return body;
};

function DarvasBox() {
  const { authenticatedFetch } = useAuth();
  const [stocks, setStocks] = useState([]);
  const [baseDate, setBaseDate] = useState("");
  const [selectedCode, setSelectedCode] = useState(null);
  const [chart, setChart] = useState(EMPTY_CHART);
  const [isListLoading, setIsListLoading] = useState(true);
  const [isChartLoading, setIsChartLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCancelled = false;
    fetchJson(authenticatedFetch, `/api/darvas/top?n=${TOP_N}`)
      .then((body) => {
        if (isCancelled) return;
        setStocks(body.data);
        setBaseDate(body.date);
        setSelectedCode(body.data[0]?.code ?? null);
      })
      .catch((err) => !isCancelled && setError(err.message))
      .finally(() => !isCancelled && setIsListLoading(false));
    return () => {
      isCancelled = true;
    };
  }, [authenticatedFetch]);

  const loadChart = useCallback(
    async (code) => {
      setIsChartLoading(true);
      setError("");
      try {
        const body = await fetchJson(
          authenticatedFetch,
          `/api/darvas/chart?code=${encodeURIComponent(code)}`
        );
        setChart({ code: body.code, name: body.name, ohlcv: body.ohlcv, channels: body.channels });
      } catch (err) {
        setError(err.message);
        setChart(EMPTY_CHART);
      } finally {
        setIsChartLoading(false);
      }
    },
    [authenticatedFetch]
  );

  useEffect(() => {
    if (selectedCode) loadChart(selectedCode);
  }, [selectedCode, loadChart]);

  return (
    <>
      <AppHeader routes={routes} sticky />
      <Box sx={{ height: "80px", flexShrink: 0 }} />
      <Box sx={{ px: { xs: 2, md: 3 }, pb: 3 }}>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, mb: 2 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: COLORS.TEXT }}>
            다바스 박스
          </Typography>
          <Typography variant="body2" sx={{ color: COLORS.TEXT_SECONDARY }}>
            코스피 시가총액 상위 {TOP_N} {baseDate && `· 기준일 ${baseDate}`}
          </Typography>
        </Box>
        {error && (
          <Typography variant="body2" sx={{ color: COLORS.ERROR, mb: 1 }}>
            {error}
          </Typography>
        )}
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <Paper variant="outlined" sx={{ height: { xs: 360, md: 640 }, overflow: "hidden" }}>
              {isListLoading ? (
                <Box sx={{ display: "flex", justifyContent: "center", pt: 6 }}>
                  <CircularProgress size={28} />
                </Box>
              ) : (
                <DarvasStockList
                  stocks={stocks}
                  selectedCode={selectedCode}
                  onSelect={setSelectedCode}
                />
              )}
            </Paper>
          </Grid>
          <Grid item xs={12} md={9}>
            <Paper variant="outlined" sx={{ p: 2, minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: COLORS.TEXT, mb: 1 }}>
                {chart.name}{" "}
                {chart.code && (
                  <span style={{ color: COLORS.TEXT_MUTED, fontSize: 14 }}>{chart.code}</span>
                )}
              </Typography>
              <DarvasBoxChart
                code={chart.code}
                ohlcv={chart.ohlcv}
                channels={chart.channels}
                loading={isChartLoading}
              />
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </>
  );
}

export default DarvasBox;
