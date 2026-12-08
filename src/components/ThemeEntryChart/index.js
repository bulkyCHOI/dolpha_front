import React, { useMemo, useState, useEffect } from "react";
import PropTypes from "prop-types";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Grid from "@mui/material/Grid";
import Chip from "@mui/material/Chip";
import Alert from "@mui/material/Alert";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";

import Typography from "@mui/material/Typography";
import { useThemeEntryChart } from "hooks/useThemeEntryChart";
import EntryDecisionChart from "./EntryDecisionChart";
import DecisionList from "./DecisionList";
import DecisionSummary, { ChartLegend, ExitSummary, OvernightSummary } from "./DecisionSummary";
import { CHART_COLORS, decisionStatus } from "./constants";
import { COLORS, alpha } from "constants/styles";

const MONO_STACK = "'Fragment Mono', 'Monaco', monospace";
const CHART_HEIGHT = 400;

/** 판정 이력을 종목별로 묶어 탭 목록을 만든다. */
function groupByStock(signals, exitSignals) {
  const grouped = new Map();

  const touch = (row) => {
    const previous = grouped.get(row.stock_code) ?? {
      stock_code: row.stock_code,
      stock_name: row.stock_name,
      theme_name: row.theme_name,
      total: 0,
      passed: 0,
      executed: 0,
      blocked: 0,
      best: 0,
      overnight: false,
    };
    grouped.set(row.stock_code, {
      ...previous,
      stock_name: row.stock_name || previous.stock_name,
      theme_name: row.theme_name || previous.theme_name,
    });
    return grouped.get(row.stock_code);
  };

  signals.forEach((signal) => {
    const previous = touch(signal);
    const met =
      Number(signal.has_pullback) + Number(signal.has_breakout) + Number(signal.has_foreign_buying);

    grouped.set(signal.stock_code, {
      ...previous,
      total: previous.total + 1,
      passed: previous.passed + Number(Boolean(signal.passed)),
      executed: previous.executed + Number(Boolean(signal.executed)),
      blocked: previous.blocked + Number(Boolean(signal.gate_block)),
      best: Math.max(previous.best, met),
    });
  });

  // 전일 이월된 종목은 당일 진입 판정이 한 건도 없어 탭에서 통째로 빠져 있었다.
  // 청산/이월 판정만 있는 종목도 탭으로 노출해 그 결말을 볼 수 있게 한다.
  exitSignals.forEach((exit) => {
    const previous = touch(exit);
    grouped.set(exit.stock_code, {
      ...previous,
      overnight: previous.overnight || exit.decision === "overnight",
    });
  });

  // 이월 > 실제 진입 → 조건 충족 → 게이트 차단 → 근접한 순. 볼 이유가 큰 종목이 앞에 온다
  return [...grouped.values()].sort(
    (a, b) =>
      Number(b.overnight) - Number(a.overnight) ||
      b.executed - a.executed ||
      b.passed - a.passed ||
      b.blocked - a.blocked ||
      b.best - a.best ||
      b.total - a.total
  );
}

/** 처음 보여줄 판정 — 실제 진입 > 조건 충족 > 게이트 차단 > 가장 근접했던 판정 순. */
function defaultDecision(decisions) {
  const executed = [...decisions].reverse().find((d) => d.executed);
  if (executed) return executed;

  const passed = [...decisions].reverse().find((d) => d.passed);
  if (passed) return passed;

  // 조건은 갖췄는데 리스크 게이트·품질 필터에 막힌 판정 — "왜 안 샀나"의 답
  const blocked = [...decisions].reverse().find((d) => d.gate_block);
  if (blocked) return blocked;

  return decisions.reduce(
    (best, current) => (current.conditions_met >= best.conditions_met ? current : best),
    decisions[0]
  );
}

function StockTabLabel({ stock }) {
  const badge = stock.overnight
    ? {
        label: "이월",
        color: COLORS.WARNING,
        bg: "transparent",
        border: `1px solid ${COLORS.WARNING}`,
      }
    : stock.executed
    ? { label: `진입 ${stock.executed}`, ...decisionStatus({ executed: true }) }
    : stock.passed
    ? { label: `충족 ${stock.passed}`, ...decisionStatus({ passed: true }) }
    : stock.blocked
    ? {
        ...decisionStatus({ gate_block: { kind: "circuit_breaker" } }),
        label: `차단 ${stock.blocked}`,
      }
    : { label: `${stock.best}/3`, ...decisionStatus(null) };

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, textTransform: "none" }}>
      <Box sx={{ textAlign: "left" }}>
        <Typography variant="button" sx={{ fontSize: 13, fontWeight: 700, display: "block", fontFamily: "'Archivo', 'Helvetica', 'Arial', sans-serif" }}>
          {stock.stock_name}
        </Typography>
        <Typography variant="caption" sx={{ fontSize: 10, color: COLORS.CHARTBOOK.INK, fontFamily: MONO_STACK }}>
          {stock.theme_name || stock.stock_code} ·{" "}
          {stock.total > 0 ? `${stock.total}회` : "판정 없음"}
        </Typography>
      </Box>
      <Chip
        size="small"
        label={badge.label}
        sx={{ height: 18, fontSize: 10, fontWeight: 700, backgroundColor: badge.bg, color: badge.color, border: badge.border, borderRadius: "2px", fontFamily: MONO_STACK }}
      />
    </Box>
  );
}

