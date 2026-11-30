import React from "react";
import { render, act } from "@testing-library/react";

const mockTimeScale = {
  setVisibleRange: jest.fn(),
  setVisibleLogicalRange: jest.fn(),
  fitContent: jest.fn(),
  scrollToRealTime: jest.fn(),
};

const mockChart = {
  panes: () => [{}, {}],
  priceScale: () => ({ applyOptions: jest.fn() }),
  timeScale: () => mockTimeScale,
};

let mockGeneration = 1;
const mockChartRef = { current: mockChart };

jest.mock("./useTradingViewChart", () => () => ({
  containerRef: { current: null },
  chartRef: mockChartRef,
  generation: mockGeneration,
}));

import TradingViewChart from "./TradingViewChart";

const makeBars = (count) =>
  Array.from({ length: count }, (_, idx) => ({
    time: `2026-11-${String((idx % 28) + 1).padStart(2, "0")}`,
    open: 100,
    high: 110,
    low: 90,
    close: 105,
  }));

describe("TradingViewChart initial visible range", () => {
  let rafQueue = [];
  let nextRafId = 1;

  beforeEach(() => {
    jest.clearAllMocks();
    mockGeneration = 1;
    rafQueue = [];
    nextRafId = 1;
    jest.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    });
    jest.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const flushRaf = () => {
    act(() => {
      const pending = [...rafQueue];
      rafQueue = [];
      pending.forEach((item) => item.cb(0));
    });
  };

  test("EntryDecisionChart: rAF 취소 후 재실행 시에도 정확히 1번 적용되고 폴링 시 유지된다", () => {
    const { rerender } = render(
      <TradingViewChart
        series={[{ id: "candle", type: "candle", data: makeBars(10) }]}
        fitContentKey="2026-11-26-100-loaded"
        initialVisibleRange={{ from: 1000, to: 2000 }}
      />
    );

    // rAF 실행 전 새 객체 + barCount 변경으로 effect 재실행 → 이전 rAF 취소 후 새 rAF 예약
    rerender(
      <TradingViewChart
        series={[{ id: "candle", type: "candle", data: makeBars(11) }]}
        fitContentKey="2026-11-26-100-loaded"
        initialVisibleRange={{ from: 1000, to: 2000 }}
      />
    );

    flushRaf();
    expect(mockTimeScale.setVisibleRange).toHaveBeenCalledTimes(1);
    expect(mockTimeScale.setVisibleRange).toHaveBeenCalledWith({ from: 1000, to: 2000 });

    // 이후 폴링으로 새 객체가 넘어와도 재적용되지 않음
    rerender(
      <TradingViewChart
        series={[{ id: "candle", type: "candle", data: makeBars(12) }]}
        fitContentKey="2026-11-26-100-loaded"
        initialVisibleRange={{ from: 1000, to: 2000 }}
      />
    );
    flushRaf();
    expect(mockTimeScale.setVisibleRange).toHaveBeenCalledTimes(1);
  });

  test("ChartContainer/DarvasBox: 첫 로드 1번, 폴링 유지, 종목 변경 시 1번 재적용", () => {
    const { rerender } = render(
      <TradingViewChart
        series={[{ id: "candle", type: "candle", data: makeBars(200) }]}
        initialVisibleBars={150}
        fitContentKey="005930-2026-11-26"
      />
    );
    flushRaf();
    expect(mockTimeScale.setVisibleLogicalRange).toHaveBeenCalledTimes(1);
    expect(mockTimeScale.setVisibleLogicalRange).toHaveBeenCalledWith({ from: 50, to: 199 });
    expect(mockTimeScale.scrollToRealTime).toHaveBeenCalledTimes(1);

    // 종목 변경
    rerender(
      <TradingViewChart
        series={[{ id: "candle", type: "candle", data: makeBars(180) }]}
        initialVisibleBars={150}
        fitContentKey="000660-2026-11-26"
      />
    );
    flushRaf();
    expect(mockTimeScale.setVisibleLogicalRange).toHaveBeenCalledTimes(2);
    expect(mockTimeScale.setVisibleLogicalRange).toHaveBeenLastCalledWith({ from: 30, to: 179 });
  });

  test("AccountCharts: fitContent 사용 시 첫 로드 1번 및 날짜 키 변경 시 1번 재적용", () => {
    const { rerender } = render(
      <TradingViewChart
        series={[{ id: "equity", type: "area", data: makeBars(30) }]}
        fitContentKey="equity-30-2026-11-25"
      />
    );
    flushRaf();
    expect(mockTimeScale.fitContent).toHaveBeenCalledTimes(1);
    expect(mockTimeScale.scrollToRealTime).toHaveBeenCalledTimes(1);

    rerender(
      <TradingViewChart
        series={[{ id: "equity", type: "area", data: makeBars(30) }]}
        fitContentKey="equity-30-2026-11-26"
      />
    );
    flushRaf();
    expect(mockTimeScale.fitContent).toHaveBeenCalledTimes(2);
  });
});
