import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DARK_CHRONO_COLORS } from '../../shared';
import {
  Game3DBridgeProvider,
  useGame3DBridge,
  useGameSelector,
  type Game3DBridge,
} from '../bridge';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { CONTROLS } from '../config/controls';
import {
  DEFAULT_QUALITY_TIER,
  nextQualityTier,
  type QualityTier,
} from '../config/quality';
import { LEVEL1_PROPOSED_LAYOUT } from '../config/level1Layout';
import { createDevMockBridge } from '../dev/devMockBridge';
import { EffectsManager } from '../effects/EffectsManager';
import { EnvironmentManager } from '../environment/EnvironmentManager';
import { LEVEL_VISUAL_DEFS } from '../levels';
import { PlayerController } from '../player/PlayerController';
import { requestGuidedCrossing } from '../systems/guidedCrossing';
import { InteractionSystem } from '../systems/InteractionSystem';
import { isFiniteWorldPosition } from '../systems/stateValidation';

export interface GameCanvasProps {
  bridge?: Game3DBridge;
  children?: ReactNode;
}

interface SceneErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _errorInfo: ErrorInfo): void {
    console.error('[GameCanvas] 3D scene failed; showing safe fallback.', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <>
          <color attach="background" args={[DARK_CHRONO_COLORS.MAIN_BACKGROUND]} />
          <ambientLight intensity={0.35} color={DARK_CHRONO_COLORS.MOON_SILVER} />
        </>
      );
    }
    return this.props.children;
  }
}

function WebGLContextLifecycle() {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      console.warn('[GameCanvas] WebGL context lost; waiting for restoration.');
    };
    const handleContextRestored = () => {
      console.info('[GameCanvas] WebGL context restored.');
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };
  }, [gl]);

  return null;
}

function isEditableElementFocused(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const active = document.activeElement;
  if (!active) {
    return false;
  }
  const tagName = active.tagName;
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  return active instanceof HTMLElement && active.isContentEditable;
}

function DevShortcuts({
  enabled,
  onCycleQuality,
}: {
  enabled: boolean;
  onCycleQuality: () => void;
}) {
  const bridge = useGame3DBridge();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isEditableElementFocused()) {
        return;
      }
      if (event.key === CONTROLS.TIMELINE_PAST.key) {
        bridge.requestTimelineChange('PAST');
      } else if (event.key === CONTROLS.TIMELINE_PRESENT.key) {
        bridge.requestTimelineChange('PRESENT');
      } else if (event.key === CONTROLS.TIMELINE_FUTURE.key) {
        bridge.requestTimelineChange('FUTURE');
      } else if (event.code === CONTROLS.GUIDED_CROSSING_DEV.code) {
        requestGuidedCrossing();
      } else if (event.code === CONTROLS.TUTORIAL_STEP_DEV.code) {
        const tut = bridge.getState()?.tutorial;
        if (!tut || !tut.isActive) {
          bridge.dispatchCommand({ type: 'REPLAY_TUTORIAL' });
        } else {
          bridge.advanceTutorial();
        }
      } else if (event.key.toLowerCase() === 'v') {
        event.preventDefault();
        onCycleQuality();
      } else if (event.key === '[' || event.key === ']') {
        const currentLevelId = bridge.getState()?.level?.levelId;
        const currentIndex = LEVEL_VISUAL_DEFS.findIndex(
          (level) => level.id === currentLevelId,
        );
        const direction = event.key === '[' ? -1 : 1;
        const nextIndex =
          (currentIndex + direction + LEVEL_VISUAL_DEFS.length) %
          LEVEL_VISUAL_DEFS.length;
        event.preventDefault();
        bridge.dispatchCommand({
          type: 'START_LEVEL',
          levelId: LEVEL_VISUAL_DEFS[nextIndex]!.id,
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bridge, enabled, onCycleQuality]);

  return null;
}

function DevRendererStatsLogger({ enabled }: { enabled: boolean }) {
  const { gl } = useThree();
  const levelId = useGameSelector((s) => s?.level?.levelId ?? null);
  const loggedLevelIdRef = useRef<string | null>(null);

  useFrame(() => {
    if (!enabled || !levelId || loggedLevelIdRef.current === levelId) {
      return;
    }
    loggedLevelIdRef.current = levelId;
    const { calls, triangles } = gl.info.render;
    console.info(
      `[GameCanvas][DEV] renderer.info.render -> calls: ${calls}, triangles: ${triangles}`,
    );
  });

  return null;
}

