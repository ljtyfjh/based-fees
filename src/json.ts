/** JSON.stringify with bigint values encoded as decimal strings. */
export function stringifyWithBigints(value: unknown, space = 2): string {
  return JSON.stringify(
    value,
    (_key, nested: unknown) => (typeof nested === 'bigint' ? nested.toString() : nested),
    space,
  );
}

/** Parse JSON and require a plain object at the top level. */
export function parseJsonRecord(text: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new SyntaxError(`invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('expected a JSON object at the top level');
  }
  return value as Record<string, unknown>;
}
