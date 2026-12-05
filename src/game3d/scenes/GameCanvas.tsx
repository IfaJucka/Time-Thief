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
import {
  Game3DBridgeProvider,
  useGame3DBridge,
  useGameSelector,
  type Game3DBridge,
} from '../bridge';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { CONTROLS } from '../config/controls';
import {
  detectDefaultQualityTier,
  getQualitySettings,
  mapGraphicsQualityToTier,
  nextQualityTier,
  type QualityTier,
} from '../config/quality';
import { QualityTierProvider } from '../config/qualityContext';
import type { GameSettingsData, WorldPosition } from '../../shared';
import { LEVEL1_PROPOSED_LAYOUT } from '../config/level1Layout';
import { createDevMockBridge } from '../dev/devMockBridge';
import { EffectsManager } from '../effects/EffectsManager';
import { PostProcessingPipeline } from '../effects/PostProcessingPipeline';
import { GameAudioController } from '../audio/GameAudioController';
import type { AudioVolumeSettings } from '../audio/AudioManager';
import { EnvironmentManager } from '../environment/EnvironmentManager';
import { LEVEL_VISUAL_DEFS } from '../levels';
import { setActivePbrQualityTier } from '../materials/pbrMaterialLibrary';
import { PlayerController } from '../player/PlayerController';
import { requestGuidedCrossing } from '../systems/guidedCrossing';
import { InteractionSystem } from '../systems/InteractionSystem';
import { publishScenePerfSnapshot } from '../systems/performanceMonitor';
import { isFiniteWorldPosition, getSafeTimelineEra } from '../systems/stateValidation';

export interface GameCanvasProps {
  bridge?: Game3DBridge;
  graphicsQuality?: GameSettingsData['graphicsQuality'];
  cameraSensitivity?: GameSettingsData['cameraSensitivity'];
  audioSettings?: AudioVolumeSettings;
  adaptiveQuality?: boolean;
  onSceneReady?: (levelId: string | null) => void;
  children?: ReactNode;
}

function areFocusPositionsEqual(
  a: WorldPosition | null,
  b: WorldPosition | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

/**
 * Monitors rolling frame time and steps down quality one tier at a time
 * when sustained frame times exceed 36ms (< ~28 FPS) on average laptops.
 */
function AdaptiveQualityMonitor({
  enabled,
  quality,
  onStepDown,
}: {
  enabled: boolean;
  quality: QualityTier;
  onStepDown: () => void;
}) {
  const sampleTimeRef = useRef(0);
  const frameCountRef = useRef(0);

  useFrame((_, delta) => {
    if (!enabled || quality === 'low') {
      sampleTimeRef.current = 0;
      frameCountRef.current = 0;
      return;
    }

    const clamped = Math.min(delta, 0.25);
    sampleTimeRef.current += clamped;
    frameCountRef.current += 1;

    if (sampleTimeRef.current >= 3.0) {
      const avgFrameMs = (sampleTimeRef.current / frameCountRef.current) * 1000;
      sampleTimeRef.current = 0;
      frameCountRef.current = 0;
      if (avgFrameMs > 45) {
        onStepDown();
      }
    }
  });

  return null;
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
          <color attach="background" args={['#76BDF2']} />
          <ambientLight intensity={1.4} color="#FFF6E7" />
        </>
      );
    }
    return this.props.children;
  }
}

