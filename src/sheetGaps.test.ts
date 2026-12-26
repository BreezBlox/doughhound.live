import { fetchEntries } from "./services/sheetsService";
import { calculateDailyReserves, calculateRecurringEntries, parseLocalDateString } from "./utils/dateUtils";

jest.mock("@/utils/dateUtils", () => jest.requireActual("./utils/dateUtils"), { virtual: true });

test("blank sheet gaps produce no transactions or upcoming events, even before a new purchase", async () => {
  const rows = [
    [], ["", "  ", ""], ["zero", "bill", "Free trial", "0", "2026-12-26", "one-time"],
    ...Array.from({ length: 18 }, () => []),
    ["saved", "purchase", "Test purchase", "100", "2026-12-25", "one-time"],
  ];
  const request = jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ values: rows })));
  try {
    const entries = await fetchEntries({ sheetId: "fixture", accessToken: "fixture" });
    expect(entries.map(e => e.id)).toEqual(["zero", "saved"]);
    const start = parseLocalDateString("2026-12-25"), end = parseLocalDateString("2026-12-26");
    const events = calculateRecurringEntries(entries, start, end);
    const days = calculateDailyReserves(events, start, end);
    expect(days.map(d => d.entries.map(e => e.name))).toEqual([["Test purchase"], ["Free trial"]]);
    expect(days.map(d => d.reserve)).toEqual([-100, -100]);
  } finally {
    request.mockRestore();
  }
});
