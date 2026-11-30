/**
 * 급등테마주 진입 차단 표시.
 *
 * - GateBlockNotice: 판정 1건이 리스크 게이트·품질 필터에 막혔을 때 "무엇에 막혔고,
 *   막히기 전 신호는 무엇이었나"를 함께 보여준다 (대기 후보 카드·판정 요약).
 * - EntryGateBanner: 오늘 신규 진입 자체가 멈춰 있을 때(서킷브레이커·진입 마감)
 *   자동매매 현황 최상단에 띄운다.
 */

import PropTypes from "prop-types";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import BlockIcon from "@mui/icons-material/Block";

import { COLORS, alpha } from "constants/styles";
import { gateBlockMeta } from "constants/themeSurgeGate";

const MONO_STACK = "'Fragment Mono', 'Monaco', monospace";

export function GateBlockNotice({ gateBlock, compact }) {
  const meta = gateBlockMeta(gateBlock);
  if (!meta) return null;

  return (
    <Box
      sx={{
        mt: compact ? 1 : 0,
        px: 1,
        py: 0.75,
        borderLeft: `2px solid ${meta.color}`,
        backgroundColor: alpha(meta.color, 0.08),
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        <BlockIcon sx={{ fontSize: 13, color: meta.color }} />
        <Typography variant="caption" sx={{ fontSize: 11.5, fontWeight: 700, color: meta.color }}>
          {meta.stageLabel} 차단 · {meta.label}
        </Typography>
      </Box>
      <Typography
        variant="caption"
        sx={{ display: "block", fontSize: 11, color: COLORS.TEXT, lineHeight: 1.5, mt: 0.25 }}
      >
        {gateBlock.detail}
      </Typography>
      {gateBlock.signal && (
        <Typography
          variant="caption"
          sx={{ display: "block", fontSize: 10.5, color: COLORS.CHARTBOOK.INK, lineHeight: 1.5 }}
        >
          막힌 신호 · {gateBlock.signal}
        </Typography>
      )}
    </Box>
  );
}

GateBlockNotice.propTypes = {
  gateBlock: PropTypes.shape({
    kind: PropTypes.string,
    label: PropTypes.string,
    stage: PropTypes.string,
    detail: PropTypes.string,
    signal: PropTypes.string,
  }),
  compact: PropTypes.bool,
};

GateBlockNotice.defaultProps = { gateBlock: null, compact: false };

export function EntryGateBanner({ gate }) {
  const meta = gateBlockMeta(gate);
  if (!meta) return null;

  return (
    <Box
      role="status"
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 1,
        mb: 2,
        px: 1.5,
        py: 1.25,
        border: `1px solid ${meta.color}`,
        backgroundColor: alpha(meta.color, 0.06),
      }}
    >
      <BlockIcon sx={{ fontSize: 18, color: meta.color, mt: 0.1 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontSize: 13.5, fontWeight: 700, color: meta.color }}>
          오늘 신규 진입 중단 · {meta.label}
        </Typography>
        <Typography
          variant="caption"
          sx={{ display: "block", fontSize: 12, color: COLORS.TEXT, fontFamily: MONO_STACK }}
        >
          {gate.detail}
        </Typography>
        <Typography
          variant="caption"
          sx={{ display: "block", fontSize: 11, color: COLORS.CHARTBOOK.INK }}
        >
          조건을 갖춘 신호가 떠도 새로 매수하지 않습니다. 보유 포지션의 손절·익절·강제청산은 정상
          동작합니다. 한도는 마이페이지 › 급등테마주 › 신규 진입 리스크 게이트에서 바꿀 수 있습니다.
        </Typography>
      </Box>
    </Box>
  );
}

EntryGateBanner.propTypes = {
  gate: PropTypes.shape({
    kind: PropTypes.string,
    label: PropTypes.string,
    detail: PropTypes.string,
  }),
};

EntryGateBanner.defaultProps = { gate: null };
