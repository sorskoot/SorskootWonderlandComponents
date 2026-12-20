import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
    SimpleAnimationBase,
    SimpleAnimationStyle,
} from '../dist/components/simple-animations/simple-animation-base.js';
import {makeComponent} from './helpers.mjs';

function createAnimation({style = SimpleAnimationStyle.Once, duration = 1, startDelay = 0} = {}) {
    const log = [];
    const animation = makeComponent(SimpleAnimationBase);
    animation.style = style;
    animation.duration = duration;
    animation.startDelay = startDelay;
    animation.onLerpUpdate = (value) => log.push(`pose ${value}`);
    return {animation, log};
}

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const lastPose = (log) => Number(log.at(-1).split(' ')[1]);

test('the final pose is applied before the completion callback', () => {
    const {animation, log} = createAnimation();
    animation.startLerp(() => log.push('complete'));
    animation.update(1);
    assert.deepEqual(log, ['pose 1', 'complete']);
});

test('a completion callback can restart the animation with a new callback', () => {
    const {animation, log} = createAnimation();
    animation.startLerp(() => {
        log.push('first done');
        animation.startLerp(() => log.push('second done'));
    });
    animation.update(1);
    animation.update(1);
    assert.deepEqual(log, ['pose 1', 'first done', 'pose 1', 'second done']);
});

test('a zero-length frame does not complete the animation', () => {
    const {animation, log} = createAnimation();
    animation.startLerp(() => log.push('complete'));
    animation.update(0);
    assert.ok(!log.includes('complete'));
});

test('loops carry time past the boundary', () => {
    const {animation, log} = createAnimation({style: SimpleAnimationStyle.Loop});
    animation.startLerp();
    animation.update(1.25);
    close(lastPose(log), 0.25);
});

test('time past the start delay counts toward the animation', () => {
    const {animation, log} = createAnimation({startDelay: 0.5});
    animation.startLerp();
    animation.update(0.25);
    assert.deepEqual(log, []);
    animation.update(0.5);
    close(lastPose(log), 0.25);
});

test('one large step matches several small steps, including ping-pong', () => {
    for (const style of [SimpleAnimationStyle.Loop, SimpleAnimationStyle.PingPong]) {
        const big = createAnimation({style});
        const small = createAnimation({style});
        big.animation.startLerp();
        small.animation.startLerp();
        big.animation.update(1.5);
        for (let i = 0; i < 6; i++) {
            small.animation.update(0.25);
        }
        close(lastPose(big.log), lastPose(small.log));
    }
});

test('ping-pong turns around at the end', () => {
    const {animation, log} = createAnimation({style: SimpleAnimationStyle.PingPong});
    animation.startLerp();
    animation.update(1.25);
    close(lastPose(log), 0.75);
    animation.update(1);
    close(lastPose(log), 0.25);
});

test('a nonpositive duration is rejected', () => {
    const {animation} = createAnimation({duration: 0});
    assert.throws(() => animation.startLerp(), /duration must be greater than 0/);
});
