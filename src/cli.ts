import { erc20Approve, erc20Transfer } from './abi';
import { assessErc20Approval } from './approval';
import { calldataStats, isHex, normalizeHex } from './calldata';
import { parseEstimateConfig } from './config';
import { compareL1BaseFees, computeFeeBreakdown, suggestMaxFeePerGas, suggestMaxFeePerGasTiers } from './fees';
import { quoteNativeTokenInFiat } from './fiat';
import { createFeeReport, feeTiersToCsv, formatFeeReport, l1ComparisonToCsv, serializeFeeReport } from './report';
import { formatCalldataInspection, inspectErc20Calldata, serializeCalldataInspection } from './inspect';
import { stringifyWithBigints } from './json';
import { createTransactionPlan } from './plan';
import { gasPreset, gasPresetNames, suggestedGasLimit, validateGasLimit, type GasPresetName } from './gas';
import { formatEther, formatGwei, parseGwei, parseUnits } from './units';

export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UsageError';
  }
}

export const USAGE = `based-fees — estimate Base (OP Stack) L2 transaction fees

Usage:
  based-fees estimate [options]
  based-fees suggest --base-fee <gwei> [options]
  based-fees compare --base-fee <gwei> --l1-base-fees <list> [options]
  based-fees units <wei|gwei|ether> <value>
  based-fees inspect <calldata> [--json]
  based-fees plan --base-fee <gwei> --l1-base-fee <gwei> [options]
  based-fees approve-check --current <wei> --next <wei> [--reset-required]

estimate options:
  --gas-used <n>          Gas consumed on L2 (or use --gas-preset)
  --gas-preset <name>     Gas preset: ${gasPresetNames().join(', ')}
  --base-fee <gwei>       L2 base fee per gas (required)
  --priority-fee <gwei>   Max priority fee per gas (default: 0)
  --l1-base-fee <gwei>    L1 base fee per gas (required)
  --calldata <hex>        Transaction calldata (default: 0x)
  --config <path>         Read estimate JSON ('-' reads stdin)
  --erc20-transfer <to>   Build transfer calldata (needs --amount)
  --erc20-approve <who>   Build approve calldata (needs --amount)
  --amount <n>            Amount for --erc20-transfer/--erc20-approve
  --gas-limit <n>         Validate a gas limit against the expected usage
  --block-gas-limit <n>   Chain ceiling for the gas limit check
  --eth-price <value>     Fiat price of one ETH for a total cost quote
  --fiat-code <code>      Three-letter fiat code (default: USD)
  --balance <wei>         Balance checked by the plan command
  --value <wei>           Native value included in the plan reserve
  --gas-margin-bps <n>    Gas headroom for plan (default: 1000)
  --base-fee-margin-bps <n> Base fee headroom for plan (default: 1200)
  --overhead <n>          L1 data fee overhead (default: 188)
  --scalar <n>            L1 data fee scalar (default: 684000)

compare options:
  --base-fee <gwei>       L2 base fee per gas (required)
  --l1-base-fees <list>   Comma separated L1 base fees in gwei (required)
  --gas-used <n> | --gas-preset <name>

suggest options:
  --base-fee <gwei>       L2 base fee per gas (required)
  --priority-fee <gwei>   Max priority fee per gas (default: 0)
  --margin-bps <n>        Base fee headroom in basis points (default: 1200)
  --tiers                 Print a 6% / 12% / 24% margin table

common options:
  --json                  Emit JSON instead of a text report
  --compact               Minify JSON output (requires --json)
  -v, --version           Print the version
  -h, --help              Show this help
`;

export interface EstimateRequest {
  gasUsed: bigint;
  /** L2 base fee per gas, in wei. */
  baseFeePerGas: bigint;
  /** Max priority fee per gas, in wei. */
  maxPriorityFeePerGas: bigint;
  /** L1 base fee per gas, in wei. */
  l1BaseFeePerGas: bigint;
  calldata: string;
  overhead?: bigint;
  scalar?: bigint;
  /** Optional gas limit to validate against the expected usage. */
  gasLimit?: bigint;
  /** Optional chain ceiling (e.g. current block gas limit) for the same check. */
  blockGasLimit?: bigint;
  /** Fiat price of one whole native token. */
  ethPrice?: string;
  /** Three-letter display code used with ethPrice. */
  fiatCode?: string;
  /** Emit machine readable JSON instead of a text report. */
  json?: boolean;
}

