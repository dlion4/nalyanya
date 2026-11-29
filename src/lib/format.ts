/* Formatting helpers — KES, counts, tabular numbers */

export const DATA_YEAR = 2026;

export function groupDigits(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function kes(
  amount: number,
  opts: { decimals?: number; compact?: boolean; signed?: boolean } = {},
): string {
  const { decimals, compact = false, signed = false } = opts;
  const sign = amount < 0 ? "−" : signed && amount > 0 ? "+" : "";
  const abs = Math.abs(amount);
  if (compact && abs >= 1_000_000) {
    return `${sign}KES ${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (compact && abs >= 1_000) {
    return `${sign}KES ${Math.round(abs / 1_000)}K`;
  }
  if (decimals != null) {
    return `${sign}KES ${abs.toLocaleString("en-KE", {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    })}`;
  }
  return `${sign}KES ${groupDigits(abs)}`;
}

export function kesFull(amount: number): string {
  return kes(amount);
}

export function count(n: number): string {
  return groupDigits(n);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function maskPhone(phone?: string): string {
  if (!phone) return "Not on file";
  const digits = phone.replace(/\D/g, "");
  return `+${digits.slice(0, 3)} ${digits.slice(3, 4)}•• ••• ${digits.slice(-3)}`;
}

export function ageOf(birthYear: number, deathYear?: number): number {
  return (deathYear ?? DATA_YEAR) - birthYear;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function pct(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
