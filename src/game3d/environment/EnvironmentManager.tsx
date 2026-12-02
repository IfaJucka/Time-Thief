import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameSelector } from '../bridge';
import { getEraVisualConfig, type EraVisualConfig } from '../config/worldConfigs';
import { getLevelVisualDef } from '../levels';
import { getSafeTimelineEra, getSafeWorldId } from '../systems/stateValidation';
import { LowPolyEnvironment } from './LowPolyEnvironment';
import { getWorldKit } from './kits';

const ERA_TRANSITION_DURATION_SEC = 0.6;

interface TransitionSnapshot {
  background: THREE.Color;
  fogColor: THREE.Color;
  fogNear: number;
  fogFar: number;
  ambientColor: THREE.Color;
  ambientIntensity: number;
  hemiSkyColor: THREE.Color;
  hemiGroundColor: THREE.Color;
  hemiIntensity: number;
  dirColor: THREE.Color;
  dirIntensity: number;
}

function configToSnapshot(config: EraVisualConfig): TransitionSnapshot {
  return {
    background: new THREE.Color(config.backgroundColor),
    fogColor: new THREE.Color(config.fogColor),
    fogNear: config.fogNear,
    fogFar: config.fogFar,
    ambientColor: new THREE.Color(config.ambientColor),
    ambientIntensity: config.ambientIntensity,
    hemiSkyColor: new THREE.Color(config.hemisphereSkyColor),
    hemiGroundColor: new THREE.Color(config.hemisphereGroundColor),
    hemiIntensity: config.hemisphereIntensity,
    dirColor: new THREE.Color(config.directionalColor),
    dirIntensity: config.directionalIntensity,
  };
}

