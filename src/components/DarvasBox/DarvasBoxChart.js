import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import TradingViewChart, { DOWN_COLOR, UP_COLOR } from "components/TradingViewChart";
import { useThemeMode } from "contexts/ThemeModeContext";
import { COLORS } from "constants/styles";
import DarvasBoxPrimitive from "./DarvasBoxPrimitive";
import { STATUS_LABEL, TREND_META, formatSlope, toChannelShapes } from "./channelStyles";

const CHART_HEIGHT = 560;
const INITIAL_VISIBLE_BARS = 160;

const candleOptions = {
  upColor: UP_COLOR,
  downColor: DOWN_COLOR,
  borderUpColor: UP_COLOR,
  borderDownColor: DOWN_COLOR,
  wickUpColor: UP_COLOR,
  wickDownColor: DOWN_COLOR,
};

function Legend({ channels }) {
  const counts = channels.reduce(
    (acc, channel) => ({ ...acc, [channel.trend]: (acc[channel.trend] ?? 0) + 1 }),
    {}
  );
  const current = channels.at(-1);
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", mb: 1 }}>
      {Object.entries(TREND_META).map(([key, meta]) => (
        <Box key={key} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Box
            sx={{ width: 12, height: 12, border: `1.5px solid ${meta.color}`, borderRadius: 0.25 }}
          />
          <Typography variant="caption" sx={{ color: COLORS.TEXT_SECONDARY }}>
            {meta.label} 채널 {counts[key] ?? 0}
          </Typography>
        </Box>
      ))}
      {current && (
        <Typography variant="caption" sx={{ color: COLORS.TEXT_SECONDARY, ml: "auto" }}>
          최근 채널 하단 {current.lower_end.toLocaleString("ko-KR")} ~ 상단{" "}
          {current.upper_end.toLocaleString("ko-KR")}
          {" · "}폭 {current.width_pct}% · 기울기 {formatSlope(current.slope_pct)}/20봉 ·{" "}
          {STATUS_LABEL[current.status]}
        </Typography>
      )}
      <Typography variant="caption" sx={{ color: COLORS.TEXT_MUTED, width: "100%" }}>
        평행사변형 = 기울어진 채널(상단·하단), 점선 = 중심선 (회귀선), 진한 면 = 진행중
      </Typography>
    </Box>
  );
}

Legend.propTypes = { channels: PropTypes.arrayOf(PropTypes.object).isRequired };

function DarvasBoxChart({ code, ohlcv, channels, loading }) {
  const { mode } = useThemeMode();
  const primitiveRef = useRef(new DarvasBoxPrimitive());

  const series = useMemo(
    () => [
      {
        id: "candle",
        type: "candle",
        data: ohlcv.map(({ date, open, high, low, close }) => ({
          time: date,
          open,
          high,
          low,
          close,
        })),
        options: candleOptions,
        primitives: [primitiveRef.current],
      },
    ],
    [ohlcv]
  );

  // 테마가 바뀌면 캔버스 색을 다시 풀어야 한다
  useEffect(() => {
    primitiveRef.current.setChannels(toChannelShapes(channels));
  }, [channels, mode]);

  return (
    <Box>
      <Legend channels={channels} />
      <TradingViewChart
        series={series}
        height={CHART_HEIGHT}
        loading={loading}
        emptyMessage="종목을 선택하세요"
        initialVisibleBars={INITIAL_VISIBLE_BARS}
        fitContentKey={`${code ?? ""}-${ohlcv[ohlcv.length - 1]?.date ?? ""}`}
      />
    </Box>
  );
}

DarvasBoxChart.propTypes = {
  code: PropTypes.string,
  ohlcv: PropTypes.arrayOf(PropTypes.object).isRequired,
  channels: PropTypes.arrayOf(PropTypes.object).isRequired,
  loading: PropTypes.bool,
};

export default DarvasBoxChart;
