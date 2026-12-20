import {Coroutine} from './Coroutine.js';

/**
 * Class to be used with the CoroutineManager. It mimics the coroutine behavior in Unity.
 *
 * @example:
 * Create Coroutine object with a generator function. The generator function could yield a number to wait for that amount of time.
 * ```typescript
 * const coroutine = new Coroutine(function* () {
 *    console.log('Hello');
 *    yield new WaitForSeconds(1); // Wait for 1 second.
 *    console.log('World');
 * });
 * ```
 * In a component, add the coroutine to the CoroutineManager.
 * ```typescript
 * const coroutineManager = new CoroutineManager();
 * const id = coroutineManager.addCoroutine(coroutine);
 * ```
 * And call it in the update loop.
 * ```typescript
 * update(deltaTime: number) {
 *    this.coroutineManager.update(deltaTime);
 * }
 *
 * To remove the coroutine, call stopCoroutine with the id. This runs the generator's
 * `finally` blocks.
 * ```typescript
 * this.coroutineManager.stopCoroutine(id);
 * ```
 */
export class CoroutineManager {
    private coroutines: Map<number, Coroutine> = new Map();
    private nextId: number = 0;

    addCoroutine(coroutine: Coroutine): number {
        const id = this.nextId++;
        this.coroutines.set(id, coroutine);
        return id;
    }

    /**
     * Stops a coroutine and removes it. The generator's `return()` is called, so its
     * `finally` blocks run (ADR-0003); see {@link Coroutine.stop}. Unknown or finished ids
     * are ignored. The coroutine is removed even if a `finally` block throws.
     */
    stopCoroutine(id: number): void {
        const coroutine = this.coroutines.get(id);
        if (!coroutine) {
            return;
        }
        this.coroutines.delete(id);
        coroutine.stop();
    }

    /**
     * Advances every coroutine that was running when the update started. Coroutines
     * added during this update first advance on the next update; coroutines stopped
     * during this update are not advanced.
     */
    update(deltaTime: number) {
        const running = Array.from(this.coroutines.entries());
        for (const [id, coroutine] of running) {
            if (this.coroutines.get(id) !== coroutine) {
                continue;
            }
            if (!coroutine.update(deltaTime)) {
                this.coroutines.delete(id);
            }
        }
    }
}
