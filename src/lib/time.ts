export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => n.toString().padStart(2, '0');

export function formatMinutes(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function formatTime(epochMs: number): string {
  const d = new Date(epochMs);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function minutesToDate(minutes: number): Date {
  const d = new Date();
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}

export function dateToMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** "45 min", "1 h", "1 h 30 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h > 0 && `${h} h`, (m > 0 || h === 0) && `${m} min`].filter(Boolean).join(' ');
}

/** "Mon–Fri", "Every day", "Mon, Wed, Sat" ... */
export function formatDays(days: number[]): string {
  if (days.length === 0) return 'No days';
  if (days.length === 7) return 'Every day';
  const set = new Set(days);
  // Monday-first order reads more naturally for ranges.
  const order = [1, 2, 3, 4, 5, 6, 0];
  const picked = order.filter((d) => set.has(d));
  const isRun = picked.every((d, i) => i === 0 || order.indexOf(d) === order.indexOf(picked[i - 1]) + 1);
  if (isRun && picked.length >= 3) {
    return `${DAY_LABELS[picked[0]]}–${DAY_LABELS[picked[picked.length - 1]]}`;
  }
  return picked.map((d) => DAY_LABELS[d]).join(', ');
}

export function formatSchedule(startMinutes: number, endMinutes: number, days: number[]): string {
  const overnight = endMinutes <= startMinutes ? ' (overnight)' : '';
  return `${formatDays(days)}, ${formatMinutes(startMinutes)}–${formatMinutes(endMinutes)}${overnight}`;
}
