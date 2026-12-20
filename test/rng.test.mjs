import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RNG} from '../dist/utils/rng.js';
import {runWithDeadline, distUrl} from './helpers.mjs';

const rngUrl = distUrl('utils/rng.js');

// getUniform() values for setSeed(12345), recorded from the 1.6.2 implementation.
const EXPECTED_12345 = [
    0.01198604702949524, 0.8647531978785992, 0.6391114671714604, 0.4838599886279553,
    0.5140634323470294,
];

/** Runs `body` with `RNG` in scope inside a worker and returns its posted result. */
function inWorker(body) {
    return runWithDeadline(`
        import {parentPort} from 'node:worker_threads';
        import {RNG} from ${JSON.stringify(rngUrl)};
        parentPort.postMessage((() => { ${body} })());
    `);
}

test('getItems with duplicate values terminates and returns unique values', async () => {
    const result = await inWorker(`return new RNG().setSeed(42).getItems(['a', 'a'], 2);`);
    assert.deepEqual(result, ['a']);
});

test('getItems treats repeated object references as one value', async () => {
    const result = await inWorker(`
        const a = {id: 'a'};
        const b = {id: 'b'};
        return new RNG().setSeed(7).getItems([a, a, b, a], 5).map((o) => o.id).sort();
    `);
    assert.deepEqual(result, ['a', 'b']);
});

test('getItems handles empty input, oversize and invalid amounts', async () => {
    const result = await inWorker(`
        const r = new RNG().setSeed(1);
        return {
            empty: r.getItems([], 3),
            oversize: r.getItems([1, 2, 3], 10).sort(),
            zero: r.getItems([1, 2, 3], 0),
            negative: r.getItems([1, 2, 3], -2),
            nan: r.getItems([1, 2, 3], NaN),
        };
    `);
    assert.deepEqual(result, {empty: [], oversize: [1, 2, 3], zero: [], negative: [], nan: []});
});

test('getItems is deterministic for an explicit seed', () => {
    const a = new RNG().setSeed(99).getItems([1, 2, 3, 4, 5, 6], 3);
    const b = new RNG().setSeed(99).getItems([1, 2, 3, 4, 5, 6], 3);
    assert.deepEqual(a, b);
    assert.equal(new Set(a).size, 3);
});

test('getNormal on a fresh, unseeded instance terminates', async () => {
    const result = await inWorker(`return new RNG().getNormal();`);
    assert.equal(typeof result, 'number');
    assert.ok(Number.isFinite(result));
});

test('fresh instances do not produce a constant sequence', () => {
    const r = new RNG();
    const values = new Set(Array.from({length: 10}, () => r.getUniform()));
    assert.ok(values.size > 1);
});

test('getUniform sequence for a known seed is unchanged', () => {
    const r = new RNG().setSeed(12345);
    const actual = Array.from({length: 5}, () => r.getUniform());
    assert.deepEqual(actual, EXPECTED_12345);
});

test('setState rejects an all-zero or malformed state', () => {
    assert.throws(() => new RNG().setState([0, 0, 0, 0]), /all-zero/);
    assert.throws(() => new RNG().setState([1, 2]), /four finite numbers/);
    assert.throws(() => new RNG().setState([NaN, 0, 0, 1]), /four finite numbers/);
});

test('getState/setState and clone round-trip', () => {
    const r = new RNG().setSeed(5);
    r.getUniform();
    const copy = r.clone();
    assert.equal(copy.getUniform(), r.getUniform());
    assert.equal(new RNG().setState(r.getState()).getUniform(), r.getUniform());
});
