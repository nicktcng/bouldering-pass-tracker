export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsISO(baseDateISO: string, months: number): string {
  const [y, m, d] = baseDateISO.split('-').map(Number);
  const date = new Date(y, m - 1 + months, d);
  // Handle month-end overflow (e.g., Jan 31 + 1 month -> Feb 28)
  if (date.getDate() !== d) {
    date.setDate(0);
  }
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function addDaysISO(baseDateISO: string, days: number): string {
  const [y, m, d] = baseDateISO.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function getDaysRemaining(expiryDateISO: string): number {
  const todayStr = getTodayISO();
  const [ty, tm, td] = todayStr.split('-').map(Number);
  const [ey, em, ed] = expiryDateISO.split('-').map(Number);
  const today = new Date(ty, tm - 1, td);
  const expiry = new Date(ey, em - 1, ed);
  return Math.round((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isSameMonth(dateISO: string, refISO: string): boolean {
  return dateISO.slice(0, 7) === refISO.slice(0, 7);
}
