export {
  ZERO_BYTE_GAS,
  NON_ZERO_BYTE_GAS,
  calldataGas,
  calldataGasBreakdown,
  calldataStats,
  functionSelector,
  isHex,
  joinHex,
  normalizeHex,
  type CalldataStats,
  toBytes,
  type CalldataGasBreakdown,
} from './calldata';

export {
  ERC20_SELECTORS,
  MAX_UINT256,
  UNLIMITED_APPROVAL_THRESHOLD,
  decodeAddress,
  decodeUint256,
  isUnlimitedApproval,
  encodeAddress,
  encodeUint256,
  erc20Allowance,
  erc20Approve,
  erc20BalanceOf,
  erc20BatchTransfer,
  erc20Transfer,
  erc20TransferFrom,
  type Erc20TransferRequest,
} from './abi';

export {
  GAS_PRESETS,
  gasPreset,
  gasPresetNames,
  suggestedGasLimit,
  validateGasLimit,
  type GasLimitIssue,
  type GasLimitParams,
  type GasLimitValidation,
  type GasPreset,
  type GasPresetName,
} from './gas';

export {
  DEFAULT_L1_FEE_OVERHEAD,
  DEFAULT_L1_FEE_SCALAR,
  L1_FEE_SCALAR_DECIMALS,
  computeFeeBreakdown,
  computeL1DataFee,
  computeL2ExecutionFee,
  compareL1BaseFees,
  checkAffordability,
  computeCappedL2ExecutionFee,
  maxTransactionCost,
  type CappedL2ExecutionFee,
  type CappedL2ExecutionFeeParams,
  type AffordabilityParams,
  type AffordabilityResult,
  type L1ComparisonRow,
  type MaxCostParams,
  effectiveGasPrice,
  validateFeeCaps,
  suggestMaxFeePerGas,
  suggestMaxFeePerGasTiers,
  DEFAULT_BASE_FEE_MARGIN_BPS,
  DEFAULT_FEE_TIER_MARGINS_BPS,
  type FeeSuggestionParams,
  type FeeTier,
  type FeeTierParams,
  type FeeBreakdown,
  type FeeBreakdownParams,
  type FeeCapIssue,
  type FeeCapParams,
  type FeeCapValidation,
  type L1DataFeeParams,
  type L2ExecutionFeeParams,
} from './fees';

export {
  assessErc20Approval,
  type ApprovalAssessment,
  type ApprovalAssessmentParams,
  type ApprovalFinding,
  type ApprovalFindingCode,
} from './approval';

export {
  allocateBudget,
  type BudgetAllocationParams,
} from './allocation';

export {
  createTransactionPlan,
  rankTransactionPlans,
  type RankedTransactionPlan,
  type TransactionPlan,
  type TransactionPlanParams,
} from './plan';

export {
  formatCalldataInspection,
  inspectErc20Calldata,
  serializeCalldataInspection,
  type CalldataInspection,
} from './inspect';

export {
  decodeErc20Transfer,
  decodeErc20Approve,
  decodeErc20Call,
  type DecodedErc20Call,
  type DecodedErc20Approval,
  type DecodedErc20Transfer,
} from './abi-decode';

export {
  summarizeErc20Batch,
  type Erc20BatchSummary,
} from './batch';

export {
  parseDecimalRatio,
  fiatBudgetToWei,
  quoteNativeTokenInFiat,
  type FiatBudgetParams,
  type DecimalRatio,
  type FiatQuote,
  type FiatQuoteParams,
  type RoundingMode,
} from './fiat';

export {
  CLI_EXIT_CODES,
  cliExitCode,
  formatCliError,
} from './cli-error';

export {
  encodeCsvField,
  toCsv,
  type CsvRow,
  type CsvScalar,
} from './csv';

export {
  createFeeReport,
  feeTiersToCsv,
  formatFeeReport,
  l1ComparisonToCsv,
  serializeFeeReport,
  type FeeReport,
} from './report';

export {
  parseEstimateConfig,
} from './config';

export {
  parseJsonRecord,
  stringifyWithBigints,
} from './json';

export {
  BASE_MAINNET,
  BASE_SEPOLIA,
  CHAIN_PRESETS,
  chainPresetNames,
  defineChainPreset,
  resolveChainPreset,
  type ChainPreset,
  type NativeCurrency,
} from './chains';

export {
  compareL2BaseFees,
  type L2ComparisonRow,
} from './compare-l2';

export {
  maxAffordableGas,
  type AffordableGasParams,
} from './budget';

export {
  reconcileFeeAllowance,
  type FeeAllowanceParams,
  type FeeAllowanceReconciliation,
} from './allowance';

export {
  computeReceiptFee,
  type ReceiptFee,
  type ReceiptFeeParams,
} from './receipt';

export {
  BPS_DENOMINATOR,
  MAX_UNIT_DECIMALS,
  formatEther,
  formatGwei,
  formatGroupedUnits,
  formatUnits,
  gweiToWei,
  parseEther,
  parseGwei,
  parseUnits,
  splitByBps,
  weiToEther,
  weiToGwei,
  type BpsSplit,
} from './units';