function GameSceneContent({
  hasExternalBridge,
  quality,
  onCycleQuality,
  children,
}: {
  hasExternalBridge: boolean;
  quality: QualityTier;
  onCycleQuality: () => void;
  children?: ReactNode;
}) {
  const bridge = useGame3DBridge();
  const sessionState = useGameSelector((s) => s);
  const rawFocusPosition = useGameSelector(
    (s) => s?.tutorial?.cameraFocusPosition ?? null,
  );
  const focusPosition = isFiniteWorldPosition(rawFocusPosition)
    ? rawFocusPosition
    : null;
  const warnedUnavailableRef = useRef(false);

  const playerPositionRef = useRef(
    new THREE.Vector3(
      LEVEL1_PROPOSED_LAYOUT.playerSpawn.x,
      LEVEL1_PROPOSED_LAYOUT.playerSpawn.y,
      LEVEL1_PROPOSED_LAYOUT.playerSpawn.z,
    ),
  );
  const playerGroupRef = useRef<THREE.Group | null>(null);
  const isInputLockedRef = useRef(false);

  useEffect(() => {
    const unsub = bridge.subscribeToErrors((error) => {
      if (error.code === 'LOGIC_PORT_UNAVAILABLE' && !warnedUnavailableRef.current) {
        warnedUnavailableRef.current = true;
        console.warn('[GameCanvas] Logic port unavailable:', error.message);
      }
    });
    return unsub;
  }, [bridge]);

  const isUnavailable =
    hasExternalBridge && (!bridge.isReady() || sessionState === null);

  useEffect(() => {
    if (isUnavailable && !warnedUnavailableRef.current) {
      warnedUnavailableRef.current = true;
      console.warn(
        '[GameCanvas] Passed bridge has null state or is not ready (LOGIC_PORT_UNAVAILABLE). Rendering safe empty scene.',
      );
    }
  }, [isUnavailable]);

  if (isUnavailable) {
    return (
      <>
        <color attach="background" args={[DARK_CHRONO_COLORS.MAIN_BACKGROUND]} />
        <ambientLight intensity={0.35} color={DARK_CHRONO_COLORS.MOON_SILVER} />
        {children}
      </>
    );
  }

  return (
    <>
      <DevShortcuts
        enabled={!hasExternalBridge && import.meta.env.DEV}
        onCycleQuality={onCycleQuality}
      />
      <DevRendererStatsLogger enabled={import.meta.env.DEV} />
      <EnvironmentManager quality={quality} />
      <InteractionSystem
        playerPositionRef={playerPositionRef}
        isInputLockedRef={isInputLockedRef}
        quality={quality}
      />
      <EffectsManager playerPositionRef={playerPositionRef} quality={quality} />
      <PlayerController
        playerPositionRef={playerPositionRef}
        playerGroupRef={playerGroupRef}
        isInputLockedRef={isInputLockedRef}
      />
      <ThirdPersonCamera
        followTargetRef={playerPositionRef}
        ignoreRootRef={playerGroupRef}
        focusPosition={focusPosition}
      />
      {children}
    </>
  );
}

/**
 * Reusable React Three Fiber <Canvas> host for TIME THIEF 3D scenes.
 * Uses the provided Game3DBridge, or falls back to the DEV-ONLY mock bridge when omitted.
 */
export function GameCanvas({ bridge, children }: GameCanvasProps) {
  const [quality, setQuality] = useState<QualityTier>(DEFAULT_QUALITY_TIER);
  const cycleQuality = useCallback(() => {
    setQuality((current) => {
      const next = nextQualityTier(current);
      console.info(`[GameCanvas][DEV] quality tier: ${next}`);
      return next;
    });
  }, []);
  const devFallbackBridge = useMemo(
    () => (bridge ? null : createDevMockBridge()),
    [bridge],
  );
  const activeBridge = bridge ?? devFallbackBridge!;

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{ fov: 50, near: 0.1, far: 150, position: [-14, 5.5, 9] }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <SceneErrorBoundary>
        <Game3DBridgeProvider bridge={activeBridge}>
          <WebGLContextLifecycle />
          <GameSceneContent
            hasExternalBridge={Boolean(bridge)}
            quality={quality}
            onCycleQuality={cycleQuality}
          >
            {children}
          </GameSceneContent>
        </Game3DBridgeProvider>
      </SceneErrorBoundary>
    </Canvas>
  );
}
