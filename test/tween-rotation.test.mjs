import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quat} from 'gl-matrix';
import {TweenRotationAnimation} from '../dist/components/simple-animations/tween-rotation-animation.js';
import {makeComponent} from './helpers.mjs';

function createTween(startRotation) {
    const object = {
        rotation: quat.clone(startRotation),
        getRotationLocal(out) {
            return quat.copy(out, this.rotation);
        },
        setRotationLocal(q) {
            quat.copy(this.rotation, q);
        },
    };
    const tween = makeComponent(TweenRotationAnimation, {object});
    tween.autoStart = false;
    tween.duration = 1;
    tween.start();
    return {tween, object};
}

const assertQuat = (actual, expected) =>
    assert.ok(
        quat.equals(actual, expected) || quat.equals(actual, quat.scale(quat.create(), expected, -1)),
        `${[...actual]} != ${[...expected]}`
    );

test('zero offsets keep a rotated object in its starting pose', () => {
    const start = quat.fromEuler(quat.create(), 0, 90, 0);
    const {tween, object} = createTween(start);
    tween.startLerp();
    tween.update(0.5);
    assertQuat(object.rotation, start);
});

test('an offset on another axis is applied after the starting rotation', () => {
    const start = quat.fromEuler(quat.create(), 0, 90, 0);
    const {tween, object} = createTween(start);
    tween.to = [30, 0, 0];
    tween.startLerp();
    tween.update(1);
    const offset = quat.fromEuler(quat.create(), 30, 0, 0);
    assertQuat(object.rotation, quat.multiply(quat.create(), start, offset));
});
