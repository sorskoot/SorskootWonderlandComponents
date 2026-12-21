import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Coroutine} from '../dist/coroutines/Coroutine.js';
import {CoroutineManager} from '../dist/coroutines/CoroutineManager.js';
import {waitForPromise, waitForSeconds} from '../dist/coroutines/YieldInstructions.js';
import {flushPromises} from './helpers.mjs';

test('stopCoroutine runs finally blocks, including delegated generators', () => {
    const manager = new CoroutineManager();
    const log = [];
    const id = manager.addCoroutine(
        new Coroutine(
            (function* () {
                try {
                    yield* (function* () {
                        try {
                            yield* waitForSeconds(10);
                        } finally {
                            log.push('inner cleanup');
                        }
                    })();
                    log.push('never');
                } finally {
                    log.push('outer cleanup');
                }
            })()
        )
    );
    manager.update(0.016);
    manager.update(0.016);
    manager.stopCoroutine(id);
    assert.deepEqual(log, ['inner cleanup', 'outer cleanup']);
    manager.update(20);
    assert.deepEqual(log, ['inner cleanup', 'outer cleanup']);
});

test('a coroutine that stops itself runs its finally once its step finishes', () => {
    const manager = new CoroutineManager();
    const log = [];
    let id;
    id = manager.addCoroutine(
        new Coroutine(
            (function* () {
                try {
                    manager.stopCoroutine(id);
                    log.push('step finished');
                    yield;
                    log.push('never');
                } finally {
                    log.push('cleanup');
                }
            })()
        )
    );
    manager.update(0.016);
    assert.deepEqual(log, ['step finished', 'cleanup']);
    manager.update(0.016);
    assert.deepEqual(log, ['step finished', 'cleanup']);
});

test('an error in finally propagates from stopCoroutine and the coroutine is removed', () => {
    const manager = new CoroutineManager();
    let steps = 0;
    const id = manager.addCoroutine(
        new Coroutine(
            (function* () {
                try {
                    while (true) {
                        steps++;
                        yield;
                    }
                } finally {
                    throw new Error('cleanup failed');
                }
            })()
        )
    );
    manager.update(0.016);
    assert.throws(() => manager.stopCoroutine(id), /cleanup failed/);
    manager.update(0.016);
    assert.equal(steps, 1);
});

test('stopping an unknown or finished coroutine does nothing', () => {
    const manager = new CoroutineManager();
    const id = manager.addCoroutine(new Coroutine((function* () {})()));
    manager.update(0.016);
    assert.doesNotThrow(() => manager.stopCoroutine(id));
    assert.doesNotThrow(() => manager.stopCoroutine(999));
});

async function settle(promise) {
    const generator = waitForPromise(promise);
    let result = generator.next();
    for (let i = 0; i < 5 && !result.done; i++) {
        await flushPromises();
        result = generator.next();
    }
    return result;
}

for (const [label, reason] of [
    ['false', false],
    ['0', 0],
    ['undefined', undefined],
    ['an Error', new Error('boom')],
]) {
    test(`waitForPromise throws when the promise rejects with ${label}`, async () => {
        await assert.rejects(
            () => settle(Promise.reject(reason)),
            (error) => Object.is(error, reason)
        );
    });
}

test('waitForPromise returns a resolved undefined', async () => {
    const result = await settle(Promise.resolve(undefined));
    assert.equal(result.done, true);
    assert.equal(result.value, undefined);
});
