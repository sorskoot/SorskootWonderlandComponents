import { Component } from '@wonderlandengine/api';
/**
 * Base component for shooting with an XR controller's select action.
 *
 * Listens to `select` on the current XR session and calls {@link ShootBase.shoot} for
 * the configured hand. The listener follows the session lifetime: it is attached on
 * every session start (also when a session is already running), removed when the session
 * ends, and removed when the component is destroyed.
 */
export declare class ShootBase extends Component {
    static TypeName: string;
    haptics: boolean;
    handedness: number;
    /** The session the select listener is attached to */
    private _session;
    /**
     * True while a `select` listener is attached to the current XR session.
     * @deprecated Read-only status derived from the bound session; it can no longer be set.
     */
    get initialized(): boolean;
    start(): void;
    onDestroy(): void;
    pulse(gamepad: Gamepad | undefined): void;
    shoot(transform: Float32Array | number[], rotation: Float32Array | number[]): void;
    private _onSessionStart;
    private _onSessionEnd;
    private _onSelect;
    private _unbind;
}
