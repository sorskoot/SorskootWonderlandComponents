import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ShootBase} from '../dist/components/shootBase.js';
import {makeComponent, makeObject} from './helpers.mjs';

function createEmitter() {
    const listeners = new Set();
    return {
        add: (fn) => listeners.add(fn),
        remove: (fn) => listeners.delete(fn),
        notify: (...args) => [...listeners].forEach((fn) => fn(...args)),
        get size() {
            return listeners.size;
        },
    };
}

function createSession() {
    const listeners = new Set();
    return {
        addEventListener: (type, fn) => type === 'select' && listeners.add(fn),
        removeEventListener: (type, fn) => type === 'select' && listeners.delete(fn),
        select: (handedness, gamepad) =>
            [...listeners].forEach((fn) => fn({inputSource: {handedness, gamepad}})),
        get listenerCount() {
            return listeners.size;
        },
    };
}

function createShooter() {
    const engine = {onXRSessionStart: createEmitter(), onXRSessionEnd: createEmitter()};
    const shooter = makeComponent(ShootBase, {engine, object: makeObject()});
    shooter.handedness = 1; // right
    shooter.haptics = true;
    let shots = 0;
    shooter.shoot = () => shots++;
    shooter.start();
    return {shooter, engine, shots: () => shots};
}

test('shooting keeps working across two XR sessions', () => {
    const {engine, shots} = createShooter();
    for (let i = 1; i <= 2; i++) {
        const session = createSession();
        engine.onXRSessionStart.notify(session, 'immersive-vr');
        session.select('right');
        assert.equal(shots(), i);
        engine.onXRSessionEnd.notify();
        assert.equal(session.listenerCount, 0, 'listener removed on session end');
    }
});

test('one shot per matching selection, none for the other hand', () => {
    const {engine, shots} = createShooter();
    const session = createSession();
    engine.onXRSessionStart.notify(session, 'immersive-vr');
    engine.onXRSessionStart.notify(session, 'immersive-vr'); // repeated notify: no double bind
    session.select('right');
    session.select('left');
    assert.equal(shots(), 1);
});

test('no shots after destruction, and engine listeners are removed', () => {
    const {shooter, engine, shots} = createShooter();
    const session = createSession();
    engine.onXRSessionStart.notify(session, 'immersive-vr');
    shooter.onDestroy();
    session.select('right');
    assert.equal(shots(), 0);
    assert.equal(session.listenerCount, 0);
    assert.equal(engine.onXRSessionStart.size, 0);
    assert.equal(engine.onXRSessionEnd.size, 0);
});

test('a controller without haptic actuators still shoots', () => {
    const {engine, shots} = createShooter();
    const session = createSession();
    engine.onXRSessionStart.notify(session, 'immersive-vr');
    assert.doesNotThrow(() => session.select('right', {hapticActuators: []}));
    assert.doesNotThrow(() => session.select('right', undefined));
    assert.equal(shots(), 2);
});

test('initialized reflects the bound session and cannot be set', () => {
    const {shooter, engine} = createShooter();
    assert.equal(shooter.initialized, false);
    const session = createSession();
    engine.onXRSessionStart.notify(session, 'immersive-vr');
    assert.equal(shooter.initialized, true);
    assert.throws(() => {
        shooter.initialized = false;
    }, TypeError);
    assert.equal(shooter.initialized, true);
    engine.onXRSessionEnd.notify();
    assert.equal(shooter.initialized, false);
});
