import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GAS_PRESETS, gasPreset, gasPresetNames } from '../src/gas';

describe('gas presets', () => {
  it('exposes the well known presets', () => {
    assert.equal(gasPreset('ethTransfer').gasUsed, 21_000n);
    assert.equal(gasPreset('erc20Transfer').gasUsed, 51_000n);
    assert.equal(gasPreset('swap').gasUsed, 150_000n);
  });

  it('every preset is positive and documented', () => {
    for (const [name, preset] of Object.entries(GAS_PRESETS)) {
      assert.ok(preset.gasUsed > 0n, `${name} must be positive`);
      assert.ok(preset.note.length > 0, `${name} must have a note`);
    }
  });

  it('lists preset names', () => {
    assert.deepEqual(gasPresetNames().sort(), Object.keys(GAS_PRESETS).sort());
  });

  it('rejects unknown presets', () => {
    assert.throws(() => gasPreset('nope' as never), RangeError);
  });
});
