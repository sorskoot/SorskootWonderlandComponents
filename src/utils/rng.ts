/**
 * This code is an implementation of Alea algorithm; (C) 2010 Johannes Baagøe.
 * Alea is licensed according to the http://en.wikipedia.org/wiki/MIT_License.
 */

const FRAC = 2.3283064365386963e-10; /* 2^-32 */
const MULTIPLIER = 2091639;
/** The carry is the integer part of MULTIPLIER * s0 + c * FRAC, so it stays below this. */
const CARRY_LIMIT = MULTIPLIER;

/**
 * Seeded pseudorandom number generator.
 *
 * A new instance starts from a random seed, so it produces values without an explicit
 * call to {@link RNG.setSeed}. Call `setSeed` for a deterministic, replayable sequence.
 *
 * Replay note: the sequence of `getUniform()` for a given seed is stable, but helpers
 * that consume it (such as `getItems`) may draw a different number of values between
 * versions when their sampling algorithm changes, which changes later values too.
 */
export class RNG {
    _seed = 0;
    _s0 = 0;
    _s1 = 0;
    _s2 = 0;
    _c = 0;

    constructor() {
        // An all-zero state never advances: every draw would be 0 and samplers that
        // reject 0 (getNormal) would loop forever. Start from a random valid state.
        this.setSeed(Math.floor(Math.random() * 0xffffffff) + 1);
    }

    getSeed() {
        return this._seed;
    }

    /**
     * Seed the number generator
     * @type {number} seed - Seed value
     */
    setSeed(seed: number) {
        seed = seed < 1 ? 1 / seed : seed;

        this._seed = seed;
        this._s0 = (seed >>> 0) * FRAC;

        seed = (seed * 69069 + 1) >>> 0;
        this._s1 = seed * FRAC;

        seed = (seed * 69069 + 1) >>> 0;
        this._s2 = seed * FRAC;

        this._c = 1;
        return this;
    }

    /**
     * @returns Pseudorandom value [0,1), uniformly distributed
     */
    getUniform() {
        let t = MULTIPLIER * this._s0 + this._c * FRAC;
        this._s0 = this._s1;
        this._s1 = this._s2;
        this._c = t | 0;
        this._s2 = t - this._c;
        return this._s2;
    }

    /**
     * @param {number} lowerBound The lower end of the range to return a value from, inclusive
     * @param {number} upperBound The upper end of the range to return a value from, inclusive
     * @returns Pseudorandom value [lowerBound, upperBound], using RNG.getUniform() to distribute the value
     */
    getUniformInt(lowerBound: number, upperBound: number) {
        let max = Math.max(lowerBound, upperBound);
        let min = Math.min(lowerBound, upperBound);
        return Math.floor(this.getUniform() * (max - min + 1)) + min;
    }

    /**
     * @param {number} lowerBound The lower end of the range to return a value from, inclusive
     * @param {number} upperBound The upper end of the range to return a value from, inclusive
     * @returns Pseudorandom value [lowerBound, upperBound], using RNG.getUniform() to distribute the value
     */
    getUniformFloat(lowerBound: number, upperBound: number) {
        let max = Math.max(lowerBound, upperBound);
        let min = Math.min(lowerBound, upperBound);
        return this.getUniform() * (max - min) + min;
    }

    /**
     * @param mean Mean value
     * @param stddev Standard deviation. ~95% of the absolute values will be lower than 2*stddev.
     * @returns A normally distributed pseudorandom value
     */
    getNormal(mean = 0, stddev = 1) {
        let u, v, r;
        do {
            u = 2 * this.getUniform() - 1;
            v = 2 * this.getUniform() - 1;
            r = u * u + v * v;
        } while (r > 1 || r == 0);

        let gauss = u * Math.sqrt((-2 * Math.log(r)) / r);
        return mean + gauss * stddev;
    }

    /**
     * @returns Pseudorandom value [1,100] inclusive, uniformly distributed
     */
    getPercentage() {
        return 1 + Math.floor(this.getUniform() * 100);
    }

