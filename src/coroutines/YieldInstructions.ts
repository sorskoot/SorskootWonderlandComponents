/**
 * Waits for a number of seconds to pass before continuing.
 * @param seconds the number of seconds to wait
 */
export function* waitForSeconds(seconds: number) {
    let elapsedTime = 0;
    while (elapsedTime < seconds) {
        const deltaTime: number = yield;
        elapsedTime += deltaTime;
    }
}

/**
 * Waits for a condition to be true before continuing.
 * @param conditionFn the function to check if the condition is true
 */
export function* waitForCondition(conditionFn: () => boolean) {
    while (!conditionFn()) {
        yield;
    }
}

/**
 * Waits for a promise to settle before continuing. Returns the resolved value, or throws
 * the rejection reason (whatever it is, including falsy values such as `false` or `0`).
 * @param promise the promise to wait for
 */
export function* waitForPromise<T>(promise: Promise<T>) {
    let isSettled = false;
    let isRejected = false;
    let result: T | undefined;
    let error: unknown;

    promise.then(
        (res) => {
            isSettled = true;
            result = res;
        },
        (err) => {
            isSettled = true;
            isRejected = true;
            error = err;
        }
    );

    while (!isSettled) {
        yield;
    }

    // Track rejection separately: a promise can reject with a falsy reason.
    if (isRejected) {
        throw error;
    }

    return result;
}
