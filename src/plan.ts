import { computeFeeBreakdown, suggestMaxFeePerGas, type FeeBreakdownParams } from './fees';
import { suggestedGasLimit } from './gas';

export interface TransactionPlanParams extends FeeBreakdownParams {
  /** Headroom over the estimated gas usage (default 10%). */
  gasMarginBps?: bigint;
  /** Headroom over the current base fee (default 12%). */
  baseFeeMarginBps?: bigint;
  /** ETH sent with the call, in wei. */
  value?: bigint;
  /** Optional balance used to check the recommended reserve. */
  balance?: bigint;
}

export interface TransactionPlan {
  gasLimit: bigint;
  maxFeePerGas: bigint;
  /** Estimate at current fee conditions. */
  estimatedTotal: bigint;
  /** Gas-limit execution cap plus current L1 data fee and transferred value. */
  recommendedReserve: bigint;
  affordable?: boolean;
  shortfall?: bigint;
}

/** Build gas and fee caps, an estimate and a reserve recommendation in one step. */
export function createTransactionPlan(params: TransactionPlanParams): TransactionPlan {
  const value = params.value ?? 0n;
  if (value < 0n) throw new RangeError('value must be non-negative');
  if (params.balance !== undefined && params.balance < 0n) throw new RangeError('balance must be non-negative');
  const gasLimit = suggestedGasLimit(params.gasUsed, params.gasMarginBps ?? 1000n);
  const maxFeePerGas = suggestMaxFeePerGas({
    baseFeePerGas: params.baseFeePerGas,
    maxPriorityFeePerGas: params.maxPriorityFeePerGas,
    ...(params.baseFeeMarginBps === undefined ? {} : { baseFeeMarginBps: params.baseFeeMarginBps }),
  });
  const estimate = computeFeeBreakdown(params);
  const recommendedReserve = gasLimit * maxFeePerGas + estimate.l1DataFee + value;
  const affordable = params.balance === undefined ? undefined : params.balance >= recommendedReserve;
  return {
    gasLimit,
    maxFeePerGas,
    estimatedTotal: estimate.total,
    recommendedReserve,
    ...(affordable === undefined ? {} : { affordable }),
    ...(affordable === false ? { shortfall: recommendedReserve - (params.balance ?? 0n) } : {}),
  };
}

export interface RankedTransactionPlan {
  rank: number;
  originalIndex: number;
  plan: TransactionPlan;
}

/** Rank plans by estimated cost, then by recommended reserve, without mutating input. */
export function rankTransactionPlans(plans: readonly TransactionPlan[]): RankedTransactionPlan[] {
  return plans
    .map((plan, originalIndex) => ({ plan, originalIndex }))
    .sort((a, b) => {
      if (a.plan.estimatedTotal !== b.plan.estimatedTotal) {
        return a.plan.estimatedTotal < b.plan.estimatedTotal ? -1 : 1;
      }
      if (a.plan.recommendedReserve !== b.plan.recommendedReserve) {
        return a.plan.recommendedReserve < b.plan.recommendedReserve ? -1 : 1;
      }
      return a.originalIndex - b.originalIndex;
    })
    .map((entry, index) => ({ rank: index + 1, ...entry }));
}
