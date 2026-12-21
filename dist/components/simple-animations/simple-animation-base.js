var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Component } from '@wonderlandengine/api';
import { property } from '@wonderlandengine/api/decorators.js';
import { Easing, lerp } from '../../utils/lerp.js';
/**
 * Enum defining the different lerp types available for animations
 */
export var SimpleAnimationLerpType;
(function (SimpleAnimationLerpType) {
    SimpleAnimationLerpType[SimpleAnimationLerpType["Linear"] = 0] = "Linear";
    SimpleAnimationLerpType[SimpleAnimationLerpType["EaseIn"] = 1] = "EaseIn";
    SimpleAnimationLerpType[SimpleAnimationLerpType["EaseOut"] = 2] = "EaseOut";
    SimpleAnimationLerpType[SimpleAnimationLerpType["EaseInOut"] = 3] = "EaseInOut";
})(SimpleAnimationLerpType || (SimpleAnimationLerpType = {}));
/**
 * Enum defining the different animation styles
 */
export var SimpleAnimationStyle;
(function (SimpleAnimationStyle) {
    SimpleAnimationStyle[SimpleAnimationStyle["Once"] = 0] = "Once";
    SimpleAnimationStyle[SimpleAnimationStyle["Loop"] = 1] = "Loop";
    SimpleAnimationStyle[SimpleAnimationStyle["PingPong"] = 2] = "PingPong";
})(SimpleAnimationStyle || (SimpleAnimationStyle = {}));
/**
 * Base component for simple animations in Wonderland Engine.
 *
 * This component provides the foundation for creating simple animations that
 * usually start as soon as an object becomes active. It handles timing, easing,
 * and different animation styles (once, loop, ping-pong).
 *
 * Derived components should override the `onLerpUpdate` method to implement
 * specific animation behaviors.
 */
