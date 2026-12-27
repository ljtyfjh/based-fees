import { isHex, normalizeHex } from './calldata';
import type { FeeBreakdownParams } from './fees';
import { parseJsonRecord } from './json';

const ALLOWED_FIELDS = new Set([
  'gasUsed',
  'baseFeePerGas',
  'maxPriorityFeePerGas',
  'l1BaseFee',
  'calldata',
  'overhead',
  'scalar',
]);

function readBigint(record: Record<string, unknown>, field: string, required: true): bigint;
function readBigint(record: Record<string, unknown>, field: string, required: false): bigint | undefined;
function readBigint(record: Record<string, unknown>, field: string, required: boolean): bigint | undefined {
  const value = record[field];
  if (value === undefined) {
    if (required) throw new TypeError(`missing required field: ${field}`);
    return undefined;
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0) throw new TypeError(`${field} must be a non-negative safe integer`);
    return BigInt(value);
  }
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new TypeError(`${field} must be a decimal string or non-negative safe integer`);
  }
  return BigInt(value);
}

/** Parse and validate a JSON estimate configuration. */
export function parseEstimateConfig(text: string): FeeBreakdownParams {
  const record = parseJsonRecord(text);
  const unknown = Object.keys(record).filter((field) => !ALLOWED_FIELDS.has(field));
  if (unknown.length > 0) throw new TypeError(`unknown estimate field(s): ${unknown.join(', ')}`);

  const calldataValue = record.calldata ?? '0x';
  if (typeof calldataValue !== 'string' || !isHex(calldataValue)) {
    throw new TypeError('calldata must be an even-length hex string');
  }
  const overhead = readBigint(record, 'overhead', false);
  const scalar = readBigint(record, 'scalar', false);
  return {
    gasUsed: readBigint(record, 'gasUsed', true),
    baseFeePerGas: readBigint(record, 'baseFeePerGas', true),
    maxPriorityFeePerGas: readBigint(record, 'maxPriorityFeePerGas', true),
    l1BaseFee: readBigint(record, 'l1BaseFee', true),
    calldata: normalizeHex(calldataValue),
    ...(overhead === undefined ? {} : { overhead }),
    ...(scalar === undefined ? {} : { scalar }),
  };
}
