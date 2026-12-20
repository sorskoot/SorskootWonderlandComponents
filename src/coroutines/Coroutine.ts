/**
 * Wraps a generator so it can be driven by a {@link CoroutineManager}.
 */
export class Coroutine {
    private generator: Generator<any, void, unknown>;
    private _running = false;
    private _stopped = false;
    private _stopAfterStep = false;

    constructor(generator: Generator<any, void, unknown>) {
        this.generator = generator;
    }

    /** True once the coroutine has been stopped; it never advances again. */
    get stopped(): boolean {
        return this._stopped;
    }

    /**
     * Advances the generator by one step.
     * @returns false when the coroutine finished or was stopped and should be removed.
     */
    update(deltaTime: number): boolean {
        if (this._stopped) {
            return false;
        }
        let done: boolean | undefined;
        this._running = true;
        try {
            done = this.generator.next(deltaTime).done;
        } finally {
            this._running = false;
        }
        if (this._stopAfterStep) {
            // stop() was called from inside this step; a running generator cannot be
            // returned, so do it now that the step has finished.
            this._stopAfterStep = false;
            if (!done) {
                this.generator.return();
            }
            return false;
        }
        return !done;
    }

    /**
     * Stops the coroutine by calling the generator's `return()`, so its `finally` blocks
     * run (ADR-0003). Cleanup must be synchronous: a `yield` inside `finally` is not
     * resumed. Errors thrown by `finally` blocks propagate to the caller. Calling it from
     * inside the coroutine's own step defers `return()` until that step finishes.
     */
    stop(): void {
        if (this._stopped) {
            return;
        }
        this._stopped = true;
        if (this._running) {
            this._stopAfterStep = true;
            return;
        }
        this.generator.return();
    }
}
