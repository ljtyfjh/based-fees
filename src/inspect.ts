import { decodeErc20Call, type DecodedErc20Call } from './abi-decode';
import { calldataStats, functionSelector } from './calldata';
import { stringifyWithBigints } from './json';

export interface CalldataInspection {
  selector: string;
  type: DecodedErc20Call['type'];
  args: Record<string, string | bigint>;
  calldataBytes: number;
  zeroBytes: number;
  nonZeroBytes: number;
  calldataGas: string;
}

/** Decode an ERC-20 call and attach its byte/gas statistics. */
export function inspectErc20Calldata(data: string): CalldataInspection {
  const { type, ...args } = decodeErc20Call(data);
  const stats = calldataStats(data);
  return {
    selector: functionSelector(data),
    type,
    args,
    calldataBytes: stats.bytes,
    zeroBytes: stats.zeroBytes,
    nonZeroBytes: stats.nonZeroBytes,
    calldataGas: stats.gas.toString(),
  };
}

/** Serialize an inspection while preserving uint256 amounts exactly. */
export function serializeCalldataInspection(inspection: CalldataInspection): string {
  return `${stringifyWithBigints(inspection)}\n`;
}

/** Render an inspection as a readable field list. */
export function formatCalldataInspection(inspection: CalldataInspection): string {
  const rows: Array<[string, string]> = [
    ['selector', inspection.selector],
    ['type', inspection.type],
    ...Object.entries(inspection.args).map(([key, value]) => [key, String(value)] as [string, string]),
    ['calldata bytes', `${inspection.calldataBytes} (${inspection.zeroBytes} zero, ${inspection.nonZeroBytes} non-zero)`],
    ['calldata gas', `${inspection.calldataGas} gas`],
  ];
  const width = Math.max(...rows.map(([label]) => label.length));
  return `${rows.map(([label, value]) => `${label.padEnd(width)} : ${value}`).join('\n')}\n`;
}
