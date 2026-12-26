// Run with: npm run build && node examples/estimate.mjs
import { computeFeeBreakdown, erc20Transfer, formatEther, parseGwei } from '../dist/src/index.js';

const to = '0x1111111111111111111111111111111111111111';
const calldata = erc20Transfer(to, 1_000_000n);

const breakdown = computeFeeBreakdown({
  gasUsed: 51_000n,
  baseFeePerGas: parseGwei('0.01'),
  maxPriorityFeePerGas: parseGwei('0.001'),
  l1BaseFee: parseGwei('20'),
  calldata,
});

console.log('calldata      :', calldata.slice(0, 10), `(${calldata.length / 2 - 1} bytes)`);
console.log('L2 execution  :', formatEther(breakdown.l2ExecutionFee), 'ETH');
console.log('L1 data fee   :', formatEther(breakdown.l1DataFee), 'ETH');
console.log('total         :', formatEther(breakdown.total), 'ETH');
