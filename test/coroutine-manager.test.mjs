import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Coroutine} from '../dist/coroutines/Coroutine.js';
import {CoroutineManager} from '../dist/coroutines/CoroutineManager.js';

test('a coroutine started during an update first advances on the next update', () => {
    const manager = new CoroutineManager();
    const steps = [];
    manager.addCoroutine(
        new Coroutine(
            (function* () {
                steps.push('outer');
                manager.addCoroutine(
                    new Coroutine(
                        (function* () {
                            steps.push('inner');
                        })()
                    )
                );
                yield;
            })()
        )
    );
    manager.update(0.016);
    assert.deepEqual(steps, ['outer']);
    manager.update(0.016);
    assert.deepEqual(steps, ['outer', 'inner']);
});

test('a coroutine stopped during an update is not advanced', () => {
    const manager = new CoroutineManager();
    const steps = [];
    let secondId;
    manager.addCoroutine(
        new Coroutine(
            (function* () {
                manager.stopCoroutine(secondId);
                yield;
            })()
        )
    );
    secondId = manager.addCoroutine(
        new Coroutine(
            (function* () {
                steps.push('second');
                yield;
            })()
        )
    );
    manager.update(0.016);
    assert.deepEqual(steps, []);
});

test('finished coroutines are removed', () => {
    const manager = new CoroutineManager();
    let runs = 0;
    manager.addCoroutine(
        new Coroutine(
            (function* () {
                runs++;
            })()
        )
    );
    manager.update(0.016);
    manager.update(0.016);
    assert.equal(runs, 1);
});
