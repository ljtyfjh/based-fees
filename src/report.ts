import { calldataStats } from './calldata';
import { toCsv } from './csv';
import { computeFeeBreakdown, type FeeBreakdownParams, type FeeTier, type L1ComparisonRow } from './fees';
import { stringifyWithBigints } from './json';
import { formatEther, formatGwei } from './units';

export interface FeeReport {
  calldataGas: string;
  calldataBytes: number;
  zeroBytes: number;
  nonZeroBytes: number;
  l2ExecutionFeeWei: string;
  l1DataFeeWei: string;
  totalWei: string;
  totalGwei: string;
  totalEth: string;
}

/** Build a JSON-safe fee report with explicit units in every field name. */
export function createFeeReport(params: FeeBreakdownParams): FeeReport {
  const breakdown = computeFeeBreakdown(params);
  const stats = calldataStats(params.calldata);
  return {
    calldataGas: breakdown.calldataGas.toString(),
    calldataBytes: stats.bytes,
    zeroBytes: stats.zeroBytes,
    nonZeroBytes: stats.nonZeroBytes,
    l2ExecutionFeeWei: breakdown.l2ExecutionFee.toString(),
    l1DataFeeWei: breakdown.l1DataFee.toString(),
    totalWei: breakdown.total.toString(),
    totalGwei: formatGwei(breakdown.total),
    totalEth: formatEther(breakdown.total),
  };
}

/** Serialize a report with two-space indentation by default. */
export function serializeFeeReport(report: FeeReport, space = 2): string {
  return `${stringifyWithBigints(report, space)}\n`;
}

/** Render the same report as a human-readable aligned table. */
export function formatFeeReport(report: FeeReport): string {
  const rows: Array<[string, string]> = [
    ['calldata gas', `${report.calldataGas} gas`],
    ['calldata bytes', `${report.calldataBytes} bytes (${report.zeroBytes} zero, ${report.nonZeroBytes} non-zero)`],
    ['L2 execution fee', `${formatEther(BigInt(report.l2ExecutionFeeWei))} ETH`],
    ['L1 data fee', `${formatEther(BigInt(report.l1DataFeeWei))} ETH`],
    ['total', `${report.totalEth} ETH`],
    ['total (gwei)', `${report.totalGwei} gwei`],
  ];
  const width = Math.max(...rows.map(([label]) => label.length));
  return `${rows.map(([label, value]) => `${label.padEnd(width)} : ${value}`).join('\n')}\n`;
}

/** Encode an L1 base fee comparison for spreadsheets and data pipelines. */
export function l1ComparisonToCsv(rows: readonly L1ComparisonRow[]): string {
  return toCsv([
    ['l1BaseFeeWei', 'l1BaseFeeGwei', 'l1DataFeeWei', 'totalWei', 'totalEth'],
    ...rows.map((row) => [
      row.l1BaseFee,
      formatGwei(row.l1BaseFee),
      row.l1DataFee,
      row.total,
      formatEther(row.total),
    ]),
  ]);
}

/** Encode max fee tiers without losing the exact wei values. */
export function feeTiersToCsv(tiers: readonly FeeTier[]): string {
  return toCsv([
    ['marginBps', 'marginPercent', 'maxFeePerGasWei', 'maxFeePerGasGwei'],
    ...tiers.map((tier) => {
      const whole = tier.marginBps / 100n;
      const fraction = (tier.marginBps % 100n).toString().padStart(2, '0');
      return [tier.marginBps, `${whole}.${fraction}%`, tier.maxFeePerGas, formatGwei(tier.maxFeePerGas)];
    }),
  ]);
}
