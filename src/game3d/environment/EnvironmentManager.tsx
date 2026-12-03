import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import * as THREE from 'three';
import type { LevelState } from '../../shared';
import { useGameSelector } from '../bridge';
import { getQualitySettings, type QualityTier } from '../config/quality';
import { getEraVisualConfig, type EraVisualConfig } from '../config/worldConfigs';
import { getLevelVisualDef } from '../levels';
import { getSafeTimelineEra, getSafeWorldId } from '../systems/stateValidation';
import { LowPolyEnvironment } from './LowPolyEnvironment';
import { getWorldKit } from './kits';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;
const ERA_TRANSITION_DURATION_SEC = 0.6;

function areEnvironmentLevelsEqual(
  a: LevelState | null,
  b: LevelState | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    a.levelId !== b.levelId ||
    a.worldId !== b.worldId ||
    a.layout.riverCenterX !== b.layout.riverCenterX ||
    a.layout.riverWidth !== b.layout.riverWidth
  ) {
    return false;
  }
  const aKeys = Object.keys(a.objects);
  const bKeys = Object.keys(b.objects);
  return aKeys.length === bKeys.length && aKeys.every((k, i) => k === bKeys[i]);
}

interface TransitionSnapshot {
  background: THREE.Color;
  fogColor: THREE.Color;
  fogNear: number;
  fogFar: number;
  skyZenithColor: THREE.Color;
  skyHorizonColor: THREE.Color;
  sunColor: THREE.Color;
  accentColor: THREE.Color;
  sunIntensity: number;
  exposure: number;
  ambientColor: THREE.Color;
  ambientIntensity: number;
  hemiSkyColor: THREE.Color;
  hemiGroundColor: THREE.Color;
  hemiIntensity: number;
  dirColor: THREE.Color;
  dirIntensity: number;
  dirPosition: THREE.Vector3;
}

interface SkyUniforms {
  uZenith: { value: THREE.Color };
  uHorizon: { value: THREE.Color };
  uSunColor: { value: THREE.Color };
  uSunDirection: { value: THREE.Vector3 };
  uSunIntensity: { value: number };
}

function configToSnapshot(config: EraVisualConfig): TransitionSnapshot {
  return {
    background: new THREE.Color(config.backgroundColor),
    fogColor: new THREE.Color(config.fogColor),
    fogNear: config.fogNear,
    fogFar: config.fogFar,
    skyZenithColor: new THREE.Color(config.skyZenithColor),
    skyHorizonColor: new THREE.Color(config.skyHorizonColor),
    sunColor: new THREE.Color(config.sunColor),
    accentColor: new THREE.Color(config.accentGlowColor),
    sunIntensity: config.sunIntensity,
    exposure: config.exposure,
    ambientColor: new THREE.Color(config.ambientColor),
    ambientIntensity: config.ambientIntensity,
    hemiSkyColor: new THREE.Color(config.hemisphereSkyColor),
    hemiGroundColor: new THREE.Color(config.hemisphereGroundColor),
    hemiIntensity: config.hemisphereIntensity,
    dirColor: new THREE.Color(config.directionalColor),
    dirIntensity: config.directionalIntensity,
    dirPosition: new THREE.Vector3(...config.directionalPosition),
  };
}

