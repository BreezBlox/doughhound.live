import { reconcile, spending } from "./utils/spending";
import { parseLocalDateString as date, calculateRecurringEntries } from "./utils/dateUtils";
import type { FinancialEntry } from "./types";

const entry = (name: string, amount: number, day: string, frequency: FinancialEntry["frequency"]="one-time"): FinancialEntry =>
  ({ name, amount, id: name + day, date: date(day), frequency, type: frequency === "one-time" ? "purchase" : "bill" });
const jan = date("2027-01-01");
const fuel = entry("Gasoline",65,"2027-01-01","every-10-days");
const fill = entry("Gasoline · Maverik",47.71,"2027-01-02");
const food = entry("Groceries",50,"2027-01-01","weekly");
const events = (entries: FinancialEntry[]) => calculateRecurringEntries(entries,jan,date("2027-01-31"));

test("a fill replaces one estimate while the chart keeps the entire plan", () => {
  const result = reconcile(events([fuel,fill]));
  expect(result.map(e=>e.amount)).toEqual([65,65,65,47.71]);
  const chart = spending([fuel,fill,food],jan,"Gasoline",date("2027-01-07"));
  expect(chart).toMatchObject({ actual:47.71, plan:260, due:65, count:1 });
  expect(chart.data[7].actual).toBeNull();
});
test("weekly allowance retains only unspent dollars and resets next week", () => {
  const cart = entry("Groceries · Smiths",32.42,"2027-01-02");
  const rows = events([food,cart]);
  expect(reconcile(rows,date("2027-01-03"))[0].amount).toBe(17.58);
  expect(reconcile(rows,date("2027-01-08"))).toHaveLength(5);
  expect(reconcile([...rows,entry("Groceries",23,"2027-01-03")],date("2027-01-04"))).toHaveLength(6);
});
test("nothing logged is not evidence of savings, and unrelated expenses stay separate", () => {
  const other = entry("Coffee",8,"2027-01-02");
  const rows = events([fuel,other,food]);
  expect(reconcile(rows)).toEqual(rows);
  expect(spending([fuel,other,food],jan,"All",jan)).toMatchObject({ plan:510, count:0 });
});
test("multiple purchases close to the same nicotine date leave later estimates alone", () => {
  const nic = entry("Nicotine",30,"2027-01-06","weekly");
  expect(reconcile(events([nic,entry("Nicotine",11,"2027-01-05"),entry("Nicotine",7,"2027-01-07")])).map(e=>e.amount)).toEqual([30,30,30,11,7]);
});
