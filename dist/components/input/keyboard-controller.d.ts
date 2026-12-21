import { Component } from '@wonderlandengine/api';
import { KeyType } from './InputManager.js';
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
export declare class KeyboardController extends Component {
    static TypeName: string;
    private static _instance;
    /**
     * Gets the singleton instance of KeyboardController
     * @throws Error if the instance hasn't been initialized yet
     */
    static get instance(): KeyboardController;
    private _inputManager;
    private readonly _upCodes;
    private readonly _downCodes;
    private readonly _leftCodes;
    private readonly _rightCodes;
    private readonly _spaceCodes;
    private readonly _escapeCodes;
    private readonly _keyboardMap;
    /** Physical key codes currently held, per action */
    private readonly _heldCodes;
    /** Actions that received a new key press since the last update */
    private readonly _pressedSinceUpdate;
    /** The state last reported to the InputManager, per action */
    private readonly _reported;
    /**
     * Initialize the component and setup the singleton instance
     */
    init(): void;
    /**
     * Start the component and get reference to the InputManager
     * @throws Error if InputManager instance cannot be found
     */
    start(): void;
    /**
     * Reports one state per action to the InputManager (see the class description).
     *
     * @param delta Time since last frame in seconds
     */
    update(delta: number): void;
    /**
     * Register event listeners when component is activated
     */
    onActivate(): void;
    /**
     * Remove event listeners and clear all actions when component is deactivated
     */
    onDeactivate(): void;
    /**
     * Records a state with the InputManager when it changed.
     */
    private _report;
    /**
     * Maps a keyboard code to the corresponding input type
     * @param code The keyboard code to check
     * @returns The corresponding KeyType or undefined if not mapped
     */
    private _getTypeFromCode;
    /**
     * Event handler for keydown events
     * @param event The keyboard event
     */
    private _onKeyDown;
    /**
     * Event handler for keyup events
     * @param event The keyboard event
     */
    private _onKeyUp;
    /**
     * Releases every key when the window loses focus, since key up events will not arrive.
     */
    private _onBlur;
    /**
     * Clean up when component is destroyed
     */
    onDestroy(): void;
}
export declare namespace KeyboardController {
    /**
     * States a key can be in during processing
     * @deprecated No longer used by KeyboardController; kept for compatibility.
     */
    enum KeyPressState {
        /** Key is not being tracked */
        None = 0,
        /** Key was just pressed this frame */
        Pressed = 1,
        /** Key has been pressed for one frame */
        Down = 2,
        /** Key continues to be held down */
        StayDown = 3,
        /** Key was just released */
        Up = 4
    }
    /**
     * Type definition for tracking all key states
     * @deprecated No longer used by KeyboardController; kept for compatibility.
     */
    type KeyStates = {
        [key in KeyType]?: KeyPressState;
    };
}
