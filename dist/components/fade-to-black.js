var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Component, MeshComponent } from '@wonderlandengine/api';
import { property } from '@wonderlandengine/api/decorators.js';
import { wlUtils } from '../utils/wlUtils.js';
/**
 * Enum representing the current transition state
 */
var TransitionType;
(function (TransitionType) {
    /** Fading to black (increasing alpha) */
    TransitionType[TransitionType["FadeToBlack"] = 0] = "FadeToBlack";
    /** Fading from black (decreasing alpha) */
    TransitionType[TransitionType["FadeFromBlack"] = 1] = "FadeFromBlack";
    /** No transition in progress */
    TransitionType[TransitionType["None"] = 2] = "None";
})(TransitionType || (TransitionType = {}));
/**
 * Error used to reject the promise of a fade that did not complete: it was reversed by a
 * fade in the opposite direction, or the component was destroyed. See ADR-0002.
 */
export class FadeCancelledError extends Error {
    constructor(message = 'fade-to-black: fade was cancelled') {
        super(message);
        this.name = 'FadeCancelledError';
    }
}
/**
 * FadeToBlack component
 *
 * This component fades the screen to black or from black.
 * It needs some setup to make sure the entire screen fades to black.
 *
 * I usually use a manager to control the flow of the game.
 *
 * Overlapping calls (ADR-0002):
 * - Calling the direction that is already running returns the running fade's promise.
 * - Calling the opposite direction cancels the running fade, rejecting its promise with
 *   {@link FadeCancelledError}, and continues from the current alpha at the same speed.
 * - Destroying the component rejects a pending fade with {@link FadeCancelledError}.
 *
 * Here a few snippets that might help :P
 ```ts
    
// get Component
this._fadeToBlackComponent =
    this.transitionObject.getComponent(FadeToBlack);
this.transitionObject.parent = this.camera;

private async transition(
    ) {
        // maybe we need to stop something in the update
        this._fadeInProgress = true;
        await this._transitionController.fadeToBlack();

        // do something while the screen is black

        await this._transitionController.fadeFromBlack();
        this._fadeInProgress = false;
    }
```
 */
export class FadeToBlack extends Component {
    /** Component registration name in Wonderland Engine */
    static TypeName = 'fade-to-black';
    /**
     * The object that will be faded
     */
    fadeObject;
    /**
     * Time in seconds for the fade transition
     */
    fadeTransitionTime = 0.5;
    /**
     * Color to fade to/from [r, g, b, a]
     */
    fadeColor = [0.0, 0.0, 0.0, 1.0];
    /** Current transition state */
    _transitionInProgress = TransitionType.None;
    /** Material used for fading */
    _fadeMaterial;
    /** Current alpha value */
    _alphaValue = 1.0;
    /** The fade callers are currently awaiting, if any */
    _pending = null;
    /**
     * Initialize the component
     */
    init() {
        // Disable the object on init
        wlUtils.setActive(this.object, false);
        this.object.resetPosition();
    }
    /**
     * Validate required properties and setup component
     */
    start() {
        if (!this.fadeObject) {
            throw new Error('fade-to-black: fadeObject is required');
        }
        if (this.fadeTransitionTime <= 0) {
            throw new Error('fade-to-black: fadeTransitionTime must be greater than 0');
        }
        const meshComponent = this.fadeObject.getComponent(MeshComponent);
        if (!meshComponent) {
            throw new Error('fade-to-black: fadeObject must have a MeshComponent');
        }
        this._fadeMaterial = meshComponent.material;
        if (!this._fadeMaterial) {
            throw new Error('fade-to-black: fadeObject must have a FlatOpaque material');
        }
    }
    /**
     * Begin fade to black transition
     * @returns Promise that resolves when fade is complete
     */
    fadeToBlack() {
        return this._startTransition(TransitionType.FadeToBlack, 0);
    }
    /**
     * Begin fade from black transition
     * @returns Promise that resolves when fade is complete
     */
    fadeFromBlack() {
        return this._startTransition(TransitionType.FadeFromBlack, 1);
    }
    /**
     * Start a transition with the specified type and initial alpha
     * @param type Type of transition to start
     * @param initialAlpha Alpha to start from when no fade is running
     * @returns Promise that resolves when transition is complete
     */
    _startTransition(type, initialAlpha) {
        if (this._transitionInProgress === type && this._pending) {
            return this._pending.promise;
        }
        if (this._transitionInProgress === TransitionType.None) {
            this._alphaValue = initialAlpha;
        }
        else {
            // Reversing: keep the current alpha so the fade continues without a jump.
            this._settle(new FadeCancelledError('fade-to-black: fade was reversed'));
        }
        this._transitionInProgress = type;
        this._setObjectsActive();
        this._updateMaterialColor();
        let resolve;
        let reject;
        const promise = new Promise((res, rej) => {
            resolve = res;
            reject = rej;
        });
        this._pending = { promise, resolve, reject };
        return promise;
    }
    /**
     * Settle the pending fade: resolve it, or reject it with the given error.
     */
    _settle(error) {
        const pending = this._pending;
        this._pending = null;
        if (!pending) {
            return;
        }
        if (error) {
            pending.reject(error);
        }
        else {
            pending.resolve();
        }
    }
    /**
     * Set objects active based on current transition state
     */
    _setObjectsActive() {
        wlUtils.setActive(this.object, true);
        if (this._transitionInProgress === TransitionType.FadeToBlack ||
            this._transitionInProgress === TransitionType.FadeFromBlack) {
            wlUtils.setActive(this.fadeObject, true);
        }
    }
    /**
     * Update the component each frame
     * @param dt Delta time since last frame
     */
    update(dt) {
        if (this._transitionInProgress === TransitionType.None) {
            return;
        }
        let finished = false;
        if (this._transitionInProgress === TransitionType.FadeToBlack) {
            this._alphaValue += dt / this.fadeTransitionTime;
            if (this._alphaValue >= 1) {
                this._alphaValue = 1;
                finished = true;
            }
        }
        else {
            this._alphaValue -= dt / this.fadeTransitionTime;
            if (this._alphaValue <= 0) {
                this._alphaValue = 0;
                finished = true;
            }
        }
        // Apply the final alpha before anyone awaiting the fade is notified.
        this._updateMaterialColor();
        if (finished) {
            if (this._transitionInProgress === TransitionType.FadeFromBlack) {
                wlUtils.setActive(this.object, false);
            }
            this._transitionInProgress = TransitionType.None;
            this._settle();
        }
    }
    /**
     * Reject a pending fade so callers awaiting it are not left hanging.
     */
    onDestroy() {
        this._transitionInProgress = TransitionType.None;
        this._settle(new FadeCancelledError('fade-to-black: component was destroyed'));
    }
    /**
     * Updates the material color with the current alpha value
     */
    _updateMaterialColor() {
        this._fadeMaterial.setColor([
            this.fadeColor[0],
            this.fadeColor[1],
            this.fadeColor[2],
            this._alphaValue,
        ]);
    }
}
__decorate([
    property.object({ required: true })
], FadeToBlack.prototype, "fadeObject", void 0);
__decorate([
    property.float(0.5)
], FadeToBlack.prototype, "fadeTransitionTime", void 0);
__decorate([
    property.color(0.0, 0.0, 0.0, 1.0)
], FadeToBlack.prototype, "fadeColor", void 0);
