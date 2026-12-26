// Work done one piece at a time, in order, where a piece that fails still
// gets its answer and doesn't stop the ones after it. The slide worker's
// requests run this way: the renderer isn't re-entrant, and a request left
// unanswered would leave the page waiting for good.

/** How a turn went. */
export type Outcome<Value> = { value: Value } | { error: unknown };

/** Turns taken in order. */
export class Turns {
  private queue: Promise<void> = Promise.resolve();

  /** Runs `work` after every turn before it, then tells `done` how it
   * went. */
  take<Value>(work: () => Promise<Value>, done: (outcome: Outcome<Value>) => void): void {
    this.queue = this.queue.then(async () => {
      let outcome: Outcome<Value>;
      try {
        outcome = { value: await work() };
      } catch (error) {
        outcome = { error };
      }
      done(outcome);
    });
  }
}
