/**
 * This code is an implementation of Alea algorithm; (C) 2010 Johannes Baagøe.
 * Alea is licensed according to the http://en.wikipedia.org/wiki/MIT_License.
 */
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
export declare class RNG {
    _seed: number;
    _s0: number;
    _s1: number;
    _s2: number;
    _c: number;
    constructor();
    getSeed(): number;
    /**
     * Seed the number generator
     * @type {number} seed - Seed value
     */
    setSeed(seed: number): this;
    /**
     * @returns Pseudorandom value [0,1), uniformly distributed
     */
    getUniform(): number;
    /**
     * @param {number} lowerBound The lower end of the range to return a value from, inclusive
     * @param {number} upperBound The upper end of the range to return a value from, inclusive
     * @returns Pseudorandom value [lowerBound, upperBound], using RNG.getUniform() to distribute the value
     */
    getUniformInt(lowerBound: number, upperBound: number): number;
    /**
     * @param {number} lowerBound The lower end of the range to return a value from, inclusive
     * @param {number} upperBound The upper end of the range to return a value from, inclusive
     * @returns Pseudorandom value [lowerBound, upperBound], using RNG.getUniform() to distribute the value
     */
    getUniformFloat(lowerBound: number, upperBound: number): number;
    /**
     * @param mean Mean value
     * @param stddev Standard deviation. ~95% of the absolute values will be lower than 2*stddev.
     * @returns A normally distributed pseudorandom value
     */
    getNormal(mean?: number, stddev?: number): number;
    /**
     * @returns Pseudorandom value [1,100] inclusive, uniformly distributed
     */
    getPercentage(): number;
    /**
     * @param {Array} array Array to pick a random item from
     * @returns Randomly picked item, null when length=0
     */
    getItem(array: Array<any>): any;
    /**
     * Gets random unique items from an array. Duplicate values (compared with
     * SameValueZero, so repeated object references count once) are only returned once.
     * @param array the array to get items from
     * @param amount the amount of items to get; capped at the number of unique values
     * @returns the randomly picked unique items; an empty array if there are none
     */
    getItems<T>(array: readonly T[], amount: number): T[];
    /**
     * @param {Array} array Array to randomize
     * @returns New array with randomized items
     */
    shuffle(array: Array<any>): any[];
    /**
     * @param {Object} data key = whatever, value=weight (relative probability)
     * @returns whatever
     */
    getWeightedValue(data: any): string | undefined;
    /**
     * Get RNG state. Useful for storing the state and re-setting it via setState.
     * @returns Internal state
     */
    getState(): number[];
    randomNonRepeatingValues(min: number, max: number, valueCount: number): number[];
    shuffleArray<T>(array: T[]): void;
    /**
     * Set a previously retrieved state.
     * @throws Error when the state is not a valid Alea state: three fractions in [0, 1)
     * followed by an integer carry in [0, CARRY_LIMIT), and not all zero (a state that
     * never advances).
     */
    setState(state: readonly number[]): this;
    /**
     * Returns a cloned RNG
     */
    clone(): RNG;
}
export declare const rng: RNG;
