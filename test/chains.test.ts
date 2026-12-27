import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BASE_MAINNET, BASE_SEPOLIA, CHAIN_PRESETS } from '../src/chains';

describe('Base chain presets', () => {
  it('uses the canonical chain IDs', () => {
    assert.equal(BASE_MAINNET.chainId, 8453);
    assert.equal(BASE_SEPOLIA.chainId, 84532);
  });

  it('uses 18 decimal ETH on both networks', () => {
    for (const chain of CHAIN_PRESETS) {
      assert.equal(chain.nativeCurrency.symbol, 'ETH');
      assert.equal(chain.nativeCurrency.decimals, 18);
      assert.match(chain.rpcUrl, /^https:/);
      assert.match(chain.blockExplorerUrl, /^https:/);
    }
  });

  it('exposes distinct short names', () => {
    assert.equal(new Set(CHAIN_PRESETS.map((chain) => chain.shortName)).size, CHAIN_PRESETS.length);
  });
});
