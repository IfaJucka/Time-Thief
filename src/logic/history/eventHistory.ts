/**
 * Pure TypeScript append-only EventHistory tracking ordered GameEvents
 * using metadata produced by the shared LogicContext (no separate clock).
 * Supports attempt segmentation / clearing on level restart.
 */

import type { GameEvent } from '../../shared';
import type { LogicContext } from '../common/context';

function cloneEvent(event: GameEvent): GameEvent {
  return JSON.parse(JSON.stringify(event)) as GameEvent;
}

/**
 * Append-only, ordered domain event log scoped to an active level attempt,
 * with archived segments for restarted attempts.
 */
export class EventHistory {
  private readonly context?: LogicContext;
  private activeEvents: GameEvent[] = [];
  private archivedSegments: GameEvent[][] = [];
  private attemptNumber: number = 1;

  constructor(context?: LogicContext) {
    this.context = context;
  }

  /** Returns the shared LogicContext if provided. */
  getContext(): LogicContext | undefined {
    return this.context;
  }

  /** Appends one or more events to the active attempt in strict insertion order. */
  append(...events: readonly GameEvent[]): readonly GameEvent[] {
    for (const event of events) {
      this.activeEvents.push(cloneEvent(event));
    }
    return this.getEvents();
  }

  /** Appends an array of events to the active attempt. */
  appendAll(events: readonly GameEvent[]): readonly GameEvent[] {
    return this.append(...events);
  }

  /** Returns a defensive copy of all events in the active attempt. */
  getEvents(): readonly GameEvent[] {
    return this.activeEvents.map(cloneEvent);
  }

  /** Filters active-attempt events by discriminated union `type`. */
  getEventsByType<TType extends GameEvent['type']>(
    type: TType,
  ): readonly Extract<GameEvent, { type: TType }>[] {
    return this.activeEvents
      .filter(
        (event): event is Extract<GameEvent, { type: TType }> =>
          event.type === type,
      )
      .map((event) => cloneEvent(event) as Extract<GameEvent, { type: TType }>);
  }

  /** Returns the current 1-based attempt counter (increments on restart). */
  getAttemptNumber(): number {
    return this.attemptNumber;
  }

  /** Returns defensive copies of previous archived attempt segments. */
  getArchivedSegments(): readonly (readonly GameEvent[])[] {
    return this.archivedSegments.map((segment) => segment.map(cloneEvent));
  }

  /**
   * Archives the current attempt's events and starts a fresh active segment
   * (used when restarting a level).
   */
  startNewAttempt(): void {
    this.archivedSegments.push(this.activeEvents.map(cloneEvent));
    this.activeEvents = [];
    this.attemptNumber += 1;
  }

  /** Clears the active attempt events (without retaining them in active history). */
  clear(): void {
    this.activeEvents = [];
  }

  /** Returns a plain JSON-serializable copy of the active attempt events. */
  toJSON(): readonly GameEvent[] {
    return this.getEvents();
  }
}
