import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimelineEra, WorldPosition } from '../../shared';
import { DARK_CHRONO_COLORS } from '../../shared';
import { useGameSelector, useWorld3DEvents } from '../bridge';
import { getQualitySettings, type QualityTier } from '../config/quality';
import { getLevelVisualDef } from '../levels';
import {
  getKnownLevelObjects,
  getSafeWorldPosition,
  getSafeTimelineEra,
  isFiniteWorldPosition,
} from '../systems/stateValidation';

const MAX_RINGS = 4;

interface PooledParticle {
  active: boolean;
  mode: 'stream' | 'burst';
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  tx: number;
  ty: number;
  tz: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  r: number;
  g: number;
  b: number;
}

interface PooledRing {
  active: boolean;
  x: number;
  y: number;
  z: number;
  age: number;
  maxAge: number;
  maxRadius: number;
  color: THREE.Color;
}

export interface EffectsManagerProps {
  playerPositionRef: RefObject<THREE.Vector3>;
  quality: QualityTier;
}

function getEraAmbientHex(era: TimelineEra): string {
  return DARK_CHRONO_COLORS.TIMELINE_ACCENTS[era];
}

const AMBIENT_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uSize;
  attribute float aPhase;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y = mod(pos.y + uTime * 0.16 + aPhase, 5.2) + 0.35;
    pos.x += sin(uTime * 0.45 + aPhase * 6.28) * 0.45;
    pos.z += cos(uTime * 0.38 + aPhase * 4.71) * 0.45;
    vAlpha = 0.35 + 0.35 * sin(uTime * 1.4 + aPhase * 6.28);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uSize * (240.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const AMBIENT_FRAGMENT_SHADER = `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;
    float soft = pow(1.0 - dist * 2.0, 1.8);
    gl_FragColor = vec4(uColor, soft * vAlpha * 0.72);
  }
`;

/**
 * Pooled, event-driven VFX system driven by World3DEventSink.
 * Uses GPU-animated ambient particle shaders and fixed pools for zero per-frame CPU allocations.
 */
export function EffectsManager({ playerPositionRef, quality }: EffectsManagerProps) {
  const qualitySettings = getQualitySettings(quality);
  const ambientParticleCount = qualitySettings.ambientParticleCount;
  const actionParticleCount = qualitySettings.actionParticleCount;
  const activeEra = getSafeTimelineEra(
    useGameSelector((s) => s?.timeline?.activeEra),
  );
  const levelId = useGameSelector((s) => s?.level?.levelId ?? null);

  const actionPointsRef = useRef<THREE.Points>(null);
  const ambientPointsRef = useRef<THREE.Points>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const beamRef = useRef<THREE.Mesh>(null);

  const actionPool = useMemo<PooledParticle[]>(
    () =>
      Array.from({ length: actionParticleCount }, () => ({
        active: false,
        mode: 'burst',
        x: 0,
        y: -100,
        z: 0,
        sx: 0,
        sy: 0,
        sz: 0,
        tx: 0,
        ty: 0,
        tz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 1,
        r: 0.26,
        g: 0.85,
        b: 0.82,
      })),
    [actionParticleCount],
  );

  const ringPool = useMemo<PooledRing[]>(
    () =>
      Array.from({ length: MAX_RINGS }, () => ({
        active: false,
        x: 0,
        y: 0.08,
        z: 0,
        age: 0,
        maxAge: 0.6,
        maxRadius: 6,
        color: new THREE.Color(DARK_CHRONO_COLORS.CHRONO_CYAN),
      })),
    [],
  );

  const beamStateRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    z: number;
    age: number;
    maxAge: number;
  }>({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    age: 0,
    maxAge: 2.4,
  });

  const resources = useMemo(() => {
    const actionPositions = new Float32Array(actionParticleCount * 3);
    const actionColors = new Float32Array(actionParticleCount * 3);
    for (let i = 0; i < actionParticleCount; i += 1) {
      actionPositions[i * 3 + 1] = -100;
    }

    const actionGeom = new THREE.BufferGeometry();
    const actionPosAttr = new THREE.BufferAttribute(actionPositions, 3);
    const actionColAttr = new THREE.BufferAttribute(actionColors, 3);
    actionPosAttr.setUsage(THREE.DynamicDrawUsage);
    actionColAttr.setUsage(THREE.DynamicDrawUsage);
    actionGeom.setAttribute('position', actionPosAttr);
    actionGeom.setAttribute('color', actionColAttr);

    const actionMat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ambientPositions = new Float32Array(ambientParticleCount * 3);
    const ambientPhases = new Float32Array(ambientParticleCount);
    for (let i = 0; i < ambientParticleCount; i += 1) {
      ambientPositions[i * 3] = (Math.random() - 0.5) * 34;
      ambientPositions[i * 3 + 1] = Math.random() * 5.0;
      ambientPositions[i * 3 + 2] = (Math.random() - 0.5) * 24;
      ambientPhases[i] = Math.random() * 5.0;
    }

    const ambientGeom = new THREE.BufferGeometry();
    ambientGeom.setAttribute('position', new THREE.BufferAttribute(ambientPositions, 3));
    ambientGeom.setAttribute('aPhase', new THREE.BufferAttribute(ambientPhases, 1));
    ambientGeom.computeBoundingSphere();

    const ambientMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 0.16 },
        uColor: { value: new THREE.Color(DARK_CHRONO_COLORS.TIMELINE_ACCENTS.PAST) },
      },
      vertexShader: AMBIENT_VERTEX_SHADER,
      fragmentShader: AMBIENT_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ringGeom = new THREE.RingGeometry(0.75, 1.0, 36);
    const ringMats = Array.from(
      { length: MAX_RINGS },
      () =>
        new THREE.MeshBasicMaterial({
          color: DARK_CHRONO_COLORS.CHRONO_CYAN,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
    );

    const beamGeom = new THREE.CylinderGeometry(0.45, 0.9, 12, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return {
      actionPositions,
      actionColors,
      actionPosAttr,
      actionColAttr,
      actionGeom,
      actionMat,
      ambientGeom,
      ambientMat,
      ringGeom,
      ringMats,
      beamGeom,
      beamMat,
    };
  }, [actionParticleCount, ambientParticleCount]);

  const tempColor = useMemo(() => new THREE.Color(), []);
  const ambientTargetColor = useMemo(() => new THREE.Color(), []);
  const actionCursorRef = useRef(0);
  const ringCursorRef = useRef(0);

  useEffect(() => {
    return () => {
      resources.actionGeom.dispose();
      resources.actionMat.dispose();
      resources.ambientGeom.dispose();
      resources.ambientMat.dispose();
      resources.ringGeom.dispose();
      for (const m of resources.ringMats) {
        m.dispose();
      }
      resources.beamGeom.dispose();
      resources.beamMat.dispose();
    };
  }, [resources]);

  const previousLevelIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (previousLevelIdRef.current === null) {
      previousLevelIdRef.current = levelId;
      return;
    }
    if (previousLevelIdRef.current === levelId) {
      return;
    }
    previousLevelIdRef.current = levelId;
    for (const particle of actionPool) {
      particle.active = false;
    }
    for (let index = 0; index < actionParticleCount; index += 1) {
      resources.actionPositions[index * 3 + 1] = -100;
    }
    resources.actionPosAttr.needsUpdate = true;
    for (const ring of ringPool) {
      ring.active = false;
    }
    for (const mesh of ringRefs.current) {
      if (mesh) mesh.visible = false;
    }
    beamStateRef.current.active = false;
    if (beamRef.current) beamRef.current.visible = false;
  }, [actionParticleCount, actionPool, levelId, resources, ringPool]);

  const spawnStream = (
    from: WorldPosition,
    to: WorldPosition,
    hexColor: string,
    count = 24,
  ) => {
    if (!isFiniteWorldPosition(from) || !isFiniteWorldPosition(to)) {
      return;
    }
    tempColor.set(hexColor);
    for (let i = 0; i < count; i += 1) {
      const idx = actionCursorRef.current;
      actionCursorRef.current = (idx + 1) % actionParticleCount;
      const p = actionPool[idx];
      if (!p) continue;
      p.active = true;
      p.mode = 'stream';
      p.sx = from.x + (Math.random() - 0.5) * 0.6;
      p.sy = from.y + 0.9 + Math.random() * 0.7;
      p.sz = from.z + (Math.random() - 0.5) * 0.6;
      p.x = p.sx;
      p.y = p.sy;
      p.z = p.sz;
      p.tx = to.x;
      p.ty = to.y + 1.0;
      p.tz = to.z;
      p.vx = (Math.random() - 0.5) * 1.4;
      p.vy = 0.6 + Math.random() * 1.2;
      p.vz = (Math.random() - 0.5) * 1.4;
      p.age = -i * 0.014;
      p.maxAge = 0.55 + Math.random() * 0.2;
      p.r = tempColor.r;
      p.g = tempColor.g;
      p.b = tempColor.b;
    }
  };

  const spawnBurst = (
    origin: WorldPosition,
    hexColor: string,
    count = 28,
    speed = 3.2,
  ) => {
    if (!isFiniteWorldPosition(origin)) {
      return;
    }
    tempColor.set(hexColor);
    for (let i = 0; i < count; i += 1) {
      const idx = actionCursorRef.current;
      actionCursorRef.current = (idx + 1) % actionParticleCount;
      const p = actionPool[idx];
      if (!p) continue;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const horiz = (0.35 + Math.random() * 0.65) * speed;
      p.active = true;
      p.mode = 'burst';
      p.x = origin.x + (Math.random() - 0.5) * 0.5;
      p.y = origin.y + 0.5 + Math.random() * 0.6;
      p.z = origin.z + (Math.random() - 0.5) * 0.5;
      p.vx = Math.cos(angle) * horiz;
      p.vy = 1.4 + Math.random() * speed;
      p.vz = Math.sin(angle) * horiz;
      p.age = 0;
      p.maxAge = 0.75 + Math.random() * 0.45;
      p.r = tempColor.r;
      p.g = tempColor.g;
      p.b = tempColor.b;
    }
  };

  const spawnRing = (origin: WorldPosition, hexColor: string, maxRadius = 6.5) => {
    if (!isFiniteWorldPosition(origin)) {
      return;
    }
    const idx = ringCursorRef.current;
    ringCursorRef.current = (idx + 1) % MAX_RINGS;
    const ring = ringPool[idx];
    if (!ring) return;
    ring.active = true;
    ring.x = origin.x;
    ring.y = origin.y + 0.08;
    ring.z = origin.z;
    ring.age = 0;
    ring.maxAge = 0.6;
    ring.maxRadius = maxRadius;
    ring.color.set(hexColor);
  };

  useWorld3DEvents({
    onChronoAction: (event, state) => {
      const visualDef = getLevelVisualDef(state?.level?.levelId);
      const targetPos = getKnownLevelObjects(
        state?.level?.objects,
        visualDef,
      )[event.targetObjectId]?.position;
      if (!isFiniteWorldPosition(targetPos)) return;
      const p = playerPositionRef.current;
      const playerPos: WorldPosition = { x: p.x, y: p.y, z: p.z };

      if (event.action === 'EXTRACT_TIME') {
        spawnStream(targetPos, playerPos, DARK_CHRONO_COLORS.CHRONO_CYAN, 26);
      } else {
        spawnStream(playerPos, targetPos, DARK_CHRONO_COLORS.ANTIQUE_GOLD, 26);
      }
    },
    onTimelineChanged: (event) => {
      const p = playerPositionRef.current;
      const accent =
        DARK_CHRONO_COLORS.TIMELINE_ACCENTS[
          getSafeTimelineEra(event.transition?.toEra)
        ];
      spawnRing({ x: p.x, y: p.y, z: p.z }, accent, 8.5);
      spawnBurst({ x: p.x, y: p.y, z: p.z }, accent, 20, 2.6);
    },
    onObjectStateChanged: (event, state) => {
      const visualDef = getLevelVisualDef(state?.level?.levelId);
      const obj = getKnownLevelObjects(
        state?.level?.objects,
        visualDef,
      )[event.objectId];
      if (!obj) return;
      const growth = event.nextState.treeGrowthState;
      if (
        growth === 'INFUSED_SPROUT' ||
        growth === 'YOUNG_TREE' ||
        growth === 'GIANT_TREE_ROOT_BRIDGE'
      ) {
        spawnBurst(obj.position, DARK_CHRONO_COLORS.CHRONO_CYAN, 22, 2.4);
      }
      if (event.nextState.bridgeState === 'TRAVERSABLE_ROOTS') {
        spawnRing(obj.position, DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE, 5.5);
        spawnBurst(obj.position, DARK_CHRONO_COLORS.CHRONO_CYAN, 30, 3.0);
      }
    },
    onEnergyWellCollected: (event, state) => {
      const wells = state?.level?.energyWells;
      const well = Array.isArray(wells)
        ? wells.find((w) => w.id === event.energyWellId)
        : undefined;
      if (!well || !isFiniteWorldPosition(well.position)) return;
      const pos = well.position;
      spawnBurst(pos, DARK_CHRONO_COLORS.CHRONO_CYAN, 28, 3.5);
      spawnRing(pos, DARK_CHRONO_COLORS.ANTIQUE_GOLD, 4.0);
    },
    onPuzzleCompleted: (_event, state) => {
      const visualDef = getLevelVisualDef(state?.level?.levelId);
      const anchor = getKnownLevelObjects(
        state?.level?.objects,
        visualDef,
      )['chrono-anchor'];
      const fallbackPos = {
        x: playerPositionRef.current.x,
        y: playerPositionRef.current.y,
        z: playerPositionRef.current.z,
      };
      const safeFallbackPos = getSafeWorldPosition(
        fallbackPos,
        visualDef.spawn,
        visualDef.bounds,
      );
      const pos = isFiniteWorldPosition(anchor?.position)
        ? anchor.position
        : safeFallbackPos;
      beamStateRef.current = {
        active: true,
        x: pos.x,
        y: pos.y + 6,
        z: pos.z,
        age: 0,
        maxAge: 2.5,
      };
      spawnRing(pos, DARK_CHRONO_COLORS.CHRONO_CYAN, 9.0);
      spawnBurst(pos, DARK_CHRONO_COLORS.ANTIQUE_GOLD, 42, 4.5);
      spawnBurst(pos, DARK_CHRONO_COLORS.CHRONO_CYAN, 42, 4.0);
    },
  });

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);

    // Update pooled action particles
    let anyParticleDirty = false;
    for (let i = 0; i < actionParticleCount; i += 1) {
      const p = actionPool[i];
      if (!p || !p.active) continue;
      anyParticleDirty = true;
      p.age += dt;
      if (p.age < 0) continue;

      if (p.age >= p.maxAge) {
        p.active = false;
        resources.actionPositions[i * 3 + 1] = -100;
        continue;
      }

      const lifeT = p.age / p.maxAge;
      if (p.mode === 'stream') {
        const smoothT = lifeT * lifeT * (3 - 2 * lifeT);
        const arc = Math.sin(lifeT * Math.PI) * 0.9;
        p.x = THREE.MathUtils.lerp(p.sx, p.tx, smoothT);
        p.y = THREE.MathUtils.lerp(p.sy, p.ty, smoothT) + arc;
        p.z = THREE.MathUtils.lerp(p.sz, p.tz, smoothT);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 2.2 * dt;
      }

      const fade = 1 - lifeT;
      resources.actionPositions[i * 3] = p.x;
      resources.actionPositions[i * 3 + 1] = p.y;
      resources.actionPositions[i * 3 + 2] = p.z;
      resources.actionColors[i * 3] = p.r * fade;
      resources.actionColors[i * 3 + 1] = p.g * fade;
      resources.actionColors[i * 3 + 2] = p.b * fade;
    }

    if (anyParticleDirty) {
      resources.actionPosAttr.needsUpdate = true;
      resources.actionColAttr.needsUpdate = true;
    }

    // GPU-driven ambient particle drift & era tint (zero CPU buffer uploads)
    ambientTargetColor.set(getEraAmbientHex(activeEra));
    (resources.ambientMat.uniforms.uColor!.value as THREE.Color).lerp(
      ambientTargetColor,
      1 - Math.exp(-4 * dt),
    );
    resources.ambientMat.uniforms.uTime!.value = clock.elapsedTime;

    // Update pooled rings
    for (let i = 0; i < MAX_RINGS; i += 1) {
      const ring = ringPool[i];
      const mesh = ringRefs.current[i];
      const mat = resources.ringMats[i];
      if (!ring || !mesh || !mat) continue;

      if (!ring.active) {
        mesh.visible = false;
        continue;
      }

      ring.age += dt;
      if (ring.age >= ring.maxAge) {
        ring.active = false;
        mesh.visible = false;
        continue;
      }

      const t = ring.age / ring.maxAge;
      const scale = 0.5 + t * ring.maxRadius;
      mesh.visible = true;
      mesh.position.set(ring.x, ring.y, ring.z);
      mesh.scale.set(scale, scale, 1);
      mat.color.copy(ring.color);
      mat.opacity = (1 - t) * 0.78;
    }

    // Update completion beam
    const beam = beamStateRef.current;
    if (beamRef.current) {
      if (!beam.active) {
        beamRef.current.visible = false;
      } else {
        beam.age += dt;
        if (beam.age >= beam.maxAge) {
          beam.active = false;
          beamRef.current.visible = false;
        } else {
          const t = beam.age / beam.maxAge;
          beamRef.current.visible = true;
          beamRef.current.position.set(beam.x, beam.y, beam.z);
          beamRef.current.scale.set(1 + t * 0.6, 1, 1 + t * 0.6);
          resources.beamMat.opacity = (1 - t) * 0.55;
        }
      }
    }
  });

  return (
    <group name="vfx-effects-manager">
      <points
        ref={actionPointsRef}
        geometry={resources.actionGeom}
        material={resources.actionMat}
        frustumCulled={false}
      />
      <points
        ref={ambientPointsRef}
        geometry={resources.ambientGeom}
        material={resources.ambientMat}
        frustumCulled={true}
      />
      {ringPool.map((_, i) => (
        <mesh
          key={`vfx-ring-${i}`}
          ref={(el) => {
            ringRefs.current[i] = el;
          }}
          geometry={resources.ringGeom}
          material={resources.ringMats[i]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        />
      ))}
      <mesh
        ref={beamRef}
        geometry={resources.beamGeom}
        material={resources.beamMat}
        visible={false}
      />
    </group>
  );
}