const VALUE_FLAGS = new Set([
  '--gas-used',
  '--base-fee',
  '--priority-fee',
  '--l1-base-fee',
  '--calldata',
  '--overhead',
  '--scalar',
  '--gas-preset',
  '--erc20-transfer',
  '--erc20-approve',
  '--amount',
  '--l1-base-fees',
  '--gas-limit',
  '--block-gas-limit',
  '--eth-price',
  '--fiat-code',
  '--balance',
  '--value',
  '--gas-margin-bps',
  '--base-fee-margin-bps',
]);

function parseUint(raw: string, flag: string): bigint {
  if (!/^\d+$/.test(raw)) {
    throw new UsageError(`${flag} expects a non-negative integer, got ${JSON.stringify(raw)}`);
  }
  return BigInt(raw);
}

function parseGweiFlag(raw: string, flag: string): bigint {
  try {
    return parseGwei(raw);
  } catch {
    throw new UsageError(`${flag} expects a gwei amount, got ${JSON.stringify(raw)}`);
  }
}

const COMMON_BOOLEAN_FLAGS = new Set(['--json', '--compact']);

function collectFlags(args: string[], allowed: Set<string>, booleans: Set<string>): Map<string, string> {
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i += 1) {
    const flag = args[i];
    if (flag === undefined) break;
    if (booleans.has(flag)) {
      values.set(flag, '1');
      continue;
    }
    if (!allowed.has(flag)) {
      throw new UsageError(`unknown argument ${JSON.stringify(flag)}`);
    }
    const value = args[i + 1];
    if (value === undefined) {
      throw new UsageError(`${flag} requires a value`);
    }
    values.set(flag, value);
    i += 1;
  }
  return values;
}

function resolvePresetGas(name: string): bigint {
  try {
    return gasPreset(name as GasPresetName).gasUsed;
  } catch {
    throw new UsageError(`unknown gas preset ${JSON.stringify(name)}; known: ${gasPresetNames().join(', ')}`);
  }
}

function resolveCalldata(values: Map<string, string>): string {
  const to = values.get('--erc20-transfer');
  const spender = values.get('--erc20-approve');
  if (to && spender) {
    throw new UsageError('use either --erc20-transfer or --erc20-approve, not both');
  }
  if ((to || spender) && values.has('--calldata')) {
    throw new UsageError('--calldata cannot be combined with --erc20-transfer/--erc20-approve');
  }
  if (to || spender) {
    if (!values.has('--amount')) {
      throw new UsageError('--amount is required with --erc20-transfer/--erc20-approve');
    }
    const amount = parseUint(values.get('--amount') as string, '--amount');
    return to ? erc20Transfer(to, amount) : erc20Approve(spender as string, amount);
  }
  const raw = values.get('--calldata') ?? '0x';
  if (!isHex(raw)) {
    throw new UsageError(`invalid calldata ${JSON.stringify(raw)}: expected an even-length hex string`);
  }
  return normalizeHex(raw);
}

/** Parse CLI arguments into a validated estimate request. */
export function parseCliArgs(argv: string[]): EstimateRequest {
  const args = argv[0] === 'estimate' ? argv.slice(1) : argv;
  const values = collectFlags(args, VALUE_FLAGS, COMMON_BOOLEAN_FLAGS);

  const missing = ['--base-fee', '--l1-base-fee'].filter((flag) => !values.has(flag));
  if (!values.has('--gas-used') && !values.has('--gas-preset')) {
    missing.push('--gas-used or --gas-preset');
  }
  if (missing.length > 0) {
    throw new UsageError(`missing required option(s): ${missing.join(', ')}`);
  }

  const calldata = resolveCalldata(values);
  const ethPrice = values.get('--eth-price');
  const fiatCode = (values.get('--fiat-code') ?? 'USD').toUpperCase();
  if (!/^[A-Z]{3}$/.test(fiatCode)) throw new UsageError('--fiat-code must be a three-letter code');
  if (values.has('--fiat-code') && ethPrice === undefined) {
    throw new UsageError('--fiat-code requires --eth-price');
  }

  const overhead = values.has('--overhead') ? parseUint(values.get('--overhead') as string, '--overhead') : undefined;
  const scalar = values.has('--scalar') ? parseUint(values.get('--scalar') as string, '--scalar') : undefined;

  return {
    gasUsed: values.has('--gas-used')
      ? parseUint(values.get('--gas-used') as string, '--gas-used')
      : resolvePresetGas(values.get('--gas-preset') as string),
    baseFeePerGas: parseGweiFlag(values.get('--base-fee') as string, '--base-fee'),
    maxPriorityFeePerGas: parseGweiFlag(values.get('--priority-fee') ?? '0', '--priority-fee'),
    l1BaseFeePerGas: parseGweiFlag(values.get('--l1-base-fee') as string, '--l1-base-fee'),
    calldata,
    ...(overhead === undefined ? {} : { overhead }),
    ...(scalar === undefined ? {} : { scalar }),
    ...(values.has('--gas-limit') ? { gasLimit: parseUint(values.get('--gas-limit') as string, '--gas-limit') } : {}),
    ...(values.has('--block-gas-limit')
      ? { blockGasLimit: parseUint(values.get('--block-gas-limit') as string, '--block-gas-limit') }
      : {}),
    ...(ethPrice === undefined ? {} : { ethPrice, fiatCode }),
    ...(values.has('--json') ? { json: true } : {}),
  };
}

