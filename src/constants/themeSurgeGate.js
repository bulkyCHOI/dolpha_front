/**
 * 급등테마주 진입 차단(리스크 게이트·품질 필터) 표시 규칙.
 *
 * 백엔드는 판정마다 `gate_block` 을 내려준다 (막히지 않았으면 null).
 *   { kind: "entry_cutoff" | "circuit_breaker" | "quality_filter",
 *     label, stage: "risk" | "quality", detail(게이트 사유), signal(막히기 전 원래 신호 사유) }
 * 패턴 조건(눌림목·돌파)은 갖췄는데 사지 않은 이유가 게이트라는 사실을
 * 모든 화면(대기 후보·판정 목록·타임라인)에서 같은 색·문구로 보여주기 위해 한곳에 둔다.
 */

import { COLORS } from "constants/styles";

const GATE_META = {
  circuit_breaker: { color: COLORS.ERROR, short: "서킷" },
  entry_cutoff: { color: COLORS.ERROR, short: "마감" },
  quality_filter: { color: COLORS.WARNING_DARK, short: "필터" },
};

const FALLBACK = { color: COLORS.ERROR, short: "차단" };

/** gate_block → { label, short, color, stageLabel } (없으면 null) */
export const gateBlockMeta = (gateBlock) => {
  if (!gateBlock) return null;
  const meta = GATE_META[gateBlock.kind] || FALLBACK;
  return {
    ...meta,
    label: gateBlock.label || "진입 차단",
    stageLabel: gateBlock.stage === "quality" ? "품질 필터" : "리스크 게이트",
  };
};
