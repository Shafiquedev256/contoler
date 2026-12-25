export const utc = (value?: string | null) =>
  value ? `${new Date(value).toISOString().slice(0, 16).replace('T', ' ')} UTC` : '—';

export const price = (value: number | undefined | null, digits = 5) =>
  value === undefined || value === null ? '—' : value.toFixed(digits);

export function ago(value?: string | null): string {
  if (!value) return 'never';
  const s = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (s < 90) return `${s}s ago`;
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 172800) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}
