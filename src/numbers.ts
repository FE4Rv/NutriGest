export function parseDecimal(text: string | null | undefined): number | null {
  if (text == null) return null;
  const cleaned = text.trim().replace(",", ".");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function formatDecimal(n: number | null | undefined, decimals = 1): string {
  if (n == null) return "—";
  return n.toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: decimals });
}

export const decimalToInput = (n: number | null | undefined) => (n == null ? "" : formatDecimal(n, 2));
