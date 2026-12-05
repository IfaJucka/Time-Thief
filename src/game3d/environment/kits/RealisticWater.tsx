import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { QualityTier } from '../../config/quality';
import { acquirePbrTextureSet } from '../../materials/pbrMaterialLibrary';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;

const WATER_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uWaveStrength;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float waveA = sin(worldPos.x * 1.7 + worldPos.z * 0.9 + uTime * 1.8);
    float waveB = cos(worldPos.x * 0.8 - worldPos.z * 2.1 + uTime * 1.35);
    float disp = (waveA + waveB) * 0.018 * uWaveStrength;
    worldPos.y += disp;

    // Analytical wave normal perturbation
    float dx = (cos(worldPos.x * 1.7 + worldPos.z * 0.9 + uTime * 1.8) * 1.7 -
                sin(worldPos.x * 0.8 - worldPos.z * 2.1 + uTime * 1.35) * 0.8) * 0.018 * uWaveStrength;
    float dz = (cos(worldPos.x * 1.7 + worldPos.z * 0.9 + uTime * 1.8) * 0.9 +
                sin(worldPos.x * 0.8 - worldPos.z * 2.1 + uTime * 1.35) * 2.1) * 0.018 * uWaveStrength;
    vNormalDir = normalize(vec3(-dx, 1.0, -dz));

    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uDetailLevel;
  uniform sampler2D uNormalMap;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterDeep;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDirection;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;

  void main() {
    vec2 flowUvA = vWorldPos.xz * 0.16 + vec2(uTime * 0.03, uTime * 0.055);
    vec2 flowUvB = vWorldPos.xz * 0.24 + vec2(-uTime * 0.025, uTime * 0.04);

    vec3 nSampleA = texture2D(uNormalMap, flowUvA).xyz * 2.0 - 1.0;
    vec3 nSampleB = texture2D(uNormalMap, flowUvB).xyz * 2.0 - 1.0;
    vec3 rippleNormal = normalize(vec3(
      (nSampleA.x + nSampleB.x) * (0.28 + uDetailLevel * 0.12),
      1.0,
      (nSampleA.y + nSampleB.y) * (0.28 + uDetailLevel * 0.12)
    ));
    vec3 N = normalize(mix(vNormalDir, rippleNormal, 0.72));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDirection);

    // Depth factor across channel edges (0 = shallow shore, 1 = deep channel)
    float edgeDist = min(vUv.x, 1.0 - vUv.x);
    float depthFactor = smoothstep(0.02, 0.34, edgeDist);
    vec3 baseColor = mix(uWaterShallow, uWaterDeep, depthFactor);

    // Fresnel sky reflection
    float cosTheta = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - cosTheta, 4.0) * 0.78 + 0.06;
    vec3 R = reflect(-V, N);
    vec3 skyReflect = mix(uSkyHorizon, uSkyZenith, clamp(R.y * 0.8 + 0.2, 0.0, 1.0));
    vec3 color = mix(baseColor, skyReflect, fresnel);

    // Crisp sun specular highlight
    if (uDetailLevel > 0.25) {
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 96.0);
      color += uSunColor * spec * 1.15;
    }

    // Animated shoreline foam near bank edges
    float shoreMask = 1.0 - smoothstep(0.0, 0.16, edgeDist);
    float foamPattern = smoothstep(0.32, 0.72, nSampleA.x * 0.5 + nSampleB.y * 0.5 + 0.5);
    float foam = shoreMask * (0.35 + foamPattern * 0.65) * uDetailLevel;
    color = mix(color, vec3(0.9, 0.96, 0.98), clamp(foam * 0.75, 0.0, 0.85));

    // Distance atmospheric fog blend
    float camDist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, camDist);
    color = mix(color, uFogColor, fogFactor);

    float alpha = mix(uOpacity * 0.72, min(0.96, uOpacity + 0.1), depthFactor);
    alpha = max(alpha, clamp(foam * 0.85, 0.0, 0.92));

    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface RealisticWaterProps {
  position: readonly [number, number, number];
  width: number;
  depth: number;
  visualConfig: EraVisualConfig;
  quality: QualityTier;
  opacity?: number;
  name?: string;
}

