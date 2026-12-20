import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TimerController} from '../dist/components/timer-controller.js';

/** A TimerController with its fields initialised, without a running engine. */
function createTimer() {
    const timer = Object.create(TimerController.prototype);
    timer._gameTime = 0;
    timer._schedules = new Map();
    timer._scheduleId = 0;
    return timer;
}

test('a self-rescheduling zero-delay callback runs once per update', () => {
    const timer = createTimer();
    let runs = 0;
    const tick = () => {
        runs++;
        if (runs < 1000) {
            timer.schedule(tick, 0);
        }
    };
    timer.schedule(tick, 0);
    timer.update(0.016);
    assert.equal(runs, 1);
    timer.update(0.016);
    assert.equal(runs, 2);
});

test('a callback can unschedule a later due callback', () => {
    const timer = createTimer();
    const calls = [];
    let secondId;
    timer.schedule(() => {
        calls.push('first');
        timer.unschedule(secondId);
    }, 0);
    secondId = timer.schedule(() => calls.push('second'), 0);
    timer.update(0.016);
    timer.update(0.016);
    assert.deepEqual(calls, ['first']);
});

test('a throwing callback does not replay completed work', () => {
    const timer = createTimer();
    const calls = [];
    timer.schedule(() => calls.push('a'), 0);
    timer.schedule(() => {
        calls.push('boom');
        throw new Error('boom');
    }, 0);
    timer.schedule(() => calls.push('c'), 0);
    assert.throws(() => timer.update(0.016), /boom/);
    assert.deepEqual(calls, ['a', 'boom', 'c']);
    timer.update(0.016);
    assert.deepEqual(calls, ['a', 'boom', 'c']);
});

test('multiple failures are reported together', () => {
    const timer = createTimer();
    timer.schedule(() => {
        throw new Error('one');
    }, 0);
    timer.schedule(() => {
        throw new Error('two');
    }, 0);
    assert.throws(
        () => timer.update(0.016),
        (error) => error instanceof AggregateError && error.errors.length === 2
    );
});

test('callbacks wait for their delay', () => {
    const timer = createTimer();
    let ran = false;
    timer.schedule(() => (ran = true), 0.5);
    timer.update(0.25);
    assert.equal(ran, false);
    timer.update(0.25);
    assert.equal(ran, true);
});
