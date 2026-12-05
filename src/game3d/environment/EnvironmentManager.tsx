import { memo, useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import * as THREE from 'three';
import type { LevelState } from '../../shared';
import { useGameSelector } from '../bridge';
import { getQualitySettings, type QualityTier } from '../config/quality';
import { getEraVisualConfig, type EraVisualConfig } from '../config/worldConfigs';
import { getLevelVisualDef } from '../levels';
import { setActivePbrQualityTier } from '../materials/pbrMaterialLibrary';
import { getSafeTimelineEra, getSafeWorldId } from '../systems/stateValidation';
import { LowPolyEnvironment } from './LowPolyEnvironment';
import { getWorldKit } from './kits';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;
const ERA_TRANSITION_DURATION_SEC = 0.6;
const SHADOW_FRUSTUM_HALF_EXTENT = 18;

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
  cloudColor: THREE.Color;
  cloudHighlightColor: THREE.Color;
  cloudCoverage: number;
  sunIntensity: number;
  exposure: number;
  envIntensity: number;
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
  uCloudColor: { value: THREE.Color };
  uCloudHighlight: { value: THREE.Color };
  uCloudCoverage: { value: number };
  uTime: { value: number };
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
    cloudColor: new THREE.Color(config.cloudColor),
    cloudHighlightColor: new THREE.Color(config.cloudHighlightColor),
    cloudCoverage: config.cloudCoverage,
    sunIntensity: config.sunIntensity,
    exposure: config.exposure,
    envIntensity: config.envIntensity,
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
  uniform vec3 uCloudColor;
  uniform vec3 uCloudHighlight;
  uniform float uCloudCoverage;
  uniform float uTime;
  varying vec3 vDirection;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = rot * p * 2.02 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDirection);
    vec3 sunDir = normalize(uSunDirection);
    float up = clamp(dir.y, 0.0, 1.0);

    // Rayleigh-like zenith transition + subtle horizon atmospheric glow
    float skyCurve = pow(smoothstep(-0.08, 0.72, dir.y), 0.72);
    vec3 sky = mix(uHorizon, uZenith, skyCurve);

    float sunDot = max(dot(dir, sunDir), 0.0);
    float mieHalo = pow(sunDot, 7.0) * 0.32 * uSunIntensity;
    float sunCorona = pow(sunDot, 48.0) * 0.45 * uSunIntensity;
    float sunDisc = smoothstep(0.9975, 0.9994, sunDot) * 1.45 * uSunIntensity;
    sky += uSunColor * (mieHalo + sunCorona + sunDisc);

    // Soft high-altitude procedural clouds (zero blocky geometry)
    if (uCloudCoverage > 0.01 && dir.y > 0.015) {
      vec2 cloudUv = dir.xz / (dir.y + 0.22);
      vec2 drift = vec2(uTime * 0.014, uTime * 0.006);
      float base = fbm(cloudUv * 1.35 + drift);
      float detail = fbm(cloudUv * 2.9 - drift * 1.4);
      float density = base * 0.72 + detail * 0.28;
      float threshold = mix(0.78, 0.42, clamp(uCloudCoverage, 0.0, 1.0));
      float cloudAlpha = smoothstep(threshold, threshold + 0.24, density);
      float horizonFade = smoothstep(0.015, 0.22, dir.y);
      float silverLining = pow(sunDot, 4.0) * 0.65 + smoothstep(0.4, 0.9, detail) * 0.35;
      vec3 cloudRgb = mix(uCloudColor, uCloudHighlight, clamp(silverLining, 0.0, 1.0));
      sky = mix(sky, cloudRgb, cloudAlpha * horizonFade * 0.78);
    }

    // Smooth nadir blend below horizon
    float below = smoothstep(0.0, -0.25, dir.y);
    sky = mix(sky, uHorizon * 0.68, below);

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const ActiveEnvironmentScene = memo(function ActiveEnvironmentScene({
  quality,
  playerPositionRef,
}: {
  quality: QualityTier;
  playerPositionRef?: RefObject<THREE.Vector3>;
}) {
  const level = useGameSelector(
    (s) => s?.level ?? null,
    areEnvironmentLevelsEqual,
  );
  const visualDef = getLevelVisualDef(level?.levelId);
  const worldId = getSafeWorldId(level?.worldId, visualDef.worldId);
  const activeEra = getSafeTimelineEra(
    useGameSelector((s) => s?.timeline?.activeEra),
  );
  const qualitySettings = getQualitySettings(quality);

  const targetConfig = useMemo(
    () => getEraVisualConfig(worldId, activeEra),
    [worldId, activeEra],
  );

  const bgColorRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const dirRef = useRef<THREE.DirectionalLight>(null);
  const { gl, scene } = useThree();
  const shadowFocusVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    setActivePbrQualityTier(quality, gl.capabilities.getMaxAnisotropy());
  }, [gl, quality]);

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
          uCloudColor: { value: new THREE.Color(targetConfig.cloudColor) },
          uCloudHighlight: { value: new THREE.Color(targetConfig.cloudHighlightColor) },
          uCloudCoverage: {
            value: qualitySettings.enableClouds ? targetConfig.cloudCoverage : 0,
          },
          uTime: { value: 0 },
        },
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: true,
      }),
    // Initial uniforms seed the sky; transitions & quality updates mutate uniforms directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const skyUniforms: SkyUniforms = {
    uZenith: skyMaterial.uniforms.uZenith! as { value: THREE.Color },
    uHorizon: skyMaterial.uniforms.uHorizon! as { value: THREE.Color },
    uSunColor: skyMaterial.uniforms.uSunColor! as { value: THREE.Color },
    uSunDirection: skyMaterial.uniforms.uSunDirection! as { value: THREE.Vector3 },
    uSunIntensity: skyMaterial.uniforms.uSunIntensity! as { value: number },
    uCloudColor: skyMaterial.uniforms.uCloudColor! as { value: THREE.Color },
    uCloudHighlight: skyMaterial.uniforms.uCloudHighlight! as { value: THREE.Color },
    uCloudCoverage: skyMaterial.uniforms.uCloudCoverage! as { value: number },
    uTime: skyMaterial.uniforms.uTime! as { value: number },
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
    scene.environmentIntensity = targetConfig.envIntensity;
    gl.toneMappingExposure = targetConfig.exposure;
    // Only initialize on mount; transitions handle subsequent changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene]);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
    };
  }, [skyMaterial]);

  useEffect(() => {
    const targetSnap = configToSnapshot(targetConfig);
    if (!qualitySettings.enableClouds) {
      targetSnap.cloudCoverage = 0;
    }

    const currentFrom: TransitionSnapshot = {
      background: bgColorRef.current?.clone() ?? transitionRef.current.to.background.clone(),
      fogColor: fogRef.current?.color.clone() ?? transitionRef.current.to.fogColor.clone(),
      fogNear: fogRef.current?.near ?? transitionRef.current.to.fogNear,
      fogFar: fogRef.current?.far ?? transitionRef.current.to.fogFar,
      skyZenithColor: skyUniforms.uZenith.value.clone(),
      skyHorizonColor: skyUniforms.uHorizon.value.clone(),
      sunColor: skyUniforms.uSunColor.value.clone(),
      accentColor: transitionRef.current.to.accentColor.clone(),
      cloudColor: skyUniforms.uCloudColor.value.clone(),
      cloudHighlightColor: skyUniforms.uCloudHighlight.value.clone(),
      cloudCoverage: skyUniforms.uCloudCoverage.value,
      sunIntensity: skyUniforms.uSunIntensity.value,
      exposure: gl.toneMappingExposure,
      envIntensity: scene.environmentIntensity,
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
        dirRef.current?.position.clone().sub(shadowFocusVec) ??
        transitionRef.current.to.dirPosition.clone(),
    };

    transitionRef.current = {
      from: currentFrom,
      to: targetSnap,
      elapsed: 0,
      active: true,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, qualitySettings.enableClouds, scene, skyMaterial, targetConfig]);

  useFrame(({ camera, clock }, delta) => {
    skyUniforms.uTime.value = clock.elapsedTime;
    const tr = transitionRef.current;

    if (dirRef.current) {
      if (playerPositionRef?.current) {
        shadowFocusVec.copy(playerPositionRef.current);
      } else {
        camera.getWorldPosition(shadowFocusVec);
      }

      // Snap shadow target to the shadow-map texel grid to prevent edge shimmer
      const texelSize = (SHADOW_FRUSTUM_HALF_EXTENT * 2) / qualitySettings.shadowMapSize;
      const snappedX = Math.round(shadowFocusVec.x / texelSize) * texelSize;
      const snappedZ = Math.round(shadowFocusVec.z / texelSize) * texelSize;
      shadowFocusVec.set(snappedX, 0, snappedZ);

      const positionT = tr.active
        ? THREE.MathUtils.smoothstep(tr.elapsed, 0, ERA_TRANSITION_DURATION_SEC)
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
      fogRef.current.near = THREE.MathUtils.lerp(tr.from.fogNear, tr.to.fogNear, t);
      fogRef.current.far = THREE.MathUtils.lerp(tr.from.fogFar, tr.to.fogFar, t);
    }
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
    skyUniforms.uCloudColor.value
      .copy(tr.from.cloudColor)
      .lerp(tr.to.cloudColor, t);
    skyUniforms.uCloudHighlight.value
      .copy(tr.from.cloudHighlightColor)
      .lerp(tr.to.cloudHighlightColor, t);
    skyUniforms.uCloudCoverage.value = THREE.MathUtils.lerp(
      tr.from.cloudCoverage,
      tr.to.cloudCoverage,
      t,
    );

    gl.toneMappingExposure = THREE.MathUtils.lerp(tr.from.exposure, tr.to.exposure, t);
    scene.environmentIntensity = THREE.MathUtils.lerp(
      tr.from.envIntensity,
      tr.to.envIntensity,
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
        <sphereGeometry args={[110, 32, 16]} />
      </mesh>
      <Environment
        key={`${worldId}-${qualitySettings.envResolution}`}
        resolution={qualitySettings.envResolution}
        frames={1}
        background={false}
        environmentIntensity={targetConfig.envIntensity}
      >
        <Lightformer
          form="circle"
          color={targetConfig.skyZenithColor}
          intensity={1.6}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[24, 24, 1]}
        />
        <Lightformer
          form="circle"
          color={targetConfig.sunColor}
          intensity={3.6}
          position={[
            targetConfig.directionalPosition[0],
            targetConfig.directionalPosition[1],
            targetConfig.directionalPosition[2],
          ]}
          scale={[6, 6, 1]}
        />
        <Lightformer
          form="ring"
          color={targetConfig.skyHorizonColor}
          intensity={1.25}
          position={[0, 2, -12]}
          scale={[18, 8, 1]}
        />
        <Lightformer
          form="rect"
          color={targetConfig.accentGlowColor}
          intensity={1.35}
          position={[-10, 3, 4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[10, 4, 1]}
        />
        <Lightformer
          form="rect"
          color={targetConfig.hemisphereGroundColor}
          intensity={0.95}
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[28, 28, 1]}
        />
      </Environment>

      {targetConfig.starOpacity > 0.1 && qualitySettings.enableExtras && (
        <Stars
          radius={78}
          depth={35}
          count={quality === 'high' ? 180 : 96}
          factor={1.6}
          saturation={0.25}
          fade
          speed={0.08}
        />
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
        shadow-mapSize-height={qualitySettings.shadowMapSize}
        shadow-mapSize-width={qualitySettings.shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={64}
        shadow-camera-left={-SHADOW_FRUSTUM_HALF_EXTENT}
        shadow-camera-right={SHADOW_FRUSTUM_HALF_EXTENT}
        shadow-camera-top={SHADOW_FRUSTUM_HALF_EXTENT}
        shadow-camera-bottom={-SHADOW_FRUSTUM_HALF_EXTENT}
        shadow-bias={-0.00025}
        shadow-normalBias={0.03}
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
 * Manages active world kit selection, physically calibrated lighting,
 * atmospheric sky/IBL, and smooth ~0.6s era visual transitions.
 * Falls back to LowPolyEnvironment when no GameSessionState is available.
 */
export function EnvironmentManager({
  quality,
  playerPositionRef,
}: {
  quality: QualityTier;
  playerPositionRef?: RefObject<THREE.Vector3>;
}) {
  const hasState = useGameSelector((s) => s !== null);
  if (!hasState) {
    return <LowPolyEnvironment />;
  }
  return (
    <ActiveEnvironmentScene
      quality={quality}
      playerPositionRef={playerPositionRef}
    />
  );
}