const SUGGEST_FLAGS = new Set(['--base-fee', '--priority-fee', '--margin-bps']);
const SUGGEST_BOOLEAN_FLAGS = new Set(['--json', '--tiers', '--csv', '--compact']);

/** Format a basis point value as a percentage with two decimals. */
function formatBps(bps: bigint): string {
  const whole = bps / 100n;
  const fraction = (bps % 100n).toString().padStart(2, '0');
  return `${whole}.${fraction}%`;
}

/** Format a maxFeePerGas suggestion report. */
export function runSuggest(argv: string[]): string {
  const values = collectFlags(argv, SUGGEST_FLAGS, SUGGEST_BOOLEAN_FLAGS);
  if (!values.has('--base-fee')) {
    throw new UsageError('missing required option(s): --base-fee');
  }

  const baseFeePerGas = parseGweiFlag(values.get('--base-fee') as string, '--base-fee');
  const maxPriorityFeePerGas = parseGweiFlag(values.get('--priority-fee') ?? '0', '--priority-fee');
  const margin = values.has('--margin-bps')
    ? parseUint(values.get('--margin-bps') as string, '--margin-bps')
    : undefined;

  if (values.has('--json') && values.has('--csv')) throw new UsageError('use either --json or --csv, not both');
  if (values.has('--csv') && !values.has('--tiers')) throw new UsageError('--csv requires --tiers');

  if (values.has('--tiers')) {
    const tiers = suggestMaxFeePerGasTiers({
      baseFeePerGas,
      maxPriorityFeePerGas,
      ...(margin === undefined ? {} : { marginsBps: [margin] }),
    });
    if (values.has('--csv')) return feeTiersToCsv(tiers);
    if (values.has('--json')) {
      return `${JSON.stringify(
        tiers.map((tier) => ({
          marginBps: tier.marginBps.toString(),
          marginPercent: formatBps(tier.marginBps),
          maxFeePerGasWei: tier.maxFeePerGas.toString(),
          maxFeePerGasGwei: formatGwei(tier.maxFeePerGas),
        })),
        null,
        2,
      )}\n`;
    }
    const lines = tiers.map(
      (tier) =>
        `${formatBps(tier.marginBps).padEnd(7)} ${formatGwei(tier.maxFeePerGas)} gwei (${tier.maxFeePerGas.toString()} wei)`,
    );
    return `margin  maxFeePerGas\n${lines.join('\n')}\n`;
  }

  const suggested = suggestMaxFeePerGas({
    baseFeePerGas,
    maxPriorityFeePerGas,
    ...(margin === undefined ? {} : { baseFeeMarginBps: margin }),
  });

  if (values.has('--json')) {
    return `${JSON.stringify(
      {
        maxFeePerGasWei: suggested.toString(),
        maxFeePerGasGwei: formatGwei(suggested),
        baseFeePerGasGwei: formatGwei(baseFeePerGas),
        maxPriorityFeePerGasGwei: formatGwei(maxPriorityFeePerGas),
      },
      null,
      2,
    )}\n`;
  }

  return `maxFeePerGas : ${formatGwei(suggested)} gwei (${suggested.toString()} wei)\n`;
}

