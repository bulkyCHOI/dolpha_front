/* eslint-env jest */
import { isKstMarketHours } from "hooks/useThemeEntryChart";

describe("isKstMarketHours", () => {
  it("평일 장중이면 true", () => {
    expect(isKstMarketHours(new Date("2026-12-08T10:00:00+09:00"))).toBe(true);
    expect(isKstMarketHours(new Date("2026-12-08T15:30:00+09:00"))).toBe(true);
  });
  it("장 전후/주말이면 false", () => {
    expect(isKstMarketHours(new Date("2026-12-08T08:59:00+09:00"))).toBe(false);
    expect(isKstMarketHours(new Date("2026-12-08T15:31:00+09:00"))).toBe(false);
    expect(isKstMarketHours(new Date("2026-12-12T10:00:00+09:00"))).toBe(false);
  });
});
