import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BASE_MAINNET, defineChainPreset } from '../src/chains';

describe('defineChainPreset', () => {
  it('accepts and freezes a valid custom chain', () => {
    const chain = defineChainPreset({ ...BASE_MAINNET, chainId: 10, shortName: ' custom ' });
    assert.equal(chain.chainId, 10);
    assert.equal(chain.shortName, 'custom');
    assert.ok(Object.isFrozen(chain));
    assert.ok(Object.isFrozen(chain.nativeCurrency));
  });

  it('rejects invalid chain IDs and decimals', () => {
    assert.throws(() => defineChainPreset({ ...BASE_MAINNET, chainId: 0 }), RangeError);
    assert.throws(() => defineChainPreset({ ...BASE_MAINNET, chainId: 1.5 }), RangeError);
    assert.throws(
      () => defineChainPreset({ ...BASE_MAINNET, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: -1 } }),
      RangeError,
    );
  });

  it('rejects empty names and insecure URLs', () => {
    assert.throws(() => defineChainPreset({ ...BASE_MAINNET, name: ' ' }), RangeError);
    assert.throws(() => defineChainPreset({ ...BASE_MAINNET, rpcUrl: 'http://localhost:8545' }), RangeError);
    assert.throws(() => defineChainPreset({ ...BASE_MAINNET, blockExplorerUrl: 'not a url' }), RangeError);
  });
});
