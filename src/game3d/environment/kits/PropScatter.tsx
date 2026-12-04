import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LevelState, TimelineEra } from '../../../shared';
import { getQualitySettings, type QualityTier } from '../../config/quality';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { LevelVisualBounds } from '../../levels';
import { usePbrMaterial } from '../../materials/pbrMaterialLibrary';
import { createCrystalClusterGeometry, createOrganicRockGeometry, mergeNonIndexedGeometries } from '../../objects/organicGeometry';
import { VoxelTreeScatter } from '../../objects/VoxelTrees';
import { sampleContinuousTerrainHeight, type TerrainSamplingContext } from './terrainHeight';

export type PropScatterStyle = 'forest' | 'city' | 'coral' | 'future' | 'void';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;

function createGrassTuftGeometry(): THREE.BufferGeometry {
  const blades: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 3; b += 1) {
    const angle = (b / 3) * Math.PI * 2 + 0.3;
    const tilt = 0.18 + (b % 2) * 0.08;
    const blade = new THREE.ConeGeometry(0.045, 0.46, 3, 2);
    blade.scale(1.2, 1, 0.35);
    blade.translate(0, 0.23, 0);
    blade.rotateZ(tilt);
    blade.rotateY(angle);
    blade.translate(Math.cos(angle) * 0.04, 0, Math.sin(angle) * 0.04);
    blades.push(blade);
  }
  return mergeNonIndexedGeometries(blades);
}

function createFloraGeometry(style: PropScatterStyle): THREE.BufferGeometry {
  if (style === 'future' || style === 'void') {
    return createCrystalClusterGeometry();
  }
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.018, 0.025, 0.24, 5);
  stem.translate(0, 0.12, 0);
  parts.push(stem);
  for (let p = 0; p < 5; p += 1) {
    const ang = (p / 5) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(0.065, 6, 5);
    petal.scale(1.2, 0.4, 0.8);
    petal.translate(Math.cos(ang) * 0.07, 0.24, Math.sin(ang) * 0.07);
    parts.push(petal);
  }
  const center = new THREE.SphereGeometry(0.04, 6, 5);
  center.translate(0, 0.25, 0);
  parts.push(center);
  return mergeNonIndexedGeometries(parts);
}

