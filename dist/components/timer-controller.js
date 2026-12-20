import { Component } from '@wonderlandengine/api';
/**
 * Component that manages time related functions based on the game loop.
 */
export class TimerController extends Component {
    static TypeName = 'timer-controller';
    // Singleton
    static _instance;
    // The time in seconds since the first update.
    _gameTime = 0;
    _schedules = new Map();
    _scheduleId = 0;
    _lastSyncSysClock = 0;
    _tickLength = 0;
    _ticksPerSecond = 20; // Default value
    renderPartialTicks = 0;
    elapsedPartialTicks = 0;
    static get instance() {
        return TimerController._instance;
    }
    init() {
        if (TimerController._instance) {
            console.error('There can only be one instance of TimerController Component');
        }
        TimerController._instance = this;
        this._tickLength = 1.0 / this._ticksPerSecond;
        this._lastSyncSysClock = this._gameTime;
    }
    start() { }
    update(dt) {
        this._gameTime += dt;
        if (this._schedules.size === 0) {
            return;
        }
        // Snapshot the callbacks that are due at the start of this frame. Callbacks
        // scheduled while running (even with a zero delay) wait for the next update,
        // so a self-rescheduling callback runs at most once per frame.
        const due = [];
        this._schedules.forEach((schedule, id) => {
            if (this._gameTime >= schedule.trigger) {
                due.push(id);
            }
        });
        const errors = [];
        for (const id of due) {
            const schedule = this._schedules.get(id);
            // Skip callbacks that an earlier callback unscheduled this frame.
            if (!schedule) {
                continue;
            }
            // Remove before running, so a throwing callback is never replayed.
            this._schedules.delete(id);
            try {
                schedule.callback();
            }
            catch (error) {
                errors.push(error);
            }
        }
        if (errors.length === 1) {
            throw errors[0];
        }
        if (errors.length > 1) {
            throw new AggregateError(errors, 'TimerController: scheduled callbacks failed');
        }
    }
    /**
     * Schedules a callback to be called after a delay.
     */
    schedule(callback, delay) {
        const id = this._scheduleId++;
        this._schedules.set(id, {
            callback: callback,
            trigger: this._gameTime + delay,
        });
        return id;
    }
    /**
     * Unschedules a callback by its id.
     */
    unschedule(id) {
        return this._schedules.delete(id);
    }
    /**
     * Sets the number of ticks per second.
     */
    setTicksPerSecond(ticks) {
        this._ticksPerSecond = ticks;
        this._tickLength = 1.0 / ticks;
    }
    /**
     * Calculates and returns the number of whole ticks that have elapsed.
     * Updates partial tick tracking for smooth animations.
     *
     * @returns Number of whole ticks that have elapsed
     */
    getPartialTicks() {
        this.elapsedPartialTicks =
            (this._gameTime - this._lastSyncSysClock) / this._tickLength;
        this._lastSyncSysClock = this._gameTime;
        this.renderPartialTicks += this.elapsedPartialTicks;
        const i = Math.floor(this.renderPartialTicks);
        this.renderPartialTicks -= i;
        return i;
    }
}
