import { addDays, differenceInCalendarDays, endOfMonth, startOfMonth, startOfDay } from "date-fns";
import type { FinancialEntry } from "../types";
import { calculateRecurringEntries, formatDateToYYYYMMDD as key } from "./dateUtils";

export const categories = ["Gasoline", "Nicotine", "Groceries"] as const;
export type Category = typeof categories[number];
export function category(e: FinancialEntry) {
  if (e.type === "paycheck") return;
  const label = e.name.split(" · ")[0].trim().toLowerCase();
  return categories.find(c => c.toLowerCase() === label);
}

function planned(e: FinancialEntry) {
  return e.type === "bill" && category(e) &&
    (e.frequency === "weekly" || e.frequency === "every-10-days");
}
function recorded(e: FinancialEntry) {
  return e.type === "purchase" && e.frequency === "one-time" && category(e);
}

// Match fuel and nicotine to the nearest planned day within half a cycle.
// Groceries instead use a weekly allowance starting on the scheduled day.
export function reconcile(events: FinancialEntry[], today = new Date()) {
  const plans = events.filter(planned);
  const paid = new Map<FinancialEntry, number>();
  for (const actual of events.filter(recorded)) {
    const name = category(actual);
    let best: FinancialEntry | undefined;
    let distance = Infinity;
    for (const plan of plans) {
      if (category(plan) !== name) continue;
      const days = differenceInCalendarDays(actual.date, plan.date);
      const span = plan.frequency === "weekly" ? 7 : 10;
      const fits = name === "Groceries" ? days >= 0 && days < span : Math.abs(days) <= Math.floor(span / 2);
      if (fits && Math.abs(days) < distance) {
        best = plan;
        distance = Math.abs(days);
      }
    }
    if (best) paid.set(best, (paid.get(best) || 0) + Math.round(actual.amount * 100));
  }
  return events.flatMap(e => {
    const cents = paid.get(e);
    if (!cents) return [e];
    if (category(e) !== "Groceries") return [];
    const remaining = Math.round(e.amount * 100) - cents;
    const days = differenceInCalendarDays(today, e.date);
    if (remaining <= 0 || days >= (e.frequency === "weekly" ? 7 : 10)) return [];
    return [{ ...e, amount: remaining / 100, name: "Groceries (remaining)", date: days > 0 ? startOfDay(today) : e.date }];
  });
}

export function spending(entries: FinancialEntry[], month: Date, filter: Category | "All", today = new Date()) {
  const start = startOfMonth(month), end = endOfMonth(month);
  const events = calculateRecurringEntries(entries.filter(e => (planned(e) || recorded(e)) &&
    (filter === "All" || category(e) === filter)), start, end);
  let plan = 0, actual = 0, count = 0, due = 0;
  const data = [];
  for (let day = start; day <= end; day = addDays(day, 1)) {
    for (const e of events) {
      if (key(day) !== key(e.date)) continue;
      if (planned(e)) plan += Math.round(e.amount * 100);
      else if (day <= today) { actual += Math.round(e.amount * 100); count++; }
    }
    if (day <= today) due = plan;
    data.push({ day: day.getDate(), plan: plan / 100, actual: day <= today ? actual / 100 : null });
  }
  return { data, plan: plan / 100, actual: actual / 100, count, due: due / 100 };
}