function ActiveEnvironmentScene() {
  const level = useGameSelector((s) => s?.level ?? null);
  const visualDef = getLevelVisualDef(level?.levelId);
  const worldId = getSafeWorldId(level?.worldId, visualDef.worldId);
  const activeEra = getSafeTimelineEra(
    useGameSelector((s) => s?.timeline?.activeEra),
  );

  const targetConfig = useMemo(
    () => getEraVisualConfig(worldId, activeEra),
    [worldId, activeEra],
  );

  const bgColorRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);

  const initialSnapshot = useMemo(
    () => configToSnapshot(targetConfig),
    // Only used on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const transitionRef = useRef<{
    from: TransitionSnapshot;
    to: TransitionSnapshot;
    elapsed: number;
    active: boolean;
  }>({
    from: initialSnapshot,
    to: initialSnapshot,
    elapsed: ERA_TRANSITION_DURATION_SEC,
    active: false,
  });

  useEffect(() => {
    const currentFrom: TransitionSnapshot = {
      background: bgColorRef.current?.clone() ?? transitionRef.current.to.background.clone(),
      fogColor: fogRef.current?.color.clone() ?? transitionRef.current.to.fogColor.clone(),
      fogNear: fogRef.current?.near ?? transitionRef.current.to.fogNear,
      fogFar: fogRef.current?.far ?? transitionRef.current.to.fogFar,
      ambientColor:
        ambientRef.current?.color.clone() ?? transitionRef.current.to.ambientColor.clone(),
      ambientIntensity:
        ambientRef.current?.intensity ?? transitionRef.current.to.ambientIntensity,
      hemiSkyColor:
        hemiRef.current?.color.clone() ?? transitionRef.current.to.hemiSkyColor.clone(),
      hemiGroundColor:
        hemiRef.current?.groundColor.clone() ??
        transitionRef.current.to.hemiGroundColor.clone(),
      hemiIntensity: hemiRef.current?.intensity ?? transitionRef.current.to.hemiIntensity,
      dirColor: dirRef.current?.color.clone() ?? transitionRef.current.to.dirColor.clone(),
      dirIntensity: dirRef.current?.intensity ?? transitionRef.current.to.dirIntensity,
    };

    transitionRef.current = {
      from: currentFrom,
      to: configToSnapshot(targetConfig),
      elapsed: 0,
      active: true,
    };
  }, [targetConfig]);

  useFrame((_, delta) => {
    const tr = transitionRef.current;
    if (!tr.active) {
      return;
    }

    tr.elapsed = Math.min(ERA_TRANSITION_DURATION_SEC, tr.elapsed + delta);
    const rawT = tr.elapsed / ERA_TRANSITION_DURATION_SEC;
    const t = rawT * rawT * (3 - 2 * rawT);

    if (bgColorRef.current) {
      bgColorRef.current.copy(tr.from.background).lerp(tr.to.background, t);
    }
    if (fogRef.current) {
      fogRef.current.color.copy(tr.from.fogColor).lerp(tr.to.fogColor, t);
      fogRef.current.near = THREE.MathUtils.lerp(tr.from.fogNear, tr.to.fogNear, t);
      fogRef.current.far = THREE.MathUtils.lerp(tr.from.fogFar, tr.to.fogFar, t);
    }
    if (ambientRef.current) {
      ambientRef.current.color
        .copy(tr.from.ambientColor)
        .lerp(tr.to.ambientColor, t);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        tr.from.ambientIntensity,
        tr.to.ambientIntensity,
        t,
      );
    }
    if (hemiRef.current) {
      hemiRef.current.color
        .copy(tr.from.hemiSkyColor)
        .lerp(tr.to.hemiSkyColor, t);
      hemiRef.current.groundColor
        .copy(tr.from.hemiGroundColor)
        .lerp(tr.to.hemiGroundColor, t);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        tr.from.hemiIntensity,
        tr.to.hemiIntensity,
        t,
      );
    }
    if (dirRef.current) {
      dirRef.current.color.copy(tr.from.dirColor).lerp(tr.to.dirColor, t);
      dirRef.current.intensity = THREE.MathUtils.lerp(
        tr.from.dirIntensity,
        tr.to.dirIntensity,
        t,
      );
    }

    if (rawT >= 1) {
      tr.active = false;
    }
  });

  if (
    !level ||
    !level.layout ||
    !level.objects ||
    typeof level.objects !== 'object'
  ) {
    return <LowPolyEnvironment />;
  }

  const WorldKit = getWorldKit(worldId);

  return (
    <>
      <color
        ref={bgColorRef}
        attach="background"
        args={[initialSnapshot.background.getHex()]}
      />
      <fog
        ref={fogRef}
        attach="fog"
        args={[
          initialSnapshot.fogColor.getHex(),
          initialSnapshot.fogNear,
          initialSnapshot.fogFar,
        ]}
      />

      <ambientLight
        ref={ambientRef}
        color={initialSnapshot.ambientColor}
        intensity={initialSnapshot.ambientIntensity}
      />
      <hemisphereLight
        ref={hemiRef}
        args={[
          initialSnapshot.hemiSkyColor,
          initialSnapshot.hemiGroundColor,
          initialSnapshot.hemiIntensity,
        ]}
      />
      <directionalLight
        ref={dirRef}
        position={[
          targetConfig.directionalPosition[0],
          targetConfig.directionalPosition[1],
          targetConfig.directionalPosition[2],
        ]}
        color={initialSnapshot.dirColor}
        intensity={initialSnapshot.dirIntensity}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      <WorldKit
        worldId={worldId}
        era={activeEra}
        visualConfig={targetConfig}
        level={level}
        visualDef={visualDef}
      />
    </>
  );
}

/**
 * Manages active world kit selection and smooth ~0.6s era visual transitions.
 * Falls back to LowPolyEnvironment when no GameSessionState is available.
 */
export function EnvironmentManager() {
  const hasState = useGameSelector((s) => s !== null);
  if (!hasState) {
    return <LowPolyEnvironment />;
  }
  return <ActiveEnvironmentScene />;
}
