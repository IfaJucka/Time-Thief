import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { IGameBridge, World3DEventSink } from '../../bridge';
import { bindWorld3DEventSink } from '../../bridge';
import type { GameSessionState } from '../../shared';

/**
 * Narrowed subset of IGameBridge consumed by the 3D world layer (Member B).
 */
export type Game3DBridge = Pick<
  IGameBridge,
  | 'getState'
  | 'subscribeToState'
  | 'subscribeToEvents'
  | 'subscribeToErrors'
  | 'requestTimelineChange'
  | 'requestChronoAction'
  | 'activateAnchor'
  | 'collectEnergyWell'
  | 'advanceTutorial'
  | 'dispatchCommand'
  | 'isReady'
>;

const Game3DBridgeContext = createContext<Game3DBridge | null>(null);

export interface Game3DBridgeProviderProps {
  bridge: Game3DBridge;
  children: ReactNode;
}

export function Game3DBridgeProvider({
  bridge,
  children,
}: Game3DBridgeProviderProps) {
  return (
    <Game3DBridgeContext.Provider value={bridge}>
      {children}
    </Game3DBridgeContext.Provider>
  );
}

/**
 * Access the active Game3DBridge inside the 3D scene tree.
 */
export function useGame3DBridge(): Game3DBridge {
  const bridge = useContext(Game3DBridgeContext);
  if (!bridge) {
    throw new Error('useGame3DBridge must be used within a Game3DBridgeProvider.');
  }
  return bridge;
}

/**
 * Selector-based subscription to GameSessionState using useSyncExternalStore.
 * Caches the previous selected result to maintain referential stability and avoid
 * redundant React re-renders during high-frequency state updates.
 */
export function useGameSelector<T>(
  selector: (state: GameSessionState | null) => T,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T {
  const bridge = useGame3DBridge();
  const selectorRef = useRef(selector);
  const isEqualRef = useRef(isEqual);
  selectorRef.current = selector;
  isEqualRef.current = isEqual;

  const cacheRef = useRef<{
    initialized: boolean;
    lastState: GameSessionState | null;
    lastSelected: T;
  }>({
    initialized: false,
    lastState: null,
    lastSelected: undefined as unknown as T,
  });

  const subscribe = useCallback(
    (listener: () => void) => bridge.subscribeToState(listener),
    [bridge],
  );

  const getSnapshot = useCallback((): T => {
    const nextState = bridge.getState();
    const cache = cacheRef.current;

    if (cache.initialized && Object.is(cache.lastState, nextState)) {
      return cache.lastSelected;
    }

    const nextSelected = selectorRef.current(nextState);
    if (cache.initialized && isEqualRef.current(cache.lastSelected, nextSelected)) {
      cache.lastState = nextState;
      return cache.lastSelected;
    }

    cache.initialized = true;
    cache.lastState = nextState;
    cache.lastSelected = nextSelected;
    return nextSelected;
  }, [bridge]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Subscribes to World3DEventSink events from src/bridge in a React StrictMode-safe manner.
 * Handler references are kept fresh via ref so inline objects do not churn subscriptions.
 */
export function useWorld3DEvents(handlers: World3DEventSink): void {
  const bridge = useGame3DBridge();
  const handlersRef = useRef<World3DEventSink>(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    // Note: bindWorld3DEventSink accepts IGameBridge in src/bridge/gameEventAdapter.ts,
    // though it only calls subscribeToState and subscribeToEvents (both present on Game3DBridge).
    const sink: World3DEventSink = {
      onStateSync: (state) => handlersRef.current.onStateSync?.(state),
      onTimelineChanged: (event, state) =>
        handlersRef.current.onTimelineChanged?.(event, state),
      onObjectStateChanged: (event, state) =>
        handlersRef.current.onObjectStateChanged?.(event, state),
      onChronoAction: (event, state) =>
        handlersRef.current.onChronoAction?.(event, state),
      onPuzzleCompleted: (event, state) =>
        handlersRef.current.onPuzzleCompleted?.(event, state),
      onTutorialStepStarted: (event, state) =>
        handlersRef.current.onTutorialStepStarted?.(event, state),
      onTutorialSkipped: (event, state) =>
        handlersRef.current.onTutorialSkipped?.(event, state),
      onTutorialCompleted: (event, state) =>
        handlersRef.current.onTutorialCompleted?.(event, state),
      onEnergyWellCollected: (event, state) =>
        handlersRef.current.onEnergyWellCollected?.(event, state),
      onEndingSelected: (event, state) =>
        handlersRef.current.onEndingSelected?.(event, state),
    };

    return bindWorld3DEventSink(bridge as unknown as IGameBridge, sink);
  }, [bridge]);
}
