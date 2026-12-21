var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Component } from '@wonderlandengine/api';
import { property } from '@wonderlandengine/api/decorators.js';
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
    haptics = true;
    handedness = 0;
    /** The session the select listener is attached to */
    _session = null;
    /**
     * True while a `select` listener is attached to the current XR session.
     * @deprecated Read-only status derived from the bound session; it can no longer be set.
     */
    get initialized() {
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
    pulse(gamepad) {
        const actuator = gamepad?.hapticActuators?.[0];
        if (!actuator) {
            return;
        }
        actuator.pulse(1, 100);
    }
    shoot(transform, rotation) { }
    _onSessionStart = (session) => {
        if (this._session === session) {
            return;
        }
        this._unbind();
        session.addEventListener('select', this._onSelect);
        this._session = session;
    };
    _onSessionEnd = () => {
        this._unbind();
    };
    _onSelect = (e) => {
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
    _unbind() {
        this._session?.removeEventListener('select', this._onSelect);
        this._session = null;
    }
}
__decorate([
    property.bool(true)
], ShootBase.prototype, "haptics", void 0);
__decorate([
    property.enum(['Left', 'Right'])
], ShootBase.prototype, "handedness", void 0);