const COMPARE_FLAGS = new Set([...VALUE_FLAGS, '--l1-base-fees']);
const COMPARE_BOOLEAN_FLAGS = new Set(['--json', '--csv', '--compact']);

/** Format a comparison of the same transaction across L1 base fees. */
export function runCompare(argv: string[]): string {
  const values = collectFlags(argv, COMPARE_FLAGS, COMPARE_BOOLEAN_FLAGS);
  const l1Raw = values.get('--l1-base-fees');
  if (!values.has('--base-fee')) throw new UsageError('missing required option(s): --base-fee');
  if (!l1Raw) throw new UsageError('missing required option(s): --l1-base-fees');
  if (!values.has('--gas-used') && !values.has('--gas-preset')) {
    throw new UsageError('missing required option(s): --gas-used or --gas-preset');
  }

  const rows = compareL1BaseFees(
    {
      gasUsed: values.has('--gas-used')
        ? parseUint(values.get('--gas-used') as string, '--gas-used')
        : resolvePresetGas(values.get('--gas-preset') as string),
      baseFeePerGas: parseGweiFlag(values.get('--base-fee') as string, '--base-fee'),
      maxPriorityFeePerGas: parseGweiFlag(values.get('--priority-fee') ?? '0', '--priority-fee'),
      calldata: resolveCalldata(values),
    },
    l1Raw.split(',').map((part) => parseGweiFlag(part.trim(), '--l1-base-fees')),
  );

  if (values.has('--json') && values.has('--csv')) throw new UsageError('use either --json or --csv, not both');
  if (values.has('--csv')) return l1ComparisonToCsv(rows);

  if (values.has('--json')) {
    return `${JSON.stringify(
      rows.map((row) => ({
        l1BaseFeeWei: row.l1BaseFee.toString(),
        l1BaseFeeGwei: formatGwei(row.l1BaseFee),
        l1DataFeeWei: row.l1DataFee.toString(),
        totalWei: row.total.toString(),
        totalEth: formatEther(row.total),
      })),
      null,
      2,
    )}\n`;
  }

  const header = 'l1BaseFee  l1DataFee    total';
  const lines = rows.map(
    (row) =>
      `${formatGwei(row.l1BaseFee).padEnd(10)} ${formatEther(row.l1DataFee).padEnd(11)} ${formatEther(row.total)} ETH`,
  );
  return `${header}\n${lines.join('\n')}\n`;
}

const UNIT_DECIMALS: Record<string, number> = { wei: 0, gwei: 9, ether: 18 };

/** Convert a value between wei, gwei and ether. */
export function runUnits(argv: string[]): string {
  const values = argv.filter((arg) => arg !== '--json' && arg !== '--compact');
  const json = values.length !== argv.length;
  const [unitRaw, valueRaw] = values;
  if (unitRaw === undefined || valueRaw === undefined) {
    throw new UsageError('usage: based-fees units <wei|gwei|ether> <value>');
  }
  const unit = unitRaw.toLowerCase();
  const decimals = UNIT_DECIMALS[unit];
  if (decimals === undefined) {
    throw new UsageError(`unknown unit ${JSON.stringify(unitRaw)}; known: wei, gwei, ether`);
  }
  let wei: bigint;
  try {
    wei = parseUnits(valueRaw, decimals);
  } catch {
    throw new UsageError(`invalid ${unit} value: ${JSON.stringify(valueRaw)}`);
  }
  if (json) {
    return `${JSON.stringify({ wei: wei.toString(), gwei: formatGwei(wei), ether: formatEther(wei) }, null, 2)}\n`;
  }
  return `wei   : ${wei.toString()}\ngwei  : ${formatGwei(wei)}\nether : ${formatEther(wei)}\n`;
}

