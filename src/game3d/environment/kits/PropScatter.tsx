import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { TimelineEra } from '../../../shared';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { LevelVisualBounds } from '../../levels';

export type PropScatterStyle = 'forest' | 'city' | 'coral' | 'future' | 'void';

export function PropScatter({
  bounds,
  era,
  style,
  visualConfig,
}: {
  bounds: LevelVisualBounds;
  era: TimelineEra;
  style: PropScatterStyle;
  visualConfig: EraVisualConfig;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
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
    const material = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness:
        style === 'future' || style === 'void'
          ? 0.48
          : style === 'forest'
            ? 0.9
            : 0.82,
      metalness: style === 'city' || style === 'future' ? 0.25 : 0.05,
      flatShading: true,
    });
    const primaryColor = new THREE.Color(visualConfig.propPrimaryColor);
    const accentColor = new THREE.Color(visualConfig.propSecondaryColor);
    return { geometry, material, primaryColor, accentColor };
  }, [era, style, visualConfig.propPrimaryColor, visualConfig.propSecondaryColor]);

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
  }, [bounds, style, resources, visualConfig.propPrimaryColor]);

  useEffect(() => {
    return () => {
      resources.geometry.dispose();
      resources.material.dispose();
    };
  }, [resources]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[resources.geometry, resources.material, 16]}
      castShadow
      receiveShadow
      name={`scattered-${style}-props`}
    />
  );
}
