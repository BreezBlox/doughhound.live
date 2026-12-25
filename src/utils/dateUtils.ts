
import { DailyReserve, FinancialEntry, Frequency } from "@/types";

const MAX_RECURRING_ITERATIONS = 5000;

function advanceRecurringDate(date: Date, frequency: Frequency): boolean {
  switch (frequency) {
    case "weekly":
      date.setDate(date.getDate() + 7);
      return true;
    case "every-10-days":
      date.setDate(date.getDate() + 10);
      return true;
    case "bi-weekly":
      date.setDate(date.getDate() + 14);
      return true;
    case "every-4-weeks":
      date.setDate(date.getDate() + 28);
      return true;
    case "monthly":
      date.setMonth(date.getMonth() + 1);
      return true;
    default:
      return false;
  }
}

export function normalizeLocalDate(date: Date): Date {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Get the number of days in a month
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

// Get the first day of the month
export function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

// Format date as YYYY-MM-DD (local time, not UTC)
export function formatDateToYYYYMMDD(date: Date): string {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Parse a YYYY-MM-DD (ISO) string as a local date
export function parseLocalDateString(dateStr: string): Date {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  // Accepts YYYY-MM-DD and treats as local date
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // Month is zero-based
    const day = parseInt(parts[2], 10);
    if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
      return new Date();
    }
    return new Date(year, month, day);
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date() : d;
}


// Format date as Month D, YYYY
export function formatDateToMonthDayYear(date: Date): string {
  const options: Intl.DateTimeFormatOptions = { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  };
  
  return date.toLocaleDateString(undefined, options);
}

// Get days between two dates
export function getDaysBetween(startDate: Date, endDate: Date): number {
  const oneDay = 24 * 60 * 60 * 1000; // hours*minutes*seconds*milliseconds
  const diffDays = Math.round(Math.abs((startDate.getTime() - endDate.getTime()) / oneDay));
  return diffDays;
}

// Calculate the next occurrence of a recurring entry
export function getNextOccurrence(entry: FinancialEntry, currentDate: Date): Date | null {
  const normalizedCurrent = normalizeLocalDate(currentDate);
  if (entry.frequency === 'one-time') {
    return normalizeLocalDate(entry.date);
  }
  
  const entryDate = normalizeLocalDate(entry.date);
  const nextDate = new Date(entryDate);
  let iterations = 0;

  while (nextDate < normalizedCurrent) {
    if (iterations >= MAX_RECURRING_ITERATIONS) {
      console.warn("getNextOccurrence exceeded max iterations", { entryId: entry.id, frequency: entry.frequency });
      return null;
    }
    if (!advanceRecurringDate(nextDate, entry.frequency)) {
      console.warn("Unsupported recurrence frequency", { entryId: entry.id, frequency: entry.frequency });
      return null;
    }
    iterations += 1;
  }
  
  return nextDate;
}

// Calculate all occurrences of recurring entries within a date range
export function calculateRecurringEntries(
  entries: FinancialEntry[],
  startDate: Date,
  endDate: Date
): FinancialEntry[] {
  const allEntries: FinancialEntry[] = [];
  const rangeStart = normalizeLocalDate(startDate);
  const rangeEnd = normalizeLocalDate(endDate);
  
  entries.forEach(entry => {
    // Set to collect all unique occurrence dates
    const occurrenceDates = new Set<string>();

    // Add recurrence-generated dates (including one-time logic)
    const currentDate = normalizeLocalDate(entry.date);
    if (entry.frequency === 'one-time') {
      if (currentDate >= rangeStart && currentDate <= rangeEnd) {
        occurrenceDates.add(formatDateToYYYYMMDD(currentDate));
      }
    } else {
      const normalizedStopDate = entry.stopDate ? normalizeLocalDate(entry.stopDate) : null;
      const effectiveEndDate = normalizedStopDate && normalizedStopDate < rangeEnd
        ? normalizedStopDate
        : rangeEnd;
      let occurrenceCount = 0;
      let iterations = 0;
      while (currentDate <= effectiveEndDate) {
        if (iterations >= MAX_RECURRING_ITERATIONS) {
          console.warn("calculateRecurringEntries exceeded max iterations", {
            entryId: entry.id,
            frequency: entry.frequency,
          });
          break;
        }
        if (entry.occurrenceLimit && occurrenceCount >= entry.occurrenceLimit) {
          break;
        }
        if (currentDate >= rangeStart) {
          occurrenceDates.add(formatDateToYYYYMMDD(currentDate));
          occurrenceCount++;
        }
        if (!advanceRecurringDate(currentDate, entry.frequency)) {
          console.warn("Unsupported recurrence frequency", { entryId: entry.id, frequency: entry.frequency });
          break;
        }
        iterations += 1;
      }
    }

    // Add customDates (if any)
    if (entry.customDates && entry.customDates.length > 0) {
      entry.customDates.forEach(dateStr => {
        const customDate = parseLocalDateString(dateStr);
        if (customDate >= rangeStart && customDate <= rangeEnd) {
          occurrenceDates.add(dateStr);
        }
      });
    }

    // For each unique date, push an entry
    occurrenceDates.forEach(dateStr => {
      const dateObj = parseLocalDateString(dateStr);
      allEntries.push({
        ...entry,
        id: `${entry.id}-${dateStr}`,
        date: dateObj
      });
    });
  });
  
  return allEntries;
}

// Calculate daily reserves based on all entries
export function calculateDailyReserves(
  entries: FinancialEntry[],
  startDate: Date,
  endDate: Date
): DailyReserve[] {
  const dailyReserves: DailyReserve[] = [];
  const rangeStart = normalizeLocalDate(startDate);
  const rangeEnd = normalizeLocalDate(endDate);
  const currentDate = new Date(rangeStart);
  let cumulativeReserve = 0;
  
  // Create a map of entries by date
  const entriesByDate: Record<string, FinancialEntry[]> = {};
  entries.forEach(entry => {
    const dateKey = formatDateToYYYYMMDD(normalizeLocalDate(entry.date));
    if (!entriesByDate[dateKey]) {
      entriesByDate[dateKey] = [];
    }
    entriesByDate[dateKey].push(entry);
  });
  
  // Calculate reserve for each day
  while (currentDate <= rangeEnd) {
    const dateKey = formatDateToYYYYMMDD(currentDate);
    const dayEntries = entriesByDate[dateKey] || [];
    
    // Update cumulative reserve based on the day's entries
    dayEntries.forEach(entry => {
      if (entry.type === 'paycheck') {
        cumulativeReserve += entry.amount;
      } else if (entry.type === 'bill' || entry.type === 'purchase') {
        cumulativeReserve -= entry.amount;
      }
    });
    
    dailyReserves.push({
      date: new Date(currentDate),
      reserve: cumulativeReserve,
      entries: dayEntries
    });
    
    // Move to the next day
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  return dailyReserves;
}

export function getMonthName(month: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month];
}
