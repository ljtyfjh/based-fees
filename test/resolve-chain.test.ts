import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BASE_MAINNET, BASE_SEPOLIA, chainPresetNames, resolveChainPreset } from '../src/chains';

describe('resolveChainPreset', () => {
  it('resolves numeric and decimal string chain IDs', () => {
    assert.equal(resolveChainPreset(8453), BASE_MAINNET);
    assert.equal(resolveChainPreset('84532'), BASE_SEPOLIA);
  });

  it('resolves names case-insensitively and trims whitespace', () => {
    assert.equal(resolveChainPreset(' BASE '), BASE_MAINNET);
    assert.equal(resolveChainPreset('base sepolia'), BASE_SEPOLIA);
  });

  it('returns a supplied custom preset unchanged', () => {
    const custom = { ...BASE_MAINNET, chainId: 10 };
    assert.equal(resolveChainPreset(custom), custom);
  });

  it('lists supported short names in errors', () => {
    assert.deepEqual(chainPresetNames(), ['base', 'base-sepolia']);
    assert.throws(() => resolveChainPreset('optimism'), /base-sepolia/);
  });
});