StockTabLabel.propTypes = { stock: PropTypes.object.isRequired };

/**
 * 진입 조건 판정 차트.
 *
 * 종목 탭 → 1분봉 차트 → 판정 이력 목록 순으로 좁혀 본다.
 * 판정을 고르면 그 시점에 전고점·눌림 구간이 어디로 잡혔는지 차트에 그려진다.
 */
function ThemeEntryChart({ date, signals, exitSignals, authFetch, isAuthenticated }) {
  const stocks = useMemo(() => groupByStock(signals, exitSignals), [signals, exitSignals]);
  const [selectedCode, setSelectedCode] = useState("");
  // 진입 판정과 청산 체결이 한 목록에 섞이므로 종류까지 함께 들고 있어야 한다
  const [selected, setSelected] = useState(null);
  const [onlyMeaningful, setOnlyMeaningful] = useState(true);

  useEffect(() => {
    if (stocks.length === 0) {
      setSelectedCode("");
      return;
    }
    if (!stocks.some((stock) => stock.stock_code === selectedCode)) {
      setSelectedCode(stocks[0].stock_code);
    }
  }, [stocks, selectedCode]);

  const { chart, loading, error } = useThemeEntryChart(date, selectedCode, authFetch);
  const decisions = chart.decisions;
  const exits = chart.exits;
  const overnight = chart.overnight ?? [];

  // 진입 판정이 없어도 이월/청산만으로 고를 게 남는다 (전일 이월 종목).
  useEffect(() => {
    const stillThere =
      selected &&
      (selected.kind === "exit"
        ? exits.some((exit) => exit.id === selected.id)
        : selected.kind === "overnight"
        ? overnight.some((hold) => hold.id === selected.id)
        : decisions.some((decision) => decision.id === selected.id));
    if (stillThere) return;

    if (decisions.length > 0) {
      setSelected({ kind: "decision", id: defaultDecision(decisions).id });
    } else if (overnight.length > 0) {
      setSelected({ kind: "overnight", id: overnight[0].id });
    } else if (exits.length > 0) {
      setSelected({ kind: "exit", id: exits[0].id });
    } else {
      setSelected(null);
    }
  }, [decisions, exits, overnight, selected]);

  const selectedDecision =
    selected?.kind === "decision"
      ? decisions.find((decision) => decision.id === selected.id) ?? null
      : null;
  const selectedExit =
    selected?.kind === "exit" ? exits.find((exit) => exit.id === selected.id) ?? null : null;
  const selectedOvernight =
    selected?.kind === "overnight"
      ? overnight.find((hold) => hold.id === selected.id) ?? null
      : null;

  // 하루 100건이 넘는 판정 중 대부분은 0/3 대기라 목록을 채우기만 한다.
  // 조건이 하나라도 걸린 판정만 추려 볼 수 있게 한다.
  const meaningful = useMemo(
    () => decisions.filter((decision) => decision.conditions_met > 0 || decision.passed),
    [decisions]
  );

  // 진입 판정과 청산 체결을 한 줄기 시간순으로 합친다 — 하루의 흐름이 그대로 읽힌다.
  // 청산은 몇 건 안 되고 결말에 해당하므로 '조건 근접만' 필터와 무관하게 항상 남긴다.
  const listItems = useMemo(() => {
    const shown = onlyMeaningful && meaningful.length > 0 ? meaningful : decisions;
    const merged = [
      ...shown.map((decision) => ({ ...decision, kind: "decision" })),
      ...exits.map((exit) => ({ ...exit, kind: "exit" })),
      ...overnight.map((hold) => ({ ...hold, kind: "overnight" })),
    ];
    return merged.sort((a, b) => (a.chart_time ?? 0) - (b.chart_time ?? 0));
  }, [onlyMeaningful, meaningful, decisions, exits, overnight]);

  if (!isAuthenticated) {
    return (
      <Alert severity="info" sx={{ backgroundColor: COLORS.CHARTBOOK.GROUND, border: `1px solid ${COLORS.CHARTBOOK.GRID}` }}>로그인하면 내 종목의 진입 판정이 1분봉 차트 위에 표시됩니다.</Alert>
    );
  }

  if (stocks.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: "center" }}>
        <Typography variant="body2" sx={{ color: COLORS.CHARTBOOK.INK, fontSize: 13 }}>
          판정 이력이 없습니다.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Tabs
        value={selectedCode || false}
        onChange={(event, value) => setSelectedCode(value)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          minHeight: 46,
          borderBottom: `1px solid ${COLORS.CHARTBOOK.GRID}`,
          mb: 1.5,
          "& .MuiTabs-indicator": { height: 2, bgcolor: COLORS.CHARTBOOK.PANEL_BLUE },
          "& .MuiTab-root": { minHeight: 46, py: 0.5, px: 1.5 },
          "& .MuiTabs-flexContainer": { gap: 0.5 },
        }}
      >
        {stocks.map((stock) => (
          <Tab
            key={stock.stock_code}
            value={stock.stock_code}
            label={<StockTabLabel stock={stock} />}
          />
        ))}
      </Tabs>

      {error && (
        <Alert severity="error" sx={{ mb: 1.5, backgroundColor: COLORS.CHARTBOOK.GROUND, border: `1px solid ${COLORS.CHARTBOOK.GRID}` }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Skeleton variant="rounded" height={CHART_HEIGHT} sx={{ backgroundColor: COLORS.CHARTBOOK.GRID }} />
      ) : chart.bars.length === 0 && error ? null : chart.bars.length === 0 ? (
        <Box sx={{ py: 5, textAlign: "center" }}>
          <Typography variant="body2" sx={{ color: COLORS.CHARTBOOK.INK, fontSize: 13 }}>
            {chart.stock_name || selectedCode}의 1분봉이 저장되어 있지 않아 차트를 그릴 수 없습니다.
          </Typography>
          <Typography variant="caption" sx={{ color: COLORS.CHARTBOOK.INK, fontSize: 12 }}>
            분봉은 자동매매 사이클이 돌 때 수집됩니다.
          </Typography>
        </Box>
      ) : (
        <>
          <Grid container spacing={1.5}>
            <Grid item xs={12} lg={9}>
              <Box
                sx={{
                  border: `1px solid ${COLORS.CHARTBOOK.GRID}`,
                  borderRadius: 0,
                  overflow: "hidden",
                }}
              >
                <EntryDecisionChart
                  date={date || chart.date}
                  bars={chart.bars}
                  decision={selectedDecision}
                  exits={exits}
                  overnight={overnight}
                  selectedExit={selectedExit}
                  height={CHART_HEIGHT}
                />
              </Box>
            </Grid>
            <Grid item xs={12} lg={3}>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 0.5,
                  mb: 0.5,
                }}
              >
                <Typography variant="caption" sx={{ fontSize: 11, color: CHART_COLORS.MUTED }}>
                  판정 {listItems.length - exits.length - overnight.length}건
                  {exits.length > 0 ? ` · 청산 ${exits.length}건` : ""}
                  {overnight.length > 0 ? ` · 이월 ${overnight.length}건` : ""} · 눌러서 시점 이동
                </Typography>
                {meaningful.length > 0 && meaningful.length < decisions.length && (
                  <Chip
                    size="small"
                    clickable
                    label={
                      onlyMeaningful
                        ? `조건 근접만 ${meaningful.length}`
                        : `전체 ${decisions.length}`
                    }
                    onClick={() => setOnlyMeaningful((only) => !only)}
                    sx={{
                      height: 20,
                      fontSize: 10.5,
                      fontWeight: 600,
                      bgcolor: onlyMeaningful ? alpha(COLORS.CHARTBOOK.PANEL_BLUE, 0.1) : COLORS.CHARTBOOK.GROUND,
                      border: `1px solid ${onlyMeaningful ? COLORS.CHARTBOOK.PANEL_BLUE : COLORS.CHARTBOOK.GRID}`,
                      color: onlyMeaningful ? COLORS.PRIMARY_DARK : CHART_COLORS.MUTED,
                    }}
                  />
                )}
              </Box>
              <DecisionList
                items={listItems}
                selected={selected}
                onSelect={(item) => setSelected({ kind: item.kind, id: item.id })}
                maxHeight={CHART_HEIGHT - 26}
              />
            </Grid>
          </Grid>

          <Box sx={{ mt: 1 }}>
            <ChartLegend />
          </Box>

          <Divider sx={{ my: 1.5 }} />
          {selectedExit ? (
            <ExitSummary exit={selectedExit} />
          ) : selectedOvernight ? (
            <OvernightSummary hold={selectedOvernight} />
          ) : (
            <DecisionSummary decision={selectedDecision} params={chart.params} />
          )}
        </>
      )}
    </Box>
  );
}

ThemeEntryChart.propTypes = {
  date: PropTypes.string.isRequired,
  signals: PropTypes.array,
  exitSignals: PropTypes.array,
  authFetch: PropTypes.func,
  isAuthenticated: PropTypes.bool,
};

ThemeEntryChart.defaultProps = {
  signals: [],
  exitSignals: [],
  authFetch: null,
  isAuthenticated: false,
};

export default ThemeEntryChart;
