const pad = (n: number) => String(n).padStart(2, "0");

export const toIsoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = () => toIsoDate(new Date());

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const formatLongDate = (d: Date) =>
  capitalize(d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }));

export const formatShortDate = (iso: string) =>
  parseIsoDate(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

export const formatWeekday = (d: Date) => capitalize(d.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", ""));

export function formatWeekRange(start: Date): string {
  const end = addDays(start, 6);
  const sameMonth = start.getMonth() === end.getMonth();
  const from = start.toLocaleDateString("es-ES", sameMonth ? { day: "numeric" } : { day: "numeric", month: "long" });
  const to = end.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  return `${from} – ${to}`;
}

export const timeToMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export const minutesToTime = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 14) return "Buenos días";
  if (h < 21) return "Buenas tardes";
  return "Buenas noches";
}
