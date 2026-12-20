import {test} from 'node:test';
import assert from 'node:assert/strict';

test('the main entry imports without editor or browser globals', async () => {
    assert.equal(typeof globalThis.WL_EDITOR, 'undefined');
    const lib = await import('../dist/index.js');
    assert.equal(lib.isMobile, false);
    assert.equal(typeof lib.RNG, 'function');
    assert.doesNotThrow(() => new lib.SorskootLogger());
});