/** Assess an ERC-20 allowance change. */
export function runApproveCheck(argv: string[]): string {
  const values = collectFlags(argv, new Set(['--current', '--next']), new Set(['--reset-required', '--json', '--compact']));
  for (const flag of ['--current', '--next']) {
    if (!values.has(flag)) throw new UsageError(`${flag} is required`);
  }
  const assessment = assessErc20Approval({
    currentAllowance: parseUint(values.get('--current') as string, '--current'),
    nextAllowance: parseUint(values.get('--next') as string, '--next'),
    resetRequired: values.has('--reset-required'),
  });
  if (values.has('--json')) return `${stringifyWithBigints(assessment)}\n`;
  const lines = [
    `safe            : ${assessment.safe}`,
    `unlimited current : ${assessment.unlimitedCurrent}`,
    `unlimited next    : ${assessment.unlimitedNext}`,
    ...assessment.findings.map((finding) => `${finding.severity.padEnd(16)}: ${finding.code} — ${finding.message}`),
  ];
  if (assessment.findings.length === 0) lines.push('findings        : none');
  return `${lines.join('\n')}\n`;
}

/** Build a gas, fee cap and reserve plan. */
export function runPlan(argv: string[]): string {
  const values = collectFlags(argv, VALUE_FLAGS, COMMON_BOOLEAN_FLAGS);
  const request = parseCliArgs(argv);
  const optionalBigint = (flag: string): bigint | undefined =>
    values.has(flag) ? parseUint(values.get(flag) as string, flag) : undefined;
  const balance = optionalBigint('--balance');
  const value = optionalBigint('--value');
  const gasMarginBps = optionalBigint('--gas-margin-bps');
  const baseFeeMarginBps = optionalBigint('--base-fee-margin-bps');
  const plan = createTransactionPlan({
    gasUsed: request.gasUsed,
    baseFeePerGas: request.baseFeePerGas,
    maxPriorityFeePerGas: request.maxPriorityFeePerGas,
    l1BaseFee: request.l1BaseFeePerGas,
    calldata: request.calldata,
    ...(request.overhead === undefined ? {} : { overhead: request.overhead }),
    ...(request.scalar === undefined ? {} : { scalar: request.scalar }),
    ...(balance === undefined ? {} : { balance }),
    ...(value === undefined ? {} : { value }),
    ...(gasMarginBps === undefined ? {} : { gasMarginBps }),
    ...(baseFeeMarginBps === undefined ? {} : { baseFeeMarginBps }),
  });
  if (values.has('--json')) return `${stringifyWithBigints(plan)}\n`;
  const rows: Array<[string, string]> = [
    ['gas limit', `${plan.gasLimit} gas`],
    ['max fee per gas', `${formatGwei(plan.maxFeePerGas)} gwei`],
    ['estimated total', `${formatEther(plan.estimatedTotal)} ETH`],
    ['recommended reserve', `${formatEther(plan.recommendedReserve)} ETH`],
    ...(plan.affordable === undefined ? [] : [['affordable', String(plan.affordable)] as [string, string]]),
    ...(plan.shortfall === undefined ? [] : [['shortfall', `${formatEther(plan.shortfall)} ETH`] as [string, string]]),
  ];
  const width = Math.max(...rows.map(([label]) => label.length));
  return `${rows.map(([label, value]) => `${label.padEnd(width)} : ${value}`).join('\n')}\n`;
}

