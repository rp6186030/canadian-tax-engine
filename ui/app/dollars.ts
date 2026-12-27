import { parseDollars } from '../../engine/money';

// Strip only unambiguous Canadian grouping. Never convert a dollar amount to a float.
export function dollars(text: string): string | undefined {
  const match = /^(-?)(?: *\$)? *(\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?: \d{3})+)(?:\.(\d{1,2}))?$/
    .exec(text.trim().replace(/[\u00a0\u202f]/g, ' '));
  if (!match) return;
  const whole = match[2]!.replace(/[ ,]/g, '').replace(/^0+(?=\d)/, '');
  if (whole.length > 14) return;
  const amount = match[1] + whole + '.' + (match[3] ?? '').padEnd(2, '0');
  try { parseDollars(amount); return amount; } catch { return; }
}
