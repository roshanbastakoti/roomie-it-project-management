const DAY = 24 * 60 * 60 * 1000;

function toISO(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function isoInDays(days: number) {
  return toISO(new Date(startOfToday().getTime() + days * DAY));
}

export function daysFromToday(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - startOfToday().getTime()) / DAY);
}

export function formatDue(iso: string) {
  const diff = daysFromToday(iso);
  if (diff < 0) return 'Overdue';
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatMoney(amount: number) {
  return `$${amount.toFixed(2)}`;
}

// For timestamps like createdAt: "Today", "Yesterday", "Mon 6 Oct"
export function formatDay(isoTimestamp: string) {
  const d = new Date(isoTimestamp);
  const diff = daysFromToday(toISO(d));
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
}

export const formatCents = (cents: number) => formatMoney(cents / 100);

export function addDays(iso: string, days: number) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(y, m - 1, d + days));
}

// Days until the coming Sunday (bin night in a lot of Sydney councils is Sunday/Monday).
export const daysUntilSunday = () => (7 - new Date().getDay()) % 7 || 7;

// Same day n months later, clamped to the end of shorter months (31 Jan + 1 month = 28/29 Feb).
export function addMonths(iso: string, months: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1 + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d, lastDay));
  return toISO(target);
}

// "Tue 2 Dec 2026"
export function formatLongDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

// A real calendar date written as YYYY-MM-DD (rejects 2026-02-30).
export function isValidISODate(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}
