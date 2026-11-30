import { COLORS, alpha, resolveColor } from "constants/styles";

/** 채널 추세 분류 — 국내 관례(상승 적색 / 하락 청색)를 따른다. */
export const TREND_META = {
  up: { label: "상승", color: COLORS.UP },
  sideways: { label: "횡보", color: COLORS.FLAT },
  down: { label: "하락", color: COLORS.DOWN },
};

export const STATUS_LABEL = {
  active: "진행중",
  breakout: "상단돌파",
  breakdown: "하단이탈",
  expired: "기간만료",
};

const CHANNEL_FILL_OPACITY = 0.12;
const ACTIVE_FILL_OPACITY = 0.2;

/** API 채널 → 프리미티브 도형. 캔버스용이므로 색을 실제 값으로 풀어서 넘긴다. */
export const toChannelShapes = (channels) =>
  channels.map((channel) => {
    const color = resolveColor(TREND_META[channel.trend]?.color ?? COLORS.FLAT);
    const isActive = channel.status === "active";
    const { upper_start: upperStart, upper_end: upperEnd } = channel;
    const { lower_start: lowerStart, lower_end: lowerEnd } = channel;
    return {
      from: channel.start,
      to: channel.end,
      upperStart,
      upperEnd,
      lowerStart,
      lowerEnd,
      midStart: (upperStart + lowerStart) / 2,
      midEnd: (upperEnd + lowerEnd) / 2,
      fill: alpha(color, isActive ? ACTIVE_FILL_OPACITY : CHANNEL_FILL_OPACITY),
      stroke: color,
    };
  });

/** 20봉당 중심선 기울기(%)를 부호 포함 문자열로. */
export const formatSlope = (slopePct) => `${slopePct > 0 ? "+" : ""}${slopePct.toFixed(1)}%`;
