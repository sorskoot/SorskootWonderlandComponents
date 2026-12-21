import {Component} from '@wonderlandengine/api';
import {property} from '@wonderlandengine/api/decorators.js';

const handedness = ['left', 'right'];

/**
 * Base component for shooting with an XR controller's select action.
 *
 * Listens to `select` on the current XR session and calls {@link ShootBase.shoot} for
 * the configured hand. The listener follows the session lifetime: it is attached on
 * every session start (also when a session is already running), removed when the session
 * ends, and removed when the component is destroyed.
 */
export class ShootBase extends Component {
    static TypeName = 'shoot-base';

    @property.bool(true)
    haptics: boolean = true;

    @property.enum(['Left', 'Right'])
    handedness: number = 0;

    /** The session the select listener is attached to */
    private _session: XRSession | null = null;

    /**
     * True while a `select` listener is attached to the current XR session.
     * @deprecated Read-only status derived from the bound session; it can no longer be set.
     */
    get initialized(): boolean {
        return this._session !== null;
    }

    start() {
        // onXRSessionStart retains the current session, so this also binds immediately
        // when a session is already running.
        this.engine.onXRSessionStart.add(this._onSessionStart);
        this.engine.onXRSessionEnd.add(this._onSessionEnd);
    }

    onDestroy() {
        this.engine.onXRSessionStart.remove(this._onSessionStart);
        this.engine.onXRSessionEnd.remove(this._onSessionEnd);
        this._unbind();
    }

    pulse(gamepad: Gamepad | undefined) {
        const actuator = gamepad?.hapticActuators?.[0];
        if (!actuator) {
            return;
        }
        actuator.pulse(1, 100);
    }

    shoot(transform: Float32Array | number[], rotation: Float32Array | number[]) {}

    private _onSessionStart = (session: XRSession): void => {
        if (this._session === session) {
            return;
        }
        this._unbind();
        session.addEventListener('select', this._onSelect);
        this._session = session;
    };

    private _onSessionEnd = (): void => {
        this._unbind();
    };

    private _onSelect = (e: XRInputSourceEvent): void => {
        if (this.isDestroyed || !this.active) {
            return;
        }
        if (e.inputSource.handedness !== handedness[this.handedness]) {
            return;
        }
        if (this.haptics) {
            this.pulse(e.inputSource.gamepad);
        }
        // todo pass current position and rotation to shoot
        this.shoot(this.object.getPositionWorld(), this.object.getRotationWorld());
    };

    private _unbind(): void {
        this._session?.removeEventListener('select', this._onSelect);
        this._session = null;
    }
}