/**
 * Animated normal-mapped PBR water surface with Fresnel sky reflections,
 * depth-based color absorption, sun specular glints, and shoreline foam.
 */
export const RealisticWater = memo(function RealisticWater({
  position,
  width,
  depth,
  visualConfig,
  quality,
  opacity = 0.86,
  name = 'realistic-water-surface',
}: RealisticWaterProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const acquiredNormal = useMemo(
    () => acquirePbrTextureSet('water', quality === 'high' ? 256 : 128, quality === 'low' ? 1 : 4, true, quality),
    [quality],
  );

  useEffect(() => {
    acquiredNormal.retain();
    return () => {
      acquiredNormal.release();
    };
  }, [acquiredNormal]);

  const geometry = useMemo(() => {
    const segX = quality === 'low' ? 8 : 18;
    const segZ = quality === 'low' ? 16 : 36;
    const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geom.rotateX(-Math.PI / 2);
    geom.computeBoundingSphere();
    return geom;
  }, [depth, quality, width]);

  const shaderMaterial = useMemo(() => {
    const shallow = new THREE.Color(visualConfig.waterColor).lerp(new THREE.Color('#8EE3DE'), 0.35);
    const deep = new THREE.Color(visualConfig.waterColor).multiplyScalar(0.45);
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWaveStrength: { value: quality === 'low' ? 0.35 : 1.0 },
        uDetailLevel: { value: quality === 'low' ? 0.0 : quality === 'medium' ? 0.75 : 1.0 },
        uNormalMap: { value: acquiredNormal.set.normalMap ?? acquiredNormal.set.albedoMap },
        uWaterShallow: { value: shallow },
        uWaterDeep: { value: deep },
        uSkyZenith: { value: new THREE.Color(visualConfig.skyZenithColor) },
        uSkyHorizon: { value: new THREE.Color(visualConfig.skyHorizonColor) },
        uSunColor: { value: new THREE.Color(visualConfig.sunColor) },
        uSunDirection: { value: new THREE.Vector3(...visualConfig.directionalPosition).normalize() },
        uFogColor: { value: new THREE.Color(visualConfig.fogColor) },
        uFogNear: { value: visualConfig.fogNear },
        uFogFar: { value: visualConfig.fogFar },
        uOpacity: { value: opacity },
      },
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: true,
    });
    // Uniforms are updated smoothly via effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acquiredNormal, opacity]);

  useEffect(() => {
    const mat = matRef.current ?? shaderMaterial;
    const shallow = new THREE.Color(visualConfig.waterColor).lerp(new THREE.Color('#8EE3DE'), 0.35);
    const deep = new THREE.Color(visualConfig.waterColor).multiplyScalar(0.45);
    mat.uniforms.uWaveStrength!.value = quality === 'low' ? 0.35 : 1.0;
    mat.uniforms.uDetailLevel!.value = quality === 'low' ? 0.0 : quality === 'medium' ? 0.75 : 1.0;
    mat.uniforms.uWaterShallow!.value.copy(shallow);
    mat.uniforms.uWaterDeep!.value.copy(deep);
    mat.uniforms.uSkyZenith!.value.set(visualConfig.skyZenithColor);
    mat.uniforms.uSkyHorizon!.value.set(visualConfig.skyHorizonColor);
    mat.uniforms.uSunColor!.value.set(visualConfig.sunColor);
    mat.uniforms.uSunDirection!.value.set(...visualConfig.directionalPosition).normalize();
    mat.uniforms.uFogColor!.value.set(visualConfig.fogColor);
    mat.uniforms.uFogNear!.value = visualConfig.fogNear;
    mat.uniforms.uFogFar!.value = visualConfig.fogFar;
    mat.uniforms.uOpacity!.value = opacity;
  }, [opacity, quality, shaderMaterial, visualConfig]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      shaderMaterial.dispose();
    };
  }, [geometry, shaderMaterial]);

  useFrame(({ clock }) => {
    shaderMaterial.uniforms.uTime!.value = clock.elapsedTime;
  });

  return (
    <mesh
      position={[position[0], position[1], position[2]]}
      geometry={geometry}
      raycast={NO_RAYCAST}
      frustumCulled={true}
      name={name}
    >
      <primitive ref={matRef} object={shaderMaterial} attach="material" />
    </mesh>
  );
});