export class SimpleAnimationBase extends Component {
    static TypeName = 'simple-animation-base';
    /**
     * Duration of the animation in seconds
     */
    duration = 1.0;
    /**
     * The easing method to use for the animation
     */
    method;
    /**
     * The animation style (once, loop, ping-pong)
     */
    style;
    /**
     * Delay in seconds before the animation starts
     */
    startDelay = 0.0;
    /**
     * Whether the animation should start automatically when the component activates
     */
    autoStart = true;
    /**
     * Time elapsed since the animation started
     * @private
     */
    _elapsedTime = 0;
    /**
     * Current normalized lerp value (0-1)
     * @private
     */
    _lerpValue = 0;
    /**
     * Whether the animation is currently active
     * @private
     */
    _isLerping = false;
    /**
     * Direction of the animation (1 = forward, -1 = backward)
     * @private
     */
    _direction = 1;
    /**
     * Whether the animation is currently delayed
     * @private
     */
    _isDelayed = false;
    /**
     * Current delay time counter
     * @private
     */
    _delayTimer = 0;
    /**
     * Optional callback function that will be called when the animation completes
     * @private
     */
    _onComplete;
    /**
     * Called when the component is started.
     * Initializes and activates the animation if autoStart is true.
     */
    start() {
        if (this.autoStart) {
            this.startLerp();
        }
    }
    /**
     * Called when the component is activated
     */
    onActivate() {
        // Component activation handler
    }
    /**
     * Called when the component is deactivated
     */
    onDeactivate() {
        // Component deactivation handler
    }
    /**
     * Update method called every frame.
     * Handles the animation timing and calls onLerpUpdate with the current lerp value.
     *
     * Time is carried across boundaries: time left over after the start delay, a loop
     * or a ping-pong turn counts toward the next segment. When a `Once` animation
     * completes, the final pose is applied before the completion callback runs.
     *
     * @param deltaTime - Time in seconds since the last frame
     */
    update(deltaTime) {
        if (!this._isLerping) {
            return;
        }
        // Handle start delay, carrying over any time past it.
        if (this._isDelayed) {
            this._delayTimer += deltaTime;
            if (this._delayTimer < this.startDelay) {
                return;
            }
            deltaTime = this._delayTimer - this.startDelay;
            this._isDelayed = false;
        }
        const duration = this.duration;
        let completed = false;
        switch (this.style) {
            case SimpleAnimationStyle.Loop:
                this._elapsedTime = (this._elapsedTime + deltaTime) % duration;
                this._lerpValue = this._elapsedTime / duration;
                break;
            case SimpleAnimationStyle.PingPong: {
                // One cycle is forward then backward: 2 * duration.
                this._elapsedTime = (this._elapsedTime + deltaTime) % (2 * duration);
                const forward = this._elapsedTime <= duration;
                this._direction = forward ? 1 : -1;
                this._lerpValue = forward
                    ? this._elapsedTime / duration
                    : 2 - this._elapsedTime / duration;
                break;
            }
            default:
                this._elapsedTime = Math.min(this._elapsedTime + deltaTime, duration);
                this._lerpValue = this._elapsedTime / duration;
                completed = this._elapsedTime >= duration;
                break;
        }
        this.onLerpUpdate(this._ease(this._lerpValue));
        if (completed) {
            this._isLerping = false;
            this._notifyComplete();
        }
    }
    /**
     * Applies the configured easing method to a normalized value.
     * @private
     */
    _ease(value) {
        switch (this.method) {
            case SimpleAnimationLerpType.EaseIn:
                return lerp(0, 1, value, Easing.InCubic);
            case SimpleAnimationLerpType.EaseOut:
                return lerp(0, 1, value, Easing.OutCubic);
            case SimpleAnimationLerpType.EaseInOut:
                return lerp(0, 1, value, Easing.InOutCubic);
            case SimpleAnimationLerpType.Linear:
            default:
                return lerp(0, 1, value, Easing.Linear);
        }
    }
    /**
     * Start or restart the animation
     *
     * @param onComplete - Optional callback function that will be called when the animation
     * completes, after the final pose has been applied. It may restart the animation.
     * @returns Reference to this component for method chaining
     * @throws Error when `duration` is not greater than 0
     */
    startLerp(onComplete) {
        if (!(this.duration > 0)) {
            throw new Error(`${this.constructor.TypeName}: duration must be greater than 0`);
        }
        this._reset();
        this._isLerping = true;
        this._onComplete = onComplete;
        if (this.startDelay > 0) {
            this._isDelayed = true;
            this._delayTimer = 0;
        }
        return this;
    }
    /**
     * Stop the animation
     *
     * @returns Reference to this component for method chaining
     */
    stopLerp() {
        this._isLerping = false;
        return this;
    }
    /**
     * Reset the animation state
     * @private
     */
    _reset() {
        this._elapsedTime = 0;
        this._lerpValue = 0;
        this._direction = 1;
        this._isLerping = false;
        this._isDelayed = false;
        this._delayTimer = 0;
    }
    /**
     * Notify completion callback if one exists
     * @private
     */
    _notifyComplete() {
        // Detach first, so a callback that restarts the animation keeps its new callback.
        const onComplete = this._onComplete;
        this._onComplete = undefined;
        onComplete?.();
    }
    /**
     * Override this method in derived classes to implement specific animation behavior
     *
     * @param lerpValue - Current animation value (0-1) with easing applied
     * @protected
     */
    onLerpUpdate(lerpValue) {
        // Override this method in derived classes to perform actions during the lerp
    }
}
__decorate([
    property.float(1.0)
], SimpleAnimationBase.prototype, "duration", void 0);
__decorate([
    property.enum(Object.keys(SimpleAnimationLerpType).filter((e) => isNaN(Number(e))))
], SimpleAnimationBase.prototype, "method", void 0);
__decorate([
    property.enum(Object.keys(SimpleAnimationStyle).filter((e) => isNaN(Number(e))))
], SimpleAnimationBase.prototype, "style", void 0);
__decorate([
    property.float(0.0)
], SimpleAnimationBase.prototype, "startDelay", void 0);
__decorate([
    property.bool(true)
], SimpleAnimationBase.prototype, "autoStart", void 0);
