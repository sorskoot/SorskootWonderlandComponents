import {Component} from '@wonderlandengine/api';
import {InputManager, KeyEventType, KeyType} from './InputManager.js';

/**
 * Component that handles keyboard input and converts it to a standardized input format.
 * Works with the InputManager to provide unified input handling across different devices.
 *
 * Each action (KeyType) reports one state per update, following ADR-0004:
 * - Triggered: the first update after the action was pressed
 * - Pressed: every following update while any of its keys is held
 * - Released: the first update after its last key was released
 * - None: afterwards
 *
 * An action stays held while any of its physical keys is down, so releasing `KeyW` while
 * `ArrowUp` is still held keeps Up pressed. A press and release that both happen between
 * two updates still reports Triggered, then Released. Losing window focus releases every
 * key, and deactivating the component clears its actions to None.
 *
 * Usage:
 * Add this component to an object in your scene. Only one instance should exist.
 * The component will automatically connect to the InputManager and start sending
 * keyboard events through the standardized input system.
 */
export class KeyboardController extends Component {
    static TypeName = 'keyboard-controller';

    // Singleton instance
    private static _instance: KeyboardController | null = null;

    /**
     * Gets the singleton instance of KeyboardController
     * @throws Error if the instance hasn't been initialized yet
     */
    static get instance(): KeyboardController {
        if (!KeyboardController._instance) {
            throw new Error(
                'KeyboardController: Instance not yet initialized. Make sure the component is active in your scene.'
            );
        }
        return KeyboardController._instance;
    }

    private _inputManager!: InputManager;

    private readonly _upCodes = ['KeyW', 'ArrowUp', 'Numpad8'];
    private readonly _downCodes = ['KeyS', 'ArrowDown', 'Numpad2'];
    private readonly _leftCodes = ['KeyA', 'ArrowLeft', 'Numpad4'];
    private readonly _rightCodes = ['KeyD', 'ArrowRight', 'Numpad6'];
    private readonly _spaceCodes = ['Space'];
    private readonly _escapeCodes = ['Escape'];

    private readonly _keyboardMap = new Map<KeyType, string[]>([
        [KeyType.Up, this._upCodes],
        [KeyType.Down, this._downCodes],
        [KeyType.Left, this._leftCodes],
        [KeyType.Right, this._rightCodes],
        [KeyType.Button1, this._spaceCodes],
        [KeyType.Back, this._escapeCodes],
    ]);

    /** Physical key codes currently held, per action */
    private readonly _heldCodes = new Map<KeyType, Set<string>>();

    /** Actions that received a new key press since the last update */
    private readonly _pressedSinceUpdate = new Set<KeyType>();

    /** The state last reported to the InputManager, per action */
    private readonly _reported = new Map<KeyType, KeyEventType>();

    /**
     * Initialize the component and setup the singleton instance
     */
    init(): void {
        if (KeyboardController._instance) {
            throw new Error(
                'KeyboardController: There can only be one instance of KeyboardController Component'
            );
        }
        KeyboardController._instance = this;
    }

    /**
     * Start the component and get reference to the InputManager
     * @throws Error if InputManager instance cannot be found
     */
    start(): void {
        try {
            this._inputManager = InputManager.instance;
        } catch (error) {
            throw new Error(
                'KeyboardController: Failed to get InputManager instance. Make sure InputManager is active in your scene.'
            );
        }
    }

    /**
     * Reports one state per action to the InputManager (see the class description).
     *
     * @param delta Time since last frame in seconds
     */
    update(delta: number): void {
        for (const keyType of this._keyboardMap.keys()) {
            const held = (this._heldCodes.get(keyType)?.size ?? 0) > 0;
            const pressed = this._pressedSinceUpdate.has(keyType);
            const previous = this._reported.get(keyType) ?? KeyEventType.None;
            const wasDown =
                previous === KeyEventType.Triggered || previous === KeyEventType.Pressed;

            let next: KeyEventType;
            if (wasDown) {
                next = held ? KeyEventType.Pressed : KeyEventType.Released;
            } else if (held || pressed) {
                next = KeyEventType.Triggered;
            } else {
                next = KeyEventType.None;
            }

            this._report(keyType, next);
        }
        this._pressedSinceUpdate.clear();
    }

    /**
     * Register event listeners when component is activated
     */
    onActivate(): void {
        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
        window.addEventListener('blur', this._onBlur);
    }

    /**
     * Remove event listeners and clear all actions when component is deactivated
     */
    onDeactivate(): void {
        window.removeEventListener('keydown', this._onKeyDown);
        window.removeEventListener('keyup', this._onKeyUp);
        window.removeEventListener('blur', this._onBlur);

        // update() does not run while inactive, so clear the reported state now.
        this._heldCodes.clear();
        this._pressedSinceUpdate.clear();
        for (const keyType of this._keyboardMap.keys()) {
            this._report(keyType, KeyEventType.None);
        }
    }

    /**
     * Records a state with the InputManager when it changed.
     */
    private _report(keyType: KeyType, state: KeyEventType): void {
        if ((this._reported.get(keyType) ?? KeyEventType.None) === state) {
            return;
        }
        this._reported.set(keyType, state);
        this._inputManager?.recordKey(keyType, state);
    }

    /**
     * Maps a keyboard code to the corresponding input type
     * @param code The keyboard code to check
     * @returns The corresponding KeyType or undefined if not mapped
     */
    private _getTypeFromCode(code: string): KeyType | undefined {
        for (const [type, codes] of this._keyboardMap) {
            if (codes.includes(code)) {
                return type;
            }
        }
        return undefined;
    }

    /**
     * Event handler for keydown events
     * @param event The keyboard event
     */
    private _onKeyDown = (event: KeyboardEvent): void => {
        const keyType = this._getTypeFromCode(event.code);
        if (keyType === undefined) {
            return;
        }
        let codes = this._heldCodes.get(keyType);
        if (!codes) {
            codes = new Set();
            this._heldCodes.set(keyType, codes);
        }
        if (!codes.has(event.code)) {
            // A new physical press; auto-repeat events for a held key are ignored.
            codes.add(event.code);
            this._pressedSinceUpdate.add(keyType);
        }
    };

    /**
     * Event handler for keyup events
     * @param event The keyboard event
     */
    private _onKeyUp = (event: KeyboardEvent): void => {
        const keyType = this._getTypeFromCode(event.code);
        if (keyType !== undefined) {
            this._heldCodes.get(keyType)?.delete(event.code);
        }
    };

    /**
     * Releases every key when the window loses focus, since key up events will not arrive.
     */
    private _onBlur = (): void => {
        this._heldCodes.clear();
    };

    /**
     * Clean up when component is destroyed
     */
    onDestroy(): void {
        if (KeyboardController._instance === this) {
            KeyboardController._instance = null;
        }
    }
}

export namespace KeyboardController {
    /**
     * States a key can be in during processing
     * @deprecated No longer used by KeyboardController; kept for compatibility.
     */
    export enum KeyPressState {
        /** Key is not being tracked */
        None,
        /** Key was just pressed this frame */
        Pressed,
        /** Key has been pressed for one frame */
        Down,
        /** Key continues to be held down */
        StayDown,
        /** Key was just released */
        Up,
    }

    /**
     * Type definition for tracking all key states
     * @deprecated No longer used by KeyboardController; kept for compatibility.
     */
    export type KeyStates = {
        [key in KeyType]?: KeyPressState;
    };
}
