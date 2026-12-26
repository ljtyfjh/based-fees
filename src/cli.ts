import { isHex, normalizeHex } from './calldata';
import { computeFeeBreakdown, suggestMaxFeePerGas, suggestMaxFeePerGasTiers } from './fees';
import { gasPreset, gasPresetNames, type GasPresetName } from './gas';
import { formatEther, formatGwei, parseGwei } from './units';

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

estimate options:
  --gas-used <n>          Gas consumed on L2 (or use --gas-preset)
  --gas-preset <name>     Gas preset: ${gasPresetNames().join(', ')}
  --base-fee <gwei>       L2 base fee per gas (required)
  --priority-fee <gwei>   Max priority fee per gas (default: 0)
  --l1-base-fee <gwei>    L1 base fee per gas (required)
  --calldata <hex>        Transaction calldata (default: 0x)
  --overhead <n>          L1 data fee overhead (default: 188)
  --scalar <n>            L1 data fee scalar (default: 684000)

suggest options:
  --base-fee <gwei>       L2 base fee per gas (required)
  --priority-fee <gwei>   Max priority fee per gas (default: 0)
  --margin-bps <n>        Base fee headroom in basis points (default: 1200)
  --tiers                 Print a 6% / 12% / 24% margin table

common options:
  --json                  Emit JSON instead of a text report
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

const COMMON_BOOLEAN_FLAGS = new Set(['--json']);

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

  const calldataRaw = values.get('--calldata') ?? '0x';
  if (!isHex(calldataRaw)) {
    throw new UsageError(`invalid calldata ${JSON.stringify(calldataRaw)}: expected an even-length hex string`);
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
    calldata: normalizeHex(calldataRaw),
    ...(overhead === undefined ? {} : { overhead }),
    ...(scalar === undefined ? {} : { scalar }),
    ...(values.has('--json') ? { json: true } : {}),
  };
}

const SUGGEST_FLAGS = new Set(['--base-fee', '--priority-fee', '--margin-bps']);
const SUGGEST_BOOLEAN_FLAGS = new Set(['--json', '--tiers']);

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

  if (values.has('--tiers')) {
    const tiers = suggestMaxFeePerGasTiers({
      baseFeePerGas,
      maxPriorityFeePerGas,
      ...(margin === undefined ? {} : { marginsBps: [margin] }),
    });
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

/** Format an estimate report for the given CLI arguments. */
export function runCli(argv: string[]): string {
  if (argv.length === 0 || argv.includes('-h') || argv.includes('--help')) return USAGE;
  if (argv[0] === 'suggest') return runSuggest(argv.slice(1));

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

  if (request.json) {
    return `${JSON.stringify(
      {
        calldataGas: breakdown.calldataGas.toString(),
        l2ExecutionFeeWei: breakdown.l2ExecutionFee.toString(),
        l1DataFeeWei: breakdown.l1DataFee.toString(),
        totalWei: breakdown.total.toString(),
        totalEth: formatEther(breakdown.total),
      },
      null,
      2,
    )}\n`;
  }

  const rows: Array<[string, string]> = [
    ['calldata gas', `${breakdown.calldataGas.toString()} gas`],
    ['L2 execution fee', `${formatEther(breakdown.l2ExecutionFee)} ETH`],
    ['L1 data fee', `${formatEther(breakdown.l1DataFee)} ETH`],
    ['total', `${formatEther(breakdown.total)} ETH`],
    ['total (gwei)', `${formatGwei(breakdown.total)} gwei`],
  ];
  const width = Math.max(...rows.map(([label]) => label.length));
  return `${rows.map(([label, value]) => `${label.padEnd(width)} : ${value}`).join('\n')}\n`;
}
