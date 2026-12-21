import { SimpleAnimationBase } from './simple-animation-base.js';
/**
 * Component for animating an object's rotation between two Euler offsets
 *
 * This component extends SimpleAnimationBase to animate an object's local rotation from
 * its starting rotation plus an offset (from) to its starting rotation plus another
 * offset (to). Offsets are Euler angles in degrees, applied in the object's local frame
 * after the starting rotation, which is captured when the component starts. Euler
 * angles are interpolated, so offsets of 360 degrees or more produce full turns.
 */
export declare class TweenRotationAnimation extends SimpleAnimationBase {
    static TypeName: string;
    static InheritProperties: boolean;
    /**
     * Starting rotation offset relative to the object's initial rotation
     */
    from: number[];
    /**
     * Ending rotation offset relative to the object's initial rotation
     */
    to: number[];
    /**
     * The object's initial rotation when animation starts
     * @private
     */
    private _startRotation;
    /**
     * Initialize the component, capturing the object's initial rotation
     */
    start(): void;
    /**
     * Called by SimpleAnimationBase with the current animation progress value
     * Calculates and applies the interpolated rotation based on the animation progress
     *
     * @param value - Current animation value (0-1) with easing applied
     * @protected
     */
    protected onLerpUpdate(value: number): void;
}
