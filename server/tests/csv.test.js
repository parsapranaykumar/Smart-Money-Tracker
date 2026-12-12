const { toCsv, parseCsv } = require("../src/utils/csv");
const { next } = require("../src/services/recurringService");
test("csv roundtrip with quotes/commas", () => {
  const rows = [{ a: "x, y", b: 'say "hi"' }];
  expect(parseCsv(toCsv(rows, ["a", "b"]))).toEqual(rows);
});
test("monthly recurrence advances one month", () => {
  expect(
    next(new Date("2026-01-15T00:00:00Z"), "monthly")
      .toISOString()
      .slice(0, 10),
  ).toBe("2026-02-15");
});