const SKY_VERTEX_SHADER = `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDirection;
  uniform float uSunIntensity;
  varying vec3 vDirection;
  void main() {
    float horizon = smoothstep(-0.2, 0.62, vDirection.y);
    float sun = pow(max(dot(normalize(vDirection), normalize(uSunDirection)), 0.0), 28.0);
    vec3 sky = mix(uHorizon, uZenith, horizon);
    sky += uSunColor * sun * uSunIntensity;
    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function updateLightformerColor(
  refs: Array<THREE.Mesh | null>,
  index: number,
  from: THREE.Color,
  to: THREE.Color,
  progress: number,
): void {
  const material = refs[index]?.material;
  if (!(material instanceof THREE.MeshBasicMaterial)) return;
  material.color.copy(from).lerp(to, progress);
}

function VoxelCloud({
  position,
  scale,
}: {
  position: [number, number, number];
  scale: number;
}) {
  const cloudRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (cloudRef.current) {
      cloudRef.current.position.x = position[0] + ((clock.elapsedTime * 0.12) % 18);
    }
  });

  return (
    <group ref={cloudRef} position={position} scale={scale}>
      <mesh position={[-1.2, 0, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[2, 0.45, 0.8]} />
        <meshLambertMaterial color="#F6FCFF" />
      </mesh>
      <mesh position={[0, 0.16, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[2.2, 0.65, 1]} />
        <meshLambertMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[1.15, 0, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[1.7, 0.42, 0.85]} />
        <meshLambertMaterial color="#EAF7FF" />
      </mesh>
    </group>
  );
}

const ActiveEnvironmentScene = memo(function ActiveEnvironmentScene({ quality }: { quality: QualityTier }) {
  const level = useGameSelector(
    (s) => s?.level ?? null,
    areEnvironmentLevelsEqual,
  );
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
  const lightformerRefs = useRef<Array<THREE.Mesh | null>>([]);
  const { gl } = useThree();
  const shadowCenter = useMemo(() => new THREE.Vector3(), []);
  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uZenith: { value: new THREE.Color(targetConfig.skyZenithColor) },
          uHorizon: { value: new THREE.Color(targetConfig.skyHorizonColor) },
          uSunColor: { value: new THREE.Color(targetConfig.sunColor) },
          uSunDirection: {
            value: new THREE.Vector3(...targetConfig.directionalPosition).normalize(),
          },
          uSunIntensity: { value: targetConfig.sunIntensity },
        },
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: true,
      }),
    // The first target config seeds the sky; transitions update its uniforms.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const skyUniforms: SkyUniforms = {
    uZenith: skyMaterial.uniforms.uZenith! as { value: THREE.Color },
    uHorizon: skyMaterial.uniforms.uHorizon! as { value: THREE.Color },
    uSunColor: skyMaterial.uniforms.uSunColor! as { value: THREE.Color },
    uSunDirection: skyMaterial.uniforms.uSunDirection! as {
      value: THREE.Vector3;
    },
    uSunIntensity: skyMaterial.uniforms.uSunIntensity! as { value: number },
  };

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
    return () => {
      skyMaterial.dispose();
    };
  }, [skyMaterial]);

  useEffect(() => {
    const currentFrom: TransitionSnapshot = {
      background: bgColorRef.current?.clone() ?? transitionRef.current.to.background.clone(),
      fogColor: fogRef.current?.color.clone() ?? transitionRef.current.to.fogColor.clone(),
      fogNear: fogRef.current?.near ?? transitionRef.current.to.fogNear,
      fogFar: fogRef.current?.far ?? transitionRef.current.to.fogFar,
      skyZenithColor: skyUniforms.uZenith.value.clone(),
      skyHorizonColor: skyUniforms.uHorizon.value.clone(),
      sunColor: skyUniforms.uSunColor.value.clone(),
      accentColor: transitionRef.current.to.accentColor.clone(),
      sunIntensity: skyUniforms.uSunIntensity.value,
      exposure: gl.toneMappingExposure,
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
      dirPosition:
        dirRef.current?.position.clone().sub(shadowCenter) ??
        transitionRef.current.to.dirPosition.clone(),
    };

    transitionRef.current = {
      from: currentFrom,
      to: configToSnapshot(targetConfig),
      elapsed: 0,
      active: true,
    };
  }, [gl, skyMaterial, targetConfig]);

  useFrame(({ camera }, delta) => {
    const tr = transitionRef.current;
    if (dirRef.current) {
      camera.getWorldPosition(shadowCenter);
      const snappedX = Math.round(shadowCenter.x * 2) * 0.5;
      const snappedZ = Math.round(shadowCenter.z * 2) * 0.5;
      const positionT = tr.active
        ? THREE.MathUtils.smoothstep(
            tr.elapsed,
            0,
            ERA_TRANSITION_DURATION_SEC,
          )
        : 1;
      const fromPosition = tr.active ? tr.from.dirPosition : tr.to.dirPosition;
      dirRef.current.target.position.set(snappedX, 0, snappedZ);
      dirRef.current.position.set(
        snappedX + THREE.MathUtils.lerp(fromPosition.x, tr.to.dirPosition.x, positionT),
        THREE.MathUtils.lerp(fromPosition.y, tr.to.dirPosition.y, positionT),
        snappedZ + THREE.MathUtils.lerp(fromPosition.z, tr.to.dirPosition.z, positionT),
      );
      dirRef.current.target.updateMatrixWorld();
    }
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
      fogRef.current.near = THREE.MathUtils.lerp(
        tr.from.fogNear,
        tr.to.fogNear,
        t,
      );
      fogRef.current.far = THREE.MathUtils.lerp(
        tr.from.fogFar,
        tr.to.fogFar,
        t,
      );
    }
    updateLightformerColor(
      lightformerRefs.current,
      0,
      tr.from.sunColor,
      tr.to.sunColor,
      t,
    );
    updateLightformerColor(
      lightformerRefs.current,
      1,
      tr.from.accentColor,
      tr.to.accentColor,
      t,
    );
    updateLightformerColor(
      lightformerRefs.current,
      2,
      tr.from.skyHorizonColor,
      tr.to.skyHorizonColor,
      t,
    );
    skyUniforms.uZenith.value
      .copy(tr.from.skyZenithColor)
      .lerp(tr.to.skyZenithColor, t);
    skyUniforms.uHorizon.value
      .copy(tr.from.skyHorizonColor)
      .lerp(tr.to.skyHorizonColor, t);
    skyUniforms.uSunColor.value
      .copy(tr.from.sunColor)
      .lerp(tr.to.sunColor, t);
    skyUniforms.uSunDirection.value
      .copy(tr.from.dirPosition)
      .lerp(tr.to.dirPosition, t)
      .normalize();
    skyUniforms.uSunIntensity.value = THREE.MathUtils.lerp(
      tr.from.sunIntensity,
      tr.to.sunIntensity,
      t,
    );
    gl.toneMappingExposure = THREE.MathUtils.lerp(
      tr.from.exposure,
      tr.to.exposure,
      t,
    );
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
      <mesh material={skyMaterial} renderOrder={-100} raycast={NO_RAYCAST}>
        <sphereGeometry args={[90, 24, 12]} />
      </mesh>
      <Environment resolution={32} frames={1} background={false}>
        <Lightformer
          ref={(mesh) => { lightformerRefs.current[0] = mesh; }}
          form="rect"
          color={targetConfig.sunColor}
          intensity={3.2}
          position={[0, 7, -8]}
          rotation={[0, 0, 0]}
          scale={[9, 4, 1]}
        />
        <Lightformer
          ref={(mesh) => { lightformerRefs.current[1] = mesh; }}
          form="rect"
          color={targetConfig.accentGlowColor}
          intensity={2.2}
          position={[-8, 2, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[5, 3, 1]}
        />
        <Lightformer
          ref={(mesh) => { lightformerRefs.current[2] = mesh; }}
          form="ring"
          color={targetConfig.skyHorizonColor}
          intensity={1.5}
          position={[6, 3, 4]}
          scale={[4, 4, 1]}
        />
      </Environment>
      {activeEra === 'FUTURE' && getQualitySettings(quality).enableExtras && (
        <Stars radius={70} depth={35} count={72} factor={1.2} saturation={0.2} fade speed={0.08} />
      )}
      {getQualitySettings(quality).enableExtras && (
        <>
          <VoxelCloud position={[-16, 12, -12]} scale={1.1} />
          <VoxelCloud position={[2, 14, -18]} scale={0.8} />
          <VoxelCloud position={[12, 11, -7]} scale={0.7} />
        </>
      )}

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
        shadow-mapSize-height={getQualitySettings(quality).shadowMapSize}
        shadow-mapSize-width={getQualitySettings(quality).shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.00015}
        shadow-normalBias={0.025}
      />

      <WorldKit
        worldId={worldId}
        era={activeEra}
        visualConfig={targetConfig}
        level={level}
        visualDef={visualDef}
        quality={quality}
      />
    </>
  );
});

/**
 * Manages active world kit selection and smooth ~0.6s era visual transitions.
 * Falls back to LowPolyEnvironment when no GameSessionState is available.
 */
export function EnvironmentManager({ quality }: { quality: QualityTier }) {
  const hasState = useGameSelector((s) => s !== null);
  if (!hasState) {
    return <LowPolyEnvironment />;
  }
  return <ActiveEnvironmentScene quality={quality} />;
}
