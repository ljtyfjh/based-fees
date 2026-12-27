import { calldataGasBreakdown } from './calldata';
import { BPS_DENOMINATOR } from './units';

/** Default L1 data fee overhead used by OP Stack chains (pre-Ecotone). */
export const DEFAULT_L1_FEE_OVERHEAD = 188n;
/** Default L1 data fee scalar used by Base (6 decimals). */
export const DEFAULT_L1_FEE_SCALAR = 684000n;
/** Decimal precision applied to the L1 data fee scalar. */
export const L1_FEE_SCALAR_DECIMALS = 1_000_000n;

export interface L2ExecutionFeeParams {
  /** Gas consumed by the transaction on L2. */
  gasUsed: bigint;
  /** Base fee per gas of the L2 block, in wei. */
  baseFeePerGas: bigint;
  /** Priority fee the sender is willing to pay, in wei. */
  maxPriorityFeePerGas: bigint;
}

export interface L1DataFeeParams {
  /** Calldata gas of the transaction (zeroBytes * 4 + nonZeroBytes * 16). */
  calldataGas: bigint;
  /** L1 base fee per gas, in wei. */
  l1BaseFee: bigint;
  /** Fixed overhead added to calldata gas. */
  overhead?: bigint;
  /** Fee scalar applied to the L1 cost, with L1_FEE_SCALAR_DECIMALS precision. */
  scalar?: bigint;
}

export interface FeeBreakdownParams extends L2ExecutionFeeParams, Omit<L1DataFeeParams, 'calldataGas'> {
  /** Raw calldata of the transaction, as bytes or a 0x-prefixed hex string. */
  calldata: Uint8Array | string;
}

export interface FeeBreakdown {
  /** Fee paid for L2 execution, in wei. */
  l2ExecutionFee: bigint;
  /** Fee paid for posting the transaction data to L1, in wei. */
  l1DataFee: bigint;
  /** Calldata gas derived from the transaction data. */
  calldataGas: bigint;
  /** l2ExecutionFee + l1DataFee, in wei. */
  total: bigint;
}

function assertNonNegative(value: bigint, label: string): void {
  if (value < 0n) throw new RangeError(`${label} must be non-negative`);
}

/** Effective gas price: base fee plus priority fee, in wei. */
export function effectiveGasPrice(params: Pick<L2ExecutionFeeParams, 'baseFeePerGas' | 'maxPriorityFeePerGas'>): bigint {
  assertNonNegative(params.baseFeePerGas, 'baseFeePerGas');
  assertNonNegative(params.maxPriorityFeePerGas, 'maxPriorityFeePerGas');
  return params.baseFeePerGas + params.maxPriorityFeePerGas;
}

/** L2 execution fee: gasUsed * (baseFeePerGas + maxPriorityFeePerGas), in wei. */
export function computeL2ExecutionFee(params: L2ExecutionFeeParams): bigint {
  assertNonNegative(params.gasUsed, 'gasUsed');
  return params.gasUsed * effectiveGasPrice(params);
}

/**
 * L1 data fee for OP Stack chains (pre-Ecotone formula):
 * (calldataGas + overhead) * l1BaseFee * scalar / 1e6
 */
export function computeL1DataFee(params: L1DataFeeParams): bigint {
  assertNonNegative(params.calldataGas, 'calldataGas');
  assertNonNegative(params.l1BaseFee, 'l1BaseFee');
  const overhead = params.overhead ?? DEFAULT_L1_FEE_OVERHEAD;
  const scalar = params.scalar ?? DEFAULT_L1_FEE_SCALAR;
  assertNonNegative(overhead, 'overhead');
  assertNonNegative(scalar, 'scalar');
  return ((params.calldataGas + overhead) * params.l1BaseFee * scalar) / L1_FEE_SCALAR_DECIMALS;
}

