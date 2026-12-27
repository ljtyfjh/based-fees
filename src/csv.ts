export type CsvScalar = string | number | bigint;
export type CsvRow = readonly CsvScalar[];

/** Encode one CSV field using RFC 4180 quoting rules. */
export function encodeCsvField(value: CsvScalar): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Encode rows as CSV with a trailing newline. Empty input produces an empty string. */
export function toCsv(rows: readonly CsvRow[]): string {
  if (rows.length === 0) return '';
  return `${rows.map((row) => row.map(encodeCsvField).join(',')).join('\r\n')}\r\n`;
}