/** Decode and summarize ERC-20 calldata. */
export function runInspect(argv: string[]): string {
  const values = argv.filter((arg) => arg !== '--json' && arg !== '--compact');
  const json = values.length !== argv.length;
  if (values.length !== 1 || values[0] === undefined) {
    throw new UsageError('usage: based-fees inspect <calldata> [--json]');
  }
  let inspection: ReturnType<typeof inspectErc20Calldata>;
  try {
    inspection = inspectErc20Calldata(values[0]);
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
  return json ? serializeCalldataInspection(inspection) : formatCalldataInspection(inspection);
}

export interface CliOptions {
  /** Version reported by --version. */
  version?: string;
  /** File reader used by --config; '-' should read standard input. */
  readFile?: (path: string) => string;
}

/** Render an estimate from a JSON configuration string. */
export function runEstimateConfig(text: string, json = false): string {
  const report = createFeeReport(parseEstimateConfig(text));
  return json ? serializeFeeReport(report) : formatFeeReport(report);
}

/** Format an estimate report for the given CLI arguments. */
export function runCli(argv: string[], options: CliOptions = {}): string {
  const output = runCliInternal(argv, options);
  if (!argv.includes('--compact')) return output;
  if (!argv.includes('--json')) throw new UsageError('--compact requires --json');
  return `${JSON.stringify(JSON.parse(output))}\n`;
}

function runCliInternal(argv: string[], options: CliOptions): string {
  if (argv.includes('--version') || argv.includes('-v')) return `${options.version ?? 'unknown'}\n`;
  if (argv.length === 0 || argv.includes('-h') || argv.includes('--help')) return USAGE;
  if (argv[0] === 'suggest') return runSuggest(argv.slice(1));
  if (argv[0] === 'compare') return runCompare(argv.slice(1));
  if (argv[0] === 'units') return runUnits(argv.slice(1));
  if (argv[0] === 'inspect') return runInspect(argv.slice(1));
  if (argv[0] === 'plan') return runPlan(argv.slice(1));
  if (argv[0] === 'approve-check') return runApproveCheck(argv.slice(1));

  const configIndex = argv.indexOf('--config');
  if (configIndex >= 0) {
    const path = argv[configIndex + 1];
    if (path === undefined || path.startsWith('--')) throw new UsageError('--config requires a file path or -');
    const remaining = argv.filter((arg, index) => arg !== 'estimate' && index !== configIndex && index !== configIndex + 1);
    if (remaining.some((arg) => arg !== '--json')) {
      throw new UsageError('--config can only be combined with --json');
    }
    if (!options.readFile) throw new UsageError('config file input is unavailable in this environment');
    return runEstimateConfig(options.readFile(path), remaining.includes('--json'));
  }

  const request = parseCliArgs(argv);
  const breakdown = computeFeeBreakdown({
    gasUsed: request.gasUsed,
    baseFeePerGas: request.baseFeePerGas,
    maxPriorityFeePerGas: request.maxPriorityFeePerGas,
    l1BaseFee: request.l1BaseFeePerGas,
    calldata: request.calldata,
    ...(request.overhead === undefined ? {} : { overhead: request.overhead }),
    ...(request.scalar === undefined ? {} : { scalar: request.scalar }),
  });

  const stats = calldataStats(request.calldata);
  const fiatQuote = request.ethPrice === undefined
    ? undefined
    : quoteNativeTokenInFiat({ amountWei: breakdown.total, nativeTokenPrice: request.ethPrice });

  if (request.json) {
    return `${JSON.stringify(
      {
        calldataGas: breakdown.calldataGas.toString(),
        calldataBytes: stats.bytes,
        zeroBytes: stats.zeroBytes,
        nonZeroBytes: stats.nonZeroBytes,
        l2ExecutionFeeWei: breakdown.l2ExecutionFee.toString(),
        l1DataFeeWei: breakdown.l1DataFee.toString(),
        totalWei: breakdown.total.toString(),
        totalEth: formatEther(breakdown.total),
        ...(fiatQuote === undefined
          ? {}
          : { fiatTotal: fiatQuote.formatted, fiatCode: request.fiatCode, nativeTokenPrice: request.ethPrice }),
      },
      null,
      2,
    )}\n`;
  }

  const rows: Array<[string, string]> = [
    ['calldata gas', `${breakdown.calldataGas.toString()} gas`],
    ['calldata bytes', `${stats.bytes} bytes (${stats.zeroBytes} zero, ${stats.nonZeroBytes} non-zero)`],
    ['L2 execution fee', `${formatEther(breakdown.l2ExecutionFee)} ETH`],
    ['L1 data fee', `${formatEther(breakdown.l1DataFee)} ETH`],
    ['total', `${formatEther(breakdown.total)} ETH`],
    ['total (gwei)', `${formatGwei(breakdown.total)} gwei`],
  ];
  if (fiatQuote !== undefined) rows.push(['fiat total', `${fiatQuote.formatted} ${request.fiatCode ?? 'USD'}`]);

  if (request.gasLimit !== undefined) {
    const validation = validateGasLimit({
      gasUsed: request.gasUsed,
      gasLimit: request.gasLimit,
      ...(request.blockGasLimit === undefined ? {} : { blockGasLimit: request.blockGasLimit }),
    });
    const note = validation.ok
      ? `ok (suggested ${suggestedGasLimit(request.gasUsed)} gas)`
      : `${validation.issues.join(', ')}; suggested ${suggestedGasLimit(request.gasUsed)} gas`;
    rows.push(['gas limit', `${request.gasLimit.toString()} gas — ${note}`]);
  }

  const width = Math.max(...rows.map(([label]) => label.length));
  return `${rows.map(([label, value]) => `${label.padEnd(width)} : ${value}`).join('\n')}\n`;
}