/** Full fee breakdown for an L2 transaction: execution fee, L1 data fee and total. */
export function computeFeeBreakdown(params: FeeBreakdownParams): FeeBreakdown {
  const { calldataGas } = calldataGasBreakdown(params.calldata);
  const l2ExecutionFee = computeL2ExecutionFee(params);
  const l1DataFee = computeL1DataFee({
    calldataGas,
    l1BaseFee: params.l1BaseFee,
    ...(params.overhead === undefined ? {} : { overhead: params.overhead }),
    ...(params.scalar === undefined ? {} : { scalar: params.scalar }),
  });
  return {
    l2ExecutionFee,
    l1DataFee,
    calldataGas,
    total: l2ExecutionFee + l1DataFee,
  };
}

export type FeeCapIssue = 'priority-fee-exceeds-max-fee' | 'max-fee-below-base-fee';

export interface FeeCapParams {
  /** Absolute fee cap the sender accepts, in wei (EIP-1559 maxFeePerGas). */
  maxFeePerGas: bigint;
  /** Tip the sender offers to the block producer, in wei. */
  maxPriorityFeePerGas: bigint;
  /** Base fee of the L2 block, in wei. */
  baseFeePerGas: bigint;
}

export interface FeeCapValidation {
  /** True when no issue was detected. */
  ok: boolean;
  /** Problems found while validating the fee caps. */
  issues: FeeCapIssue[];
  /** baseFeePerGas + maxPriorityFeePerGas, in wei. */
  effectiveGasPrice: bigint;
  /** What the sender can actually pay: the effective price capped by maxFeePerGas. */
  clampedGasPrice: bigint;
}

/**
 * Validate EIP-1559 fee caps and derive the price the sender can actually pay.
 *
 * A transaction whose max fee is below the block base fee cannot be included,
 * and a priority fee above the absolute cap is meaningless.
 */
export function validateFeeCaps(params: FeeCapParams): FeeCapValidation {
  assertNonNegative(params.maxFeePerGas, 'maxFeePerGas');
  assertNonNegative(params.maxPriorityFeePerGas, 'maxPriorityFeePerGas');
  assertNonNegative(params.baseFeePerGas, 'baseFeePerGas');

  const issues: FeeCapIssue[] = [];
  if (params.maxPriorityFeePerGas > params.maxFeePerGas) issues.push('priority-fee-exceeds-max-fee');
  if (params.maxFeePerGas < params.baseFeePerGas) issues.push('max-fee-below-base-fee');

  const effectiveGasPrice = params.baseFeePerGas + params.maxPriorityFeePerGas;
  const clampedGasPrice = effectiveGasPrice > params.maxFeePerGas ? params.maxFeePerGas : effectiveGasPrice;

  return { ok: issues.length === 0, issues, effectiveGasPrice, clampedGasPrice };
}

/** Default safety margin added on top of the base fee when suggesting a max fee (12%). */
export const DEFAULT_BASE_FEE_MARGIN_BPS = 1200n;

export interface FeeSuggestionParams {
  /** Base fee of the L2 block the transaction targets, in wei. */
  baseFeePerGas: bigint;
  /** Tip the sender is willing to pay, in wei. */
  maxPriorityFeePerGas: bigint;
  /** Extra headroom over the base fee, in basis points (0-10000). */
  baseFeeMarginBps?: bigint;
}

/**
 * Suggest a `maxFeePerGas` value that keeps the transaction includable if the
 * base fee rises: `baseFee * (1 + margin) + priorityFee`, rounded down.
 */
export function suggestMaxFeePerGas(params: FeeSuggestionParams): bigint {
  assertNonNegative(params.baseFeePerGas, 'baseFeePerGas');
  assertNonNegative(params.maxPriorityFeePerGas, 'maxPriorityFeePerGas');
  const margin = params.baseFeeMarginBps ?? DEFAULT_BASE_FEE_MARGIN_BPS;
  if (margin < 0n || margin > BPS_DENOMINATOR) {
    throw new RangeError('baseFeeMarginBps must be between 0 and 10000');
  }
  const paddedBaseFee = (params.baseFeePerGas * (BPS_DENOMINATOR + margin)) / BPS_DENOMINATOR;
  return paddedBaseFee + params.maxPriorityFeePerGas;
}

/** Margins used by `suggestMaxFeePerGasTiers`: 6%, 12% and 24% headroom. */
export const DEFAULT_FEE_TIER_MARGINS_BPS = [600n, 1200n, 2400n] as const;

