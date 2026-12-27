import { computeFeeBreakdown, type FeeBreakdownParams } from './fees';

export interface L2ComparisonRow {
  /** L2 base fee used for this row, in wei. */
  baseFeePerGas: bigint;
  /** Execution fee at this base fee, in wei. */
  l2ExecutionFee: bigint;
  /** Execution fee plus the unchanged L1 data fee, in wei. */
  total: bigint;
}

/** Compare one transaction across several L2 base fee scenarios. */
export function compareL2BaseFees(
  params: Omit<FeeBreakdownParams, 'baseFeePerGas'>,
  baseFees: readonly bigint[],
): L2ComparisonRow[] {
  return baseFees.map((baseFeePerGas) => {
    const breakdown = computeFeeBreakdown({ ...params, baseFeePerGas });
    return { baseFeePerGas, l2ExecutionFee: breakdown.l2ExecutionFee, total: breakdown.total };
  });
}
