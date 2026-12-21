import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KeyboardController} from '../dist/components/input/keyboard-controller.js';
import {KeyEventType, KeyType} from '../dist/components/input/InputManager.js';
import {makeComponent} from './helpers.mjs';

const NAMES = Object.fromEntries(
    Object.entries(KeyEventType).filter(([, v]) => typeof v === 'number').map(([k, v]) => [v, k])
);

function createKeyboard() {
    const keyboard = makeComponent(KeyboardController);
    const status = new Map();
    keyboard._inputManager = {recordKey: (key, event) => status.set(key, event)};
    const read = (key) => NAMES[status.get(key) ?? KeyEventType.None];
    const down = (code) => keyboard._onKeyDown({code});
    const up = (code) => keyboard._onKeyUp({code});
    return {keyboard, read, down, up};
}

test('press, hold, release and idle frames read Triggered, Pressed, Released, None', () => {
    const {keyboard, read, down, up} = createKeyboard();
    const frames = [];
    down('KeyW');
    keyboard.update(0.016);
    frames.push(read(KeyType.Up));
    keyboard.update(0.016);
    frames.push(read(KeyType.Up));
    up('KeyW');
    keyboard.update(0.016);
    frames.push(read(KeyType.Up));
    keyboard.update(0.016);
    frames.push(read(KeyType.Up));
    keyboard.update(0.016);
    frames.push(read(KeyType.Up));
    assert.deepEqual(frames, ['Triggered', 'Pressed', 'Released', 'None', 'None']);
});

test('a tap entirely between updates still triggers and releases', () => {
    const {keyboard, read, down, up} = createKeyboard();
    down('Space');
    up('Space');
    keyboard.update(0.016);
    assert.equal(read(KeyType.Button1), 'Triggered');
    keyboard.update(0.016);
    assert.equal(read(KeyType.Button1), 'Released');
    keyboard.update(0.016);
    assert.equal(read(KeyType.Button1), 'None');
});

test('an action stays pressed while another of its keys is held', () => {
    const {keyboard, read, down, up} = createKeyboard();
    down('KeyW');
    down('ArrowUp');
    keyboard.update(0.016);
    up('KeyW');
    keyboard.update(0.016);
    assert.equal(read(KeyType.Up), 'Pressed');
    up('ArrowUp');
    keyboard.update(0.016);
    assert.equal(read(KeyType.Up), 'Released');
});

test('auto-repeat keydown events do not retrigger', () => {
    const {keyboard, read, down} = createKeyboard();
    down('KeyA');
    keyboard.update(0.016);
    down('KeyA');
    keyboard.update(0.016);
    assert.equal(read(KeyType.Left), 'Pressed');
});

test('losing focus releases held keys', () => {
    const {keyboard, read, down} = createKeyboard();
    down('KeyD');
    keyboard.update(0.016);
    keyboard._onBlur();
    keyboard.update(0.016);
    assert.equal(read(KeyType.Right), 'Released');
});

test('deactivating clears actions to None', () => {
    const {keyboard, read, down} = createKeyboard();
    globalThis.window ??= {addEventListener() {}, removeEventListener() {}};
    down('KeyS');
    keyboard.update(0.016);
    keyboard.onDeactivate();
    assert.equal(read(KeyType.Down), 'None');
    keyboard.update(0.016);
    assert.equal(read(KeyType.Down), 'None');
});
