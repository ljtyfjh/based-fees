export interface ReceiptFeeParams {
  /** Actual gas consumed, as reported by the transaction receipt. */
  gasUsed: bigint;
  /** Effective gas price paid, as reported by the receipt. */
  effectiveGasPrice: bigint;
  /** L1 data fee charged by an OP Stack chain, if available. */
  l1Fee?: bigint;
}

export interface ReceiptFee {
  l2ExecutionFee: bigint;
  l1Fee: bigint;
  /** Total amount deducted for fees, including the OP Stack L1 fee. */
  total: bigint;
}

function assertNonNegative(value: bigint, label: string): void {
  if (value < 0n) throw new RangeError(`${label} must be non-negative`);
}

/** Compute the actual fee from receipt fields instead of an estimate. */
export function computeReceiptFee(params: ReceiptFeeParams): ReceiptFee {
  assertNonNegative(params.gasUsed, 'gasUsed');
  assertNonNegative(params.effectiveGasPrice, 'effectiveGasPrice');
  const l1Fee = params.l1Fee ?? 0n;
  assertNonNegative(l1Fee, 'l1Fee');
  const l2ExecutionFee = params.gasUsed * params.effectiveGasPrice;
  return { l2ExecutionFee, l1Fee, total: l2ExecutionFee + l1Fee };
}