function createWorldPropGeometry(style: PropScatterStyle, era: TimelineEra): THREE.BufferGeometry {
  if (style === 'forest') {
    return createOrganicRockGeometry(41, 2);
  }
  if (style === 'coral') {
    return createCrystalClusterGeometry();
  }
  if (style === 'city') {
    const height = era === 'FUTURE' ? 3.2 : era === 'PRESENT' ? 2.5 : 1.9;
    const tower = new THREE.CylinderGeometry(0.68, 0.78, height, 8);
    tower.rotateY(Math.PI / 8);
    tower.translate(0, height * 0.5, 0);
    const cornice = new THREE.CylinderGeometry(0.76, 0.72, 0.18, 8);
    cornice.rotateY(Math.PI / 8);
    cornice.translate(0, height + 0.09, 0);
    return mergeNonIndexedGeometries([tower, cornice]);
  }
  if (style === 'future') {
    const height = era === 'FUTURE' ? 3.4 : 2.3;
    const spire = new THREE.CylinderGeometry(0.28, 0.65, height, 6);
    spire.translate(0, height * 0.5, 0);
    const collar = new THREE.TorusGeometry(0.46, 0.07, 6, 12);
    collar.rotateX(Math.PI / 2);
    collar.translate(0, height * 0.68, 0);
    return mergeNonIndexedGeometries([spire, collar]);
  }
  // void
  const obelisk = new THREE.CylinderGeometry(0.22, 0.58, 2.6, 5);
  obelisk.translate(0, 1.3, 0);
  const cap = new THREE.ConeGeometry(0.25, 0.55, 5);
  cap.translate(0, 2.88, 0);
  return mergeNonIndexedGeometries([obelisk, cap]);
}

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
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const windowRef = useRef<THREE.InstancedMesh>(null);
  const windTimeUniform = useMemo(() => ({ value: 0 }), []);

  const scatterObjects = useMemo(
    () => Object.values(level.objects).map((object) => object.position),
    [level.objects],
  );
  const settings = getQualitySettings(quality);

  const surfaceKind =
    style === 'forest'
      ? 'stone'
      : style === 'coral'
        ? 'sand'
        : style === 'future'
          ? 'metal'
          : style === 'city'
            ? 'brick'
            : 'quartz';

  const propMaterial = usePbrMaterial({
    kind: surfaceKind,
    color: '#FFFFFF',
    resolution: settings.textureSize,
    roughness: style === 'future' || style === 'void' ? 0.42 : 0.82,
    metalness: style === 'city' || style === 'future' ? 0.25 : 0.05,
  });

  const resources = useMemo(() => {
    const geometry = createWorldPropGeometry(style, era);
    const grassGeometry = createGrassTuftGeometry();
    const grassMaterial = new THREE.MeshStandardMaterial({
      color:
        era === 'FUTURE'
          ? '#42BFC2'
          : era === 'PRESENT'
            ? '#658450'
            : style === 'coral'
              ? '#3BA696'
              : '#5C8F4B',
      roughness: 0.8,
      vertexColors: false,
      side: THREE.DoubleSide,
    });
    if (quality !== 'low') {
      grassMaterial.onBeforeCompile = (shader) => {
        shader.uniforms.uWindTime = windTimeUniform;
        shader.vertexShader = `
          uniform float uWindTime;
          ${shader.vertexShader}
        `.replace(
          '#include <begin_vertex>',
          `
            #include <begin_vertex>
            float tipMask = smoothstep(0.05, 0.45, transformed.y);
            transformed.x += sin(uWindTime * 2.2 + position.x * 1.5) * 0.06 * tipMask;
          `,
        );
      };
      grassMaterial.customProgramCacheKey = () => 'grass-wind-shader';
    }

    const flowerGeometry = createFloraGeometry(style);
    const flowerMaterial = new THREE.MeshStandardMaterial({
      roughness: 0.6,
      metalness: style === 'future' ? 0.2 : 0.0,
    });
    const windowGeometry = new THREE.CylinderGeometry(0.18, 0.18, 0.36, 8);
    const windowMaterial = new THREE.MeshStandardMaterial({
      color: visualConfig.propSecondaryColor,
      emissive: visualConfig.propSecondaryColor,
      emissiveIntensity: 0.4,
      roughness: 0.25,
      metalness: 0.15,
    });
    const primaryColor = new THREE.Color(visualConfig.propPrimaryColor);
    const accentColor = new THREE.Color(visualConfig.propSecondaryColor);
    return {
      geometry,
      grassGeometry,
      grassMaterial,
      flowerGeometry,
      flowerMaterial,
      windowGeometry,
      windowMaterial,
      primaryColor,
      accentColor,
    };
  }, [era, quality, style, visualConfig.propPrimaryColor, visualConfig.propSecondaryColor, windTimeUniform]);

  const flowerCount = Math.min(120, Math.floor(settings.grassCount / 8));

  const samplingCtx = useMemo<TerrainSamplingContext>(
    () => ({
      worldId: level.worldId,
      bounds,
      objectPositions: scatterObjects,
      spawn: level.layout.playerSpawn,
      anchors: [level.layout.safeWestBankAnchor, level.layout.safeEastBankAnchor],
    }),
    [bounds, level.layout.playerSpawn, level.layout.safeEastBankAnchor, level.layout.safeWestBankAnchor, level.worldId, scatterObjects],
  );

  useEffect(() => {
    propMaterial.emissive.set(visualConfig.accentGlowColor);
    propMaterial.emissiveIntensity = style === 'future' && era === 'FUTURE' ? 0.22 : 0;
    resources.windowMaterial.color.set(visualConfig.propSecondaryColor);
    resources.windowMaterial.emissive.set(visualConfig.propSecondaryColor);
    resources.windowMaterial.emissiveIntensity =
      style === 'city' ? (era === 'PRESENT' ? 0.72 : era === 'FUTURE' ? 0.42 : 0.18) : 0;
  }, [era, propMaterial, resources, style, visualConfig]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const transform = new THREE.Object3D();
    const width = bounds.maxX - bounds.minX;
    for (let index = 0; index < 16; index += 1) {
      const along = ((index * 7) % 16) / 15;
      const onNorthEdge = index % 2 === 0;
      const px = bounds.minX + 1.5 + along * Math.max(0, width - 3);
      const pz = onNorthEdge ? bounds.minZ + 1.5 : bounds.maxZ - 1.5;
      const groundY = sampleContinuousTerrainHeight(px, pz, samplingCtx);

      transform.position.set(
        px,
        groundY + (style === 'void' ? 0.55 + (index % 3) * 0.35 : 0),
        pz,
      );
      transform.rotation.set(0, (index % 4) * 0.45, 0);
      const size = 0.78 + (index % 3) * 0.22;
      transform.scale.set(size, size, size);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, index % 3 === 0 ? resources.accentColor : resources.primaryColor);
    }
    mesh.count = style === 'forest' ? 0 : 16;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();

    const windows = windowRef.current;
    if (style === 'city' && windows) {
      let windowIndex = 0;
      for (let index = 0; index < 16; index += 1) {
        const along = ((index * 7) % 16) / 15;
        const onNorthEdge = index % 2 === 0;
        const px = bounds.minX + 1.5 + along * Math.max(0, width - 3);
        const pz = onNorthEdge ? bounds.minZ + 1.5 : bounds.maxZ - 1.5;
        const groundY = sampleContinuousTerrainHeight(px, pz, samplingCtx);
        const size = 0.78 + (index % 3) * 0.22;
        for (let row = 0; row < 2; row += 1) {
          transform.position.set(
            px + (row === 0 ? -0.22 : 0.22),
            groundY + 0.76 + row * 0.56,
            onNorthEdge ? pz - size * 0.58 : pz + size * 0.58,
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
      windows.computeBoundingSphere();
    }
  }, [bounds, resources, samplingCtx, style]);

  useEffect(() => {
    const mesh = grassRef.current;
    const flowers = flowerRef.current;
    if (!mesh || !flowers) return;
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
      if (Math.abs(z) <= 2.4) continue;
      if (objects.some((object) => Math.hypot(object.position.x - x, object.position.z - z) < 1.6)) {
        continue;
      }

      const groundY = sampleContinuousTerrainHeight(x, z, samplingCtx);
      if (groundY < -0.1) continue;

      transform.position.set(x, groundY, z);
      transform.rotation.set(0, ((index * 37) % 628) / 100, 0);
      transform.scale.set(0.85 + (index % 5) * 0.1, 0.8 + (index % 7) * 0.08, 0.85 + (index % 4) * 0.1);
      transform.updateMatrix();
      mesh.setMatrixAt(placed, transform.matrix);
      const hue = era === 'FUTURE' ? 0.49 : era === 'PRESENT' ? 0.22 : 0.27;
      color.setHSL(hue + (index % 5) * 0.009, 0.36, 0.34 + (index % 4) * 0.03);
      mesh.setColorAt(placed, color);
      placed += 1;
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();

    let flowersPlaced = 0;
    for (let index = 0; index < settings.grassCount * 8 && flowersPlaced < flowerCount; index += 1) {
      const seedA = Math.sin((index + 701) * 127.1) * 43758.5453;
      const seedB = Math.sin((index + 211) * 269.5) * 24634.6345;
      const x = bounds.minX + (seedA - Math.floor(seedA)) * width;
      const z = bounds.minZ + (seedB - Math.floor(seedB)) * depth;
      if (Math.abs(z) <= 2.4 || objects.some((object) => Math.hypot(object.position.x - x, object.position.z - z) < 1.9)) {
        continue;
      }
      const groundY = sampleContinuousTerrainHeight(x, z, samplingCtx);
      if (groundY < -0.05) continue;

      transform.position.set(x, groundY, z);
      transform.rotation.set(0, (index * 1.1) % (Math.PI * 2), 0);
      transform.scale.setScalar(0.8 + (index % 4) * 0.12);
      transform.updateMatrix();
      flowers.setMatrixAt(flowersPlaced, transform.matrix);
      color.set(era === 'FUTURE' ? '#C28EFF' : era === 'PRESENT' ? '#F0CE65' : '#E89B54');
      flowers.setColorAt(flowersPlaced, color);
      flowersPlaced += 1;
    }
    flowers.count = flowersPlaced;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    flowers.computeBoundingSphere();
  }, [bounds, era, flowerCount, level.objects, samplingCtx, settings.grassCount]);

  useEffect(() => {
    return () => {
      resources.geometry.dispose();
      resources.grassGeometry.dispose();
      resources.grassMaterial.dispose();
      resources.flowerGeometry.dispose();
      resources.flowerMaterial.dispose();
      resources.windowGeometry.dispose();
      resources.windowMaterial.dispose();
    };
  }, [resources]);

  useFrame(({ clock }) => {
    windTimeUniform.value = clock.elapsedTime;
  });

  const treeSites = useMemo(() => {
    const candidates = [
      { x: bounds.minX + 3.5, z: bounds.minZ + 3.5 },
      { x: bounds.maxX - 3.5, z: bounds.minZ + 3.5 },
      { x: bounds.minX + 3.5, z: bounds.maxZ - 3.5 },
      { x: bounds.maxX - 3.5, z: bounds.maxZ - 3.5 },
      { x: bounds.minX + 6, z: bounds.minZ + 5.5 },
      { x: bounds.maxX - 6, z: bounds.maxZ - 5.5 },
      { x: bounds.minX + 6, z: bounds.maxZ - 5.5 },
      { x: bounds.maxX - 6, z: bounds.minZ + 5.5 },
    ];
    return candidates
      .filter(
        (site) =>
          Math.abs(site.z) > 3 &&
          scatterObjects.every((obj) => Math.hypot(obj.x - site.x, obj.z - site.z) > 3),
      )
      .slice(0, settings.treeCount)
      .map((site, idx) => ({
        position: {
          x: site.x,
          y: sampleContinuousTerrainHeight(site.x, site.z, samplingCtx),
          z: site.z,
        },
        scale: 0.78 + (idx % 3) * 0.14,
        rotationY: idx * 0.85,
      }));
  }, [bounds, samplingCtx, scatterObjects, settings.treeCount]);

  return (
    <>
      <instancedMesh
        ref={meshRef}
        args={[resources.geometry, propMaterial, 16]}
        castShadow
        receiveShadow
        frustumCulled={true}
        raycast={NO_RAYCAST}
        name={`scattered-${style}-props`}
      />
      <VoxelTreeScatter
        bounds={bounds}
        objects={scatterObjects}
        era={era}
        quality={quality}
        fixedSites={treeSites}
      />
      {style === 'city' && (
        <instancedMesh
          ref={windowRef}
          args={[resources.windowGeometry, resources.windowMaterial, 32]}
          frustumCulled={true}
          raycast={NO_RAYCAST}
          name="city-emissive-windows"
        />
      )}
      <instancedMesh
        ref={grassRef}
        args={[resources.grassGeometry, resources.grassMaterial, settings.grassCount]}
        castShadow={false}
        receiveShadow
        frustumCulled={true}
        raycast={NO_RAYCAST}
        name="scattered-wind-grass"
      />
      <instancedMesh
        ref={flowerRef}
        args={[resources.flowerGeometry, resources.flowerMaterial, flowerCount]}
        castShadow={false}
        frustumCulled={true}
        raycast={NO_RAYCAST}
        name="realistic-flora"
      />
    </>
  );
}