function WebGLContextLifecycle({
  quality,
  onMaxAnisotropyDetected,
}: {
  quality: QualityTier;
  onMaxAnisotropyDetected: (maxAnisotropy: number) => void;
}) {
  const { gl } = useThree();

  useEffect(() => {
    onMaxAnisotropyDetected(gl.capabilities.getMaxAnisotropy());
  }, [gl, onMaxAnisotropyDetected]);

  useEffect(() => {
    const qualitySettings = getQualitySettings(quality);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = qualitySettings.enableSoftShadows
      ? THREE.PCFSoftShadowMap
      : THREE.PCFShadowMap;
    gl.shadowMap.needsUpdate = true;
    setActivePbrQualityTier(quality, gl.capabilities.getMaxAnisotropy());
  }, [gl, quality]);

  useEffect(() => {
    const canvas = gl.domElement;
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

function DevRendererStatsLogger({
  enabled,
  quality,
  onSceneReady,
}: {
  enabled: boolean;
  quality: QualityTier;
  onSceneReady?: (levelId: string | null) => void;
}) {
  const { gl } = useThree();
  const levelId = useGameSelector((s) => s?.level?.levelId ?? null);
  const activeEra = getSafeTimelineEra(useGameSelector((s) => s?.timeline?.activeEra));
  const loggedLevelIdRef = useRef<string | null>(null);
  const notifiedReadyRef = useRef<string | null>(null);
  const windowTimeRef = useRef(0);
  const windowFramesRef = useRef(0);
  const worstMsRef = useRef(0);

  useFrame((_, delta) => {
    const dtMs = Math.min(delta, 0.25) * 1000;
    windowTimeRef.current += dtMs;
    windowFramesRef.current += 1;
    if (dtMs > worstMsRef.current) {
      worstMsRef.current = dtMs;
    }

    if (notifiedReadyRef.current !== levelId) {
      notifiedReadyRef.current = levelId;
      onSceneReady?.(levelId);
    }

    if (windowTimeRef.current >= 500 && windowFramesRef.current > 0) {
      const avgMs = windowTimeRef.current / windowFramesRef.current;
      const fps = avgMs > 0 ? Math.min(240, 1000 / avgMs) : 60;
      publishScenePerfSnapshot({
        fps: Math.round(fps * 10) / 10,
        avgFrameMs: Math.round(avgMs * 100) / 100,
        worstFrameMs: Math.round(worstMsRef.current * 100) / 100,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        quality,
        levelId,
        activeEra,
        updatedAtMs: Date.now(),
      });
      windowTimeRef.current = 0;
      windowFramesRef.current = 0;
      worstMsRef.current = 0;
    }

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
  cameraSensitivity,
  audioSettings,
  adaptiveQuality,
  onCycleQuality,
  onStepDownQuality,
  onSceneReady,
  children,
}: {
  hasExternalBridge: boolean;
  quality: QualityTier;
  cameraSensitivity: number;
  audioSettings?: AudioVolumeSettings;
  adaptiveQuality: boolean;
  onCycleQuality: () => void;
  onStepDownQuality: () => void;
  onSceneReady?: (levelId: string | null) => void;
  children?: ReactNode;
}) {
  const bridge = useGame3DBridge();
  const hasSessionState = useGameSelector((s) => s !== null);
  const rawFocusPosition = useGameSelector(
    (s) => s?.tutorial?.cameraFocusPosition ?? null,
    areFocusPositionsEqual,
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
  const isSprintingRef = useRef(false);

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
    hasExternalBridge && (!bridge.isReady() || !hasSessionState);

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
        <color attach="background" args={['#76BDF2']} />
        <ambientLight intensity={1.4} color="#FFF6E7" />
        {children}
      </>
    );
  }

  return (
    <>
      <AdaptiveQualityMonitor
        enabled={adaptiveQuality}
        quality={quality}
        onStepDown={onStepDownQuality}
      />
      <DevShortcuts
        enabled={!hasExternalBridge && import.meta.env.DEV}
        onCycleQuality={onCycleQuality}
      />
      <DevRendererStatsLogger
        enabled={import.meta.env.DEV}
        quality={quality}
        onSceneReady={onSceneReady}
      />
      <EnvironmentManager quality={quality} playerPositionRef={playerPositionRef} />
      <InteractionSystem
        playerPositionRef={playerPositionRef}
        isInputLockedRef={isInputLockedRef}
        quality={quality}
      />
      <EffectsManager playerPositionRef={playerPositionRef} quality={quality} />
      <GameAudioController audioSettings={audioSettings} />
      <PlayerController
        playerPositionRef={playerPositionRef}
        playerGroupRef={playerGroupRef}
        isInputLockedRef={isInputLockedRef}
        isSprintingRef={isSprintingRef}
      />
      <ThirdPersonCamera
        followTargetRef={playerPositionRef}
        ignoreRootRef={playerGroupRef}
        focusPosition={focusPosition}
        cameraSensitivity={cameraSensitivity}
        isSprintingRef={isSprintingRef}
      />
      {quality !== 'low' ? <PostProcessingPipeline quality={quality} /> : null}
      {children}
    </>
  );
}

/**
 * Reusable React Three Fiber <Canvas> host for TIME THIEF 3D scenes.
 * Uses the provided Game3DBridge, or falls back to the DEV-ONLY mock bridge when omitted.
 */
export function GameCanvas({
  bridge,
  graphicsQuality,
  cameraSensitivity = 0.6,
  audioSettings,
  adaptiveQuality = true,
  onSceneReady,
  children,
}: GameCanvasProps) {
  const [quality, setQuality] = useState<QualityTier>(() =>
    graphicsQuality
      ? mapGraphicsQualityToTier(graphicsQuality)
      : detectDefaultQualityTier(),
  );
  const [maxAnisotropy, setMaxAnisotropy] = useState(8);

  useEffect(() => {
    if (graphicsQuality) {
      setQuality(mapGraphicsQualityToTier(graphicsQuality));
    }
  }, [graphicsQuality]);

  const cycleQuality = useCallback(() => {
    setQuality((current) => {
      const next = nextQualityTier(current);
      console.info(`[GameCanvas][DEV] quality tier: ${next}`);
      return next;
    });
  }, []);

  const stepDownQuality = useCallback(() => {
    setQuality((current) =>
      current === 'high' ? 'medium' : current === 'medium' ? 'low' : 'low',
    );
  }, []);

  const devFallbackBridge = useMemo(
    () => (bridge ? null : createDevMockBridge()),
    [bridge],
  );
  const activeBridge = bridge ?? devFallbackBridge!;
  const dprRange = getQualitySettings(quality).dprRange;

  return (
    <Canvas
      shadows
      dpr={[dprRange[0], dprRange[1]]}
      gl={{
        antialias: quality !== 'low',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{ fov: 50, near: 0.1, far: 150, position: [-14, 5.5, 9] }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <SceneErrorBoundary>
        <Game3DBridgeProvider bridge={activeBridge}>
          <QualityTierProvider quality={quality} maxAnisotropy={maxAnisotropy}>
            <WebGLContextLifecycle
              quality={quality}
              onMaxAnisotropyDetected={setMaxAnisotropy}
            />
            <GameSceneContent
              hasExternalBridge={Boolean(bridge)}
              quality={quality}
              cameraSensitivity={cameraSensitivity}
              audioSettings={audioSettings}
              adaptiveQuality={adaptiveQuality}
              onCycleQuality={cycleQuality}
              onStepDownQuality={stepDownQuality}
              onSceneReady={onSceneReady}
            >
              {children}
            </GameSceneContent>
          </QualityTierProvider>
        </Game3DBridgeProvider>
      </SceneErrorBoundary>
    </Canvas>
  );
}
