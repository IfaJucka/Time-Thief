import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimelineEra } from '../../../shared';
import type { EraVisualConfig } from '../../config/worldConfigs';
import { getQualitySettings, type QualityTier } from '../../config/quality';
import type { LevelState } from '../../../shared';
import { useProceduralMaterial } from '../../materials/proceduralTextures';
import type { LevelVisualBounds } from '../../levels';

export type PropScatterStyle = 'forest' | 'city' | 'coral' | 'future' | 'void';

export function PropScatter({
  bounds,
  era,
  style,
  visualConfig,
  level,
  quality,
}: {
  bounds: LevelVisualBounds;
  era: TimelineEra;
  style: PropScatterStyle;
  visualConfig: EraVisualConfig;
  level: LevelState;
  quality: QualityTier;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const windowRef = useRef<THREE.InstancedMesh>(null);
  const settings = getQualitySettings(quality);
  const surfaceKind =
    style === 'forest'
      ? 'bark'
      : style === 'coral'
        ? 'sand'
        : style === 'future'
          ? 'metal'
          : 'stone';
  const propMaterial = useProceduralMaterial(
    surfaceKind,
    '#FFFFFF',
    settings.textureSize,
    style === 'future' || style === 'void' ? 0.48 : 0.84,
    style === 'city' || style === 'future' ? 0.25 : 0.05,
  );
  const resources = useMemo(() => {
    const height = era === 'FUTURE' ? 3.2 : era === 'PRESENT' ? 2.4 : 1.8;
    const geometry =
      style === 'coral' || style === 'forest'
        ? new THREE.ConeGeometry(style === 'forest' ? 0.7 : 0.65, height, 6)
        : style === 'void'
          ? new THREE.DodecahedronGeometry(0.85, 0)
          : style === 'future'
            ? new THREE.OctahedronGeometry(0.9, 0)
            : new THREE.BoxGeometry(1.2, height, 1.2);
    const grassGeometry = new THREE.BoxGeometry(0.055, 0.42, 0.045);
    const grassMaterial = new THREE.MeshStandardMaterial({
      color:
        era === 'FUTURE'
          ? '#42BFC2'
          : era === 'PRESENT'
            ? '#7C806E'
            : style === 'coral'
              ? '#4BB5A2'
              : '#6A9E59',
      roughness: 0.94,
      vertexColors: true,
    });
    grassMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float wind = sin(uTime + instanceMatrix[3][0] * 0.17 + instanceMatrix[3][2] * 0.11) * 0.055;
         transformed.x += wind * max(position.y + 0.21, 0.0);`,
      );
      grassMaterial.userData.shader = shader;
    };
    grassMaterial.customProgramCacheKey = () => 'time-thief-grass-wind-v1';
    const windowGeometry = new THREE.BoxGeometry(0.3, 0.34, 0.035);
    const windowMaterial = new THREE.MeshStandardMaterial({
      color: visualConfig.propSecondaryColor,
      emissive: visualConfig.propSecondaryColor,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.12,
    });
    const primaryColor = new THREE.Color(visualConfig.propPrimaryColor);
    const accentColor = new THREE.Color(visualConfig.propSecondaryColor);
    return {
      geometry,
      grassGeometry,
      grassMaterial,
      windowGeometry,
      windowMaterial,
      primaryColor,
      accentColor,
    };
  }, [era, style, visualConfig.propPrimaryColor, visualConfig.propSecondaryColor]);

  useEffect(() => {
    propMaterial.emissive.set(visualConfig.accentGlowColor);
    propMaterial.emissiveIntensity =
      style === 'future' && era === 'FUTURE' ? 0.22 : 0;
    resources.windowMaterial.color.set(visualConfig.propSecondaryColor);
    resources.windowMaterial.emissive.set(visualConfig.propSecondaryColor);
    resources.windowMaterial.emissiveIntensity =
      style === 'city' ? (era === 'PRESENT' ? 0.72 : era === 'FUTURE' ? 0.42 : 0.12) : 0;
  }, [era, propMaterial, resources, style, visualConfig]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }

    const transform = new THREE.Object3D();
    const width = bounds.maxX - bounds.minX;
    for (let index = 0; index < 16; index += 1) {
      const along = ((index * 7) % 16) / 15;
      const onNorthEdge = index % 2 === 0;
      transform.position.set(
        bounds.minX + 1.5 + along * Math.max(0, width - 3),
        style === 'void' ? 0.8 + (index % 3) * 0.35 : 0.9,
        onNorthEdge ? bounds.minZ + 1.5 : bounds.maxZ - 1.5,
      );
      transform.rotation.set(0, (index % 4) * 0.35, 0);
      const size = 0.72 + (index % 3) * 0.2;
      transform.scale.set(size, size, size);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(
        index,
        index % 3 === 0
          ? resources.accentColor
          : resources.primaryColor,
      );
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    const windows = windowRef.current;
    if (style === 'city' && windows) {
      let windowIndex = 0;
      for (let index = 0; index < 16; index += 1) {
        const along = ((index * 7) % 16) / 15;
        const onNorthEdge = index % 2 === 0;
        const size = 0.72 + (index % 3) * 0.2;
        for (let row = 0; row < 2; row += 1) {
          transform.position.set(
            bounds.minX + 1.5 + along * Math.max(0, width - 3) + (row === 0 ? -0.22 : 0.22),
            0.86 + row * 0.48,
            onNorthEdge
              ? bounds.minZ + 1.5 - size * 0.61
              : bounds.maxZ - 1.5 + size * 0.61,
          );
          transform.rotation.set(0, onNorthEdge ? 0 : Math.PI, 0);
          transform.scale.setScalar(size);
          transform.updateMatrix();
          windows.setMatrixAt(windowIndex, transform.matrix);
          windowIndex += 1;
        }
      }
      windows.count = windowIndex;
      windows.instanceMatrix.needsUpdate = true;
    }
  }, [bounds, style, resources, visualConfig.propPrimaryColor]);

  useEffect(() => {
    const mesh = grassRef.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    const color = new THREE.Color();
    const objects = Object.values(level.objects);
    let placed = 0;
    const width = bounds.maxX - bounds.minX;
    const depth = bounds.maxZ - bounds.minZ;

    for (let index = 0; index < settings.grassCount * 4 && placed < settings.grassCount; index += 1) {
      const seedA = Math.sin((index + 1) * 127.1) * 43758.5453;
      const seedB = Math.sin((index + 1) * 269.5) * 24634.6345;
      const x = bounds.minX + (seedA - Math.floor(seedA)) * width;
      const z = bounds.minZ + (seedB - Math.floor(seedB)) * depth;
      if (Math.abs(z) < 1.8) continue;
      if (objects.some((object) => Math.hypot(object.position.x - x, object.position.z - z) < 1.5)) {
        continue;
      }

      transform.position.set(x, 0.22, z);
      transform.rotation.set(0, ((index * 37) % 628) / 100, 0);
      transform.scale.set(0.8 + (index % 5) * 0.08, 0.8 + (index % 7) * 0.06, 1);
      transform.updateMatrix();
      mesh.setMatrixAt(placed, transform.matrix);
      const hue = era === 'FUTURE' ? 0.49 : era === 'PRESENT' ? 0.16 : 0.25;
      color.setHSL(hue + (index % 5) * 0.008, 0.34, 0.38 + (index % 4) * 0.025);
      mesh.setColorAt(placed, color);
      placed += 1;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [bounds, era, level.objects, settings.grassCount]);

  useFrame(({ clock }) => {
    const shader = resources.grassMaterial.userData.shader as
      | { uniforms: { uTime: { value: number } } }
      | undefined;
    if (shader) shader.uniforms.uTime.value = clock.elapsedTime;
  });

  useEffect(() => {
    return () => {
      resources.geometry.dispose();
      resources.grassGeometry.dispose();
      resources.grassMaterial.dispose();
      resources.windowGeometry.dispose();
      resources.windowMaterial.dispose();
    };
  }, [resources]);

  return (
    <>
      <instancedMesh
        ref={meshRef}
        args={[resources.geometry, propMaterial, 16]}
        castShadow
        receiveShadow
        name={`scattered-${style}-props`}
      />
      {style === 'city' && (
        <instancedMesh
          ref={windowRef}
          args={[resources.windowGeometry, resources.windowMaterial, 32]}
          name="city-emissive-windows"
        />
      )}
      <instancedMesh
        ref={grassRef}
        args={[resources.grassGeometry, resources.grassMaterial, settings.grassCount]}
        castShadow
        receiveShadow
        name="scattered-wind-grass"
      />
    </>
  );
}
