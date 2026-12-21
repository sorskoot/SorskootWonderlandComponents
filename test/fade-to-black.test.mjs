import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FadeToBlack, FadeCancelledError} from '../dist/components/fade-to-black.js';
import {makeComponent, makeObject, flushPromises} from './helpers.mjs';

function createFade() {
    const colors = [];
    const fade = makeComponent(FadeToBlack, {object: makeObject()});
    fade.fadeObject = makeObject();
    fade.fadeTransitionTime = 1;
    fade._fadeMaterial = {setColor: (c) => colors.push([...c])};
    const alpha = () => colors.at(-1)[3];
    return {fade, alpha};
}

/** Records how a promise settled. */
function track(promise) {
    const state = {status: 'pending'};
    promise.then(
        () => (state.status = 'resolved'),
        (error) => {
            state.status = 'rejected';
            state.error = error;
        }
    );
    return state;
}

test('the starting alpha is applied immediately', () => {
    const {fade, alpha} = createFade();
    fade.fadeToBlack();
    assert.equal(alpha(), 0);
});

test('a sequential fade to and from black resolves both', async () => {
    const {fade, alpha} = createFade();
    const toBlack = track(fade.fadeToBlack());
    fade.update(1);
    await flushPromises();
    assert.equal(toBlack.status, 'resolved');
    assert.equal(alpha(), 1);
    const fromBlack = track(fade.fadeFromBlack());
    fade.update(1);
    await flushPromises();
    assert.equal(fromBlack.status, 'resolved');
    assert.equal(alpha(), 0);
});

test('a same-direction call returns the running promise', async () => {
    const {fade} = createFade();
    const first = fade.fadeToBlack();
    const state = track(first);
    fade.update(0.5);
    assert.equal(fade.fadeToBlack(), first);
    fade.update(0.5);
    await flushPromises();
    assert.equal(state.status, 'resolved');
});

test('an opposite call rejects the first fade and reverses from the current alpha', async () => {
    const {fade, alpha} = createFade();
    const toBlack = track(fade.fadeToBlack());
    fade.update(0.5);
    assert.equal(alpha(), 0.5);

    const fromBlack = track(fade.fadeFromBlack());
    await flushPromises();
    assert.equal(toBlack.status, 'rejected');
    assert.ok(toBlack.error instanceof FadeCancelledError);
    assert.equal(alpha(), 0.5, 'no jump when reversing');

    fade.update(0.25);
    assert.equal(alpha(), 0.25);
    fade.update(0.25);
    await flushPromises();
    assert.equal(alpha(), 0);
    assert.equal(fromBlack.status, 'resolved');
});

test('destroying the component rejects a pending fade', async () => {
    const {fade} = createFade();
    const pending = track(fade.fadeToBlack());
    fade.onDestroy();
    await flushPromises();
    assert.equal(pending.status, 'rejected');
    assert.ok(pending.error instanceof FadeCancelledError);
});
