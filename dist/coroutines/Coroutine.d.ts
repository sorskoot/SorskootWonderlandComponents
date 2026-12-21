/**
 * Wraps a generator so it can be driven by a {@link CoroutineManager}.
 */
export declare class Coroutine {
    private generator;
    private _running;
    private _stopped;
    private _stopAfterStep;
    constructor(generator: Generator<any, void, unknown>);
    /** True once the coroutine has been stopped; it never advances again. */
    get stopped(): boolean;
    /**
     * Advances the generator by one step.
     * @returns false when the coroutine finished or was stopped and should be removed.
     */
    update(deltaTime: number): boolean;
    /**
     * Stops the coroutine by calling the generator's `return()`, so its `finally` blocks
     * run (ADR-0003). Cleanup must be synchronous: a `yield` inside `finally` is not
     * resumed. Errors thrown by `finally` blocks propagate to the caller. Calling it from
     * inside the coroutine's own step defers `return()` until that step finishes.
     */
    stop(): void;
}
