import PropTypes from "prop-types";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";

import { COLORS, alpha } from "constants/styles";
import { STATUS_LABEL, TREND_META, formatSlope } from "./channelStyles";

const MONO_STACK = "'Fragment Mono', 'Monaco', monospace";
const EOK = 100_000_000;

const formatMarketCap = (value) =>
  value ? `${Math.round(value / EOK).toLocaleString("ko-KR")}억` : "-";

function ChannelBadge({ channel, positionPct }) {
  if (!channel) {
    return (
      <Typography variant="caption" sx={{ color: COLORS.TEXT_MUTED }}>
        채널 없음
      </Typography>
    );
  }
  const meta = TREND_META[channel.trend] ?? TREND_META.sideways;
  const detail =
    channel.status === "active" && positionPct !== null
      ? `채널 내 ${positionPct}%`
      : STATUS_LABEL[channel.status];
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap" }}>
      <Box
        component="span"
        sx={{
          px: 0.75,
          borderRadius: 0.5,
          fontSize: 11,
          fontWeight: 600,
          color: meta.color,
          border: `1px solid ${meta.color}`,
          backgroundColor: alpha(meta.color, 0.08),
        }}
      >
        {meta.label} {formatSlope(channel.slope_pct)}
      </Box>
      <Typography variant="caption" sx={{ color: COLORS.TEXT_SECONDARY }}>
        {detail}
      </Typography>
    </Box>
  );
}

ChannelBadge.propTypes = {
  channel: PropTypes.object,
  positionPct: PropTypes.number,
};

function DarvasStockList({ stocks, selectedCode, onSelect }) {
  return (
    <List dense disablePadding sx={{ overflowY: "auto", height: "100%" }}>
      {stocks.map((stock) => (
        <ListItemButton
          key={stock.code}
          selected={stock.code === selectedCode}
          onClick={() => onSelect(stock.code)}
          sx={{
            display: "grid",
            gridTemplateColumns: "28px 1fr auto",
            columnGap: 1,
            py: 1,
            borderBottom: `1px solid ${COLORS.DIVIDER}`,
            "&.Mui-selected": { backgroundColor: COLORS.SELECTED_BG },
          }}
        >
          <Typography sx={{ fontFamily: MONO_STACK, fontSize: 12, color: COLORS.TEXT_MUTED }}>
            {stock.rank}
          </Typography>
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 14, fontWeight: 600, color: COLORS.TEXT }}>
              {stock.name}
            </Typography>
            <ChannelBadge channel={stock.channel} positionPct={stock.position_pct} />
          </Box>
          <Box sx={{ textAlign: "right" }}>
            <Typography sx={{ fontFamily: MONO_STACK, fontSize: 13, color: COLORS.TEXT }}>
              {stock.close?.toLocaleString("ko-KR") ?? "-"}
            </Typography>
            <Typography sx={{ fontFamily: MONO_STACK, fontSize: 11, color: COLORS.TEXT_MUTED }}>
              {formatMarketCap(stock.market_cap)}
            </Typography>
          </Box>
        </ListItemButton>
      ))}
    </List>
  );
}

DarvasStockList.propTypes = {
  stocks: PropTypes.arrayOf(PropTypes.object).isRequired,
  selectedCode: PropTypes.string,
  onSelect: PropTypes.func.isRequired,
};

export default DarvasStockList;
