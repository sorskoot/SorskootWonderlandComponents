import {Worker} from 'node:worker_threads';

/**
 * Runs `source` (an ES module body) in a worker thread and resolves with the value it
 * posts. Rejects if it does not finish within `timeoutMs`, terminating the worker so a
 * nonterminating loop cannot hang the test run.
 */
export function runWithDeadline(source, timeoutMs = 2000) {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL(`data:text/javascript,${encodeURIComponent(source)}`));
        const timer = setTimeout(() => {
            worker.terminate();
            reject(new Error(`did not finish within ${timeoutMs} ms`));
        }, timeoutMs);
        worker.once('message', (value) => {
            clearTimeout(timer);
            worker.terminate();
            resolve(value);
        });
        worker.once('error', (error) => {
            clearTimeout(timer);
            reject(error);
        });
    });
}

/** File URL of a compiled module in dist, usable from a data: URL worker. */
export function distUrl(relative) {
    return new URL(`../dist/${relative}`, import.meta.url).href;
}