    /**
     * @param {Array} array Array to pick a random item from
     * @returns Randomly picked item, null when length=0
     */
    getItem(array: Array<any>) {
        if (!array.length) {
            return null;
        }
        return array[Math.floor(this.getUniform() * array.length)];
    }

    /**
     * Gets random unique items from an array. Duplicate values (compared with
     * SameValueZero, so repeated object references count once) are only returned once.
     * @param array the array to get items from
     * @param amount the amount of items to get; capped at the number of unique values
     * @returns the randomly picked unique items; an empty array if there are none
     */
    getItems<T>(array: readonly T[], amount: number): T[] {
        const unique = Array.from(new Set(array));
        const count = Math.min(Math.max(Math.floor(amount) || 0, 0), unique.length);
        if (count === 0) {
            return [];
        }
        this.shuffleArray(unique);
        return unique.slice(0, count);
    }

    /**
     * @param {Array} array Array to randomize
     * @returns New array with randomized items
     */
    shuffle(array: Array<any>) {
        let result = [];
        let clone = array.slice();
        while (clone.length) {
            let index = clone.indexOf(this.getItem(clone));
            result.push(clone.splice(index, 1)[0]);
        }
        return result;
    }

    /**
     * @param {Object} data key = whatever, value=weight (relative probability)
     * @returns whatever
     */
    getWeightedValue(data: any) {
        let total = 0;

        for (let id in data) {
            total += data[id];
        }
        let random = this.getUniform() * total;

        let id,
            part = 0;
        for (id in data) {
            part += data[id];
            if (random < part) {
                return id;
            }
        }

        // If by some floating-point annoyance we have
        // random >= total, just return the last id.
        return id;
    }

    /**
     * Get RNG state. Useful for storing the state and re-setting it via setState.
     * @returns Internal state
     */
    getState() {
        return [this._s0, this._s1, this._s2, this._c];
    }

    randomNonRepeatingValues(min: number, max: number, valueCount: number): number[] {
        const count = max - min;
        const values = new Array<number>(count);
        for (let x = 0; x < count; x++) {
            values[x] = x + min;
        }

        this.shuffleArray(values);

        let results = [];

        for (let x = 0; x < valueCount && x < values.length; x++) {
            results.push(values[x]);
        }
        return results;
    }

    shuffleArray<T>(array: T[]) {
        // shuffle array
        for (let x = array.length - 1; x >= 0; x--) {
            let index = this.getUniformInt(0, x); // Second argument is inclusive
            const temp: T = array[x];
            array[x] = array[index];
            array[index] = temp;
        }
    }

    /**
     * Set a previously retrieved state.
     * @throws Error when the state is not a valid Alea state: three fractions in [0, 1)
     * followed by an integer carry in [0, CARRY_LIMIT), and not all zero (a state that
     * never advances).
     */
    setState(state: readonly number[]) {
        if (state.length < 4) {
            throw new Error('RNG.setState: state must contain four values');
        }
        // Check indices explicitly: every() and similar skip holes in sparse arrays.
        for (let i = 0; i < 3; i++) {
            const v = state[i];
            if (typeof v !== 'number' || !(v >= 0 && v < 1)) {
                throw new Error(`RNG.setState: state[${i}] must be a number in [0, 1)`);
            }
        }
        const carry = state[3];
        if (!Number.isInteger(carry) || carry < 0 || carry >= CARRY_LIMIT) {
            throw new Error(
                `RNG.setState: state[3] must be an integer in [0, ${CARRY_LIMIT})`
            );
        }
        if (state[0] === 0 && state[1] === 0 && state[2] === 0 && carry === 0) {
            throw new Error('RNG.setState: an all-zero state is invalid');
        }
        this._s0 = state[0];
        this._s1 = state[1];
        this._s2 = state[2];
        this._c = state[3];
        return this;
    }

    /**
     * Returns a cloned RNG
     */
    clone() {
        let clone = new RNG();
        return clone.setState(this.getState());
    }
}

export const rng = new RNG().setSeed(Date.now());
