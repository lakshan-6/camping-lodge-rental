export const DAY_MS = 86_400_000;
// Sri Lanka uses UTC+05:30 year-round.
export const today = () => new Date(Date.now() + 19_800_000).toISOString().slice(0, 10);
export const nextDate = (date: string) => new Date(Date.parse(date) + DAY_MS).toISOString().slice(0, 10);
export type RentalDates = [pickup: string, returnDate: string];
export type RentalDateSelection = {
  dates: RentalDates;
  selected: [pickup: boolean, returnDate: boolean];
};

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function validRentalDates(pickup: unknown, returnDate: unknown, currentDay: string) {
  return (
    isCalendarDate(pickup) &&
    isCalendarDate(returnDate) &&
    pickup >= currentDay &&
    returnDate > pickup &&
    Date.parse(returnDate) - Date.parse(pickup) <= 90 * DAY_MS
  );
}

export function restoreRentalDates(saved: unknown, currentDay: string): RentalDates {
  if (Array.isArray(saved) && validRentalDates(saved[0], saved[1], currentDay)) {
    return [saved[0], saved[1]];
  }
  return [currentDay, nextDate(currentDay)];
}

export function restoreRentalDateSelection(
  saved: unknown,
  currentDay: string,
  confirmation: string | null = null,
): RentalDateSelection {
  const dates = restoreRentalDates(saved, currentDay);
  const confirmed =
    Array.isArray(saved) &&
    validRentalDates(saved[0], saved[1], currentDay) &&
    confirmation === dates.join('/');
  return { dates, selected: [confirmed, confirmed] };
}
