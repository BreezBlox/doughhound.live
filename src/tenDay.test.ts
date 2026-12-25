import { calculateRecurringEntries, formatDateToYYYYMMDD, getNextOccurrence, parseLocalDateString } from "./utils/dateUtils";
import { fetchEntries } from "./services/sheetsService";

jest.mock("@/utils/dateUtils", () => jest.requireActual("./utils/dateUtils"), { virtual: true });

test("ten-day entries imported from Sheets retain calendar dates across February and DST", async () => {
  const rows = [["id", "bill", "Example", "10", "2027-02-21", "every-10-days"]];
  const request = jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ values: rows })));
  try {
    const [bill] = await fetchEntries({ sheetId: "fixture", accessToken: "fixture" });
    expect(bill.frequency).toBe("every-10-days");
    const date = parseLocalDateString;
    expect(getNextOccurrence(bill, date("2027-03-05"))).toEqual(date("2027-03-13"));
    const events = calculateRecurringEntries([bill], bill.date, date("2027-04-01"));
    expect(events.map(e => formatDateToYYYYMMDD(e.date))).toEqual([
      "2027-02-21", "2027-03-03", "2027-03-13", "2027-03-23"
    ]);
  } finally {
    request.mockRestore();
  }
});