export interface FeeTier {
  /** Headroom applied on top of the base fee, in basis points. */
  marginBps: bigint;
  /** Suggested max fee per gas for this margin, in wei. */
  maxFeePerGas: bigint;
}

export interface FeeTierParams extends FeeSuggestionParams {
  /** Margins to evaluate; defaults to DEFAULT_FEE_TIER_MARGINS_BPS. */
  marginsBps?: readonly bigint[];
}

/** Suggest several max fee caps at once so callers can offer tiers to users. */
export function suggestMaxFeePerGasTiers(params: FeeTierParams): FeeTier[] {
  const margins = params.marginsBps ?? DEFAULT_FEE_TIER_MARGINS_BPS;
  return margins.map((marginBps) => ({
    marginBps,
    maxFeePerGas: suggestMaxFeePerGas({
      baseFeePerGas: params.baseFeePerGas,
      maxPriorityFeePerGas: params.maxPriorityFeePerGas,
      baseFeeMarginBps: marginBps,
    }),
  }));
}

export interface L1ComparisonRow {
  /** L1 base fee used for this row, in wei. */
  l1BaseFee: bigint;
  /** L1 data fee at this base fee, in wei. */
  l1DataFee: bigint;
  /** Execution fee plus L1 data fee, in wei. */
  total: bigint;
}

/** Same transaction priced against several L1 base fees, so callers can compare. */
export function compareL1BaseFees(
  params: Omit<FeeBreakdownParams, 'l1BaseFee'>,
  l1BaseFees: readonly bigint[],
): L1ComparisonRow[] {
  return l1BaseFees.map((l1BaseFee) => {
    const breakdown = computeFeeBreakdown({ ...params, l1BaseFee });
    return { l1BaseFee, l1DataFee: breakdown.l1DataFee, total: breakdown.total };
  });
}

export interface MaxCostParams {
  gasUsed: bigint;
  /** Absolute cap per gas, in wei: the worst case price. */
  maxFeePerGas: bigint;
  /** ETH sent with the call, in wei. */
  value?: bigint;
}

/** Worst case wei a transaction can cost: gasUsed * maxFeePerGas + value. */
export function maxTransactionCost(params: MaxCostParams): bigint {
  assertNonNegative(params.gasUsed, 'gasUsed');
  assertNonNegative(params.maxFeePerGas, 'maxFeePerGas');
  const value = params.value ?? 0n;
  assertNonNegative(value, 'value');
  return params.gasUsed * params.maxFeePerGas + value;
}

export interface AffordabilityParams extends MaxCostParams {
  /** Sender balance, in wei. */
  balance: bigint;
}

export interface AffordabilityResult {
  /** Worst case cost of the transaction, in wei. */
  maxCost: bigint;
  affordable: boolean;
  /** How much more wei is needed, or 0 when affordable. */
  shortfall: bigint;
}

/** Check whether a balance covers the worst case cost of a transaction. */
export function checkAffordability(params: AffordabilityParams): AffordabilityResult {
  assertNonNegative(params.balance, 'balance');
  const maxCost = maxTransactionCost(params);
  const affordable = params.balance >= maxCost;
  return { maxCost, affordable, shortfall: affordable ? 0n : maxCost - params.balance };
}

export interface CappedL2ExecutionFeeParams extends FeeCapParams {
  gasUsed: bigint;
}

export interface CappedL2ExecutionFee {
  /** Fee using the EIP-1559 price actually paid by the sender. */
  l2ExecutionFee: bigint;
  /** min(baseFeePerGas + maxPriorityFeePerGas, maxFeePerGas). */
  gasPrice: bigint;
  validation: FeeCapValidation;
}

/** Price L2 execution with the EIP-1559 fee cap applied, not just base fee plus tip. */
export function computeCappedL2ExecutionFee(params: CappedL2ExecutionFeeParams): CappedL2ExecutionFee {
  assertNonNegative(params.gasUsed, 'gasUsed');
  const validation = validateFeeCaps(params);
  return {
    l2ExecutionFee: params.gasUsed * validation.clampedGasPrice,
    gasPrice: validation.clampedGasPrice,
    validation,
  };
}
