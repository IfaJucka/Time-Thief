import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { BridgeCommandResponse } from '../../bridge';
import { useGame3DBridge, useGameSelector } from '../bridge';
import { CONTROLS } from '../config/controls';
import type { QualityTier } from '../config/quality';
import { getLevelVisualDef } from '../levels';
import { ObjectRenderer } from '../objects';
import {
  getKnownLevelObjects,
  getSafeTimelineEra,
  isFiniteWorldPosition,
} from './stateValidation';
import {
  selectInteractionTarget,
  type InteractionTarget,
} from './interactionTarget';

export interface InteractionSystemProps {
  playerPositionRef: RefObject<THREE.Vector3>;
  isInputLockedRef?: RefObject<boolean>;
  quality: QualityTier;
}

function isEditableElementFocused(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const active = document.activeElement;
  if (!active) {
    return false;
  }
  const tag = active.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return active instanceof HTMLElement && active.isContentEditable;
}

/**
 * Coordinates 3D proximity targeting, deduped FOCUS_OBJECT updates,
 * keyboard E/F/Enter actions, pointer hover/inspect clicks, and rejection cues.
 */
export function InteractionSystem({
  playerPositionRef,
  isInputLockedRef,
  quality,
}: InteractionSystemProps) {
  const bridge = useGame3DBridge();
  const screen = useGameSelector((s) => s?.screen ?? 'MENU');

  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [rejectedTarget, setRejectedTarget] = useState<{
    id: string;
    untilMs: number;
  } | null>(null);

  const hoveredIdRef = useRef<string | null>(null);
  const currentTargetRef = useRef<InteractionTarget | null>(null);
  const lastFocusedKeyRef = useRef<string | null>(null);
  const lastDispatchedFocusObjectIdRef = useRef<string | null>(null);

  const triggerRejectionCue = useCallback((id: string) => {
    const untilMs = performance.now() + 350;
    setRejectedTarget({ id, untilMs });
  }, []);

  // Clear rejection state once expired
  useEffect(() => {
    if (!rejectedTarget) {
      return;
    }
    const delay = Math.max(0, rejectedTarget.untilMs - performance.now()) + 16;
    const timer = window.setTimeout(() => {
      setRejectedTarget((prev) =>
        prev && prev.untilMs <= performance.now() ? null : prev,
      );
    }, delay);
    return () => {
      window.clearTimeout(timer);
    };
  }, [rejectedTarget]);

  // Update cursor directly via ref to avoid re-rendering 3D objects on pointer hover
  const handleHoverChange = useCallback((nextId: string | null) => {
    if (hoveredIdRef.current === nextId) {
      return;
    }
    hoveredIdRef.current = nextId;
    if (typeof document !== 'undefined') {
      document.body.style.cursor = nextId ? 'pointer' : 'auto';
    }
  }, []);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  // Proximity detection inside useFrame (only updates React/bridge when target changes)
  useFrame(() => {
    const state = bridge.getState();
    if (!state?.level || !state.timeline || state.screen !== 'PLAYING') {
      if (lastFocusedKeyRef.current !== null) {
        lastFocusedKeyRef.current = null;
        currentTargetRef.current = null;
        setFocusedId(null);
      }
      if (lastDispatchedFocusObjectIdRef.current !== null && bridge.isReady()) {
        lastDispatchedFocusObjectIdRef.current = null;
        bridge.dispatchCommand({ type: 'FOCUS_OBJECT', targetObjectId: null });
      }
      return;
    }

    const p = playerPositionRef.current;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) {
      currentTargetRef.current = null;
      if (lastFocusedKeyRef.current !== null) {
        lastFocusedKeyRef.current = null;
        setFocusedId(null);
      }
      if (lastDispatchedFocusObjectIdRef.current !== null && bridge.isReady()) {
        lastDispatchedFocusObjectIdRef.current = null;
        bridge.dispatchCommand({ type: 'FOCUS_OBJECT', targetObjectId: null });
      }
      return;
    }
    const visualDef = getLevelVisualDef(state.level.levelId);
    const activeEra = getSafeTimelineEra(state.timeline.activeEra);
    const objects = getKnownLevelObjects(state.level.objects, visualDef);
    const wells =
      Array.isArray(state.level.energyWells) &&
      state.level.energyWells.length > 0
        ? state.level.energyWells.filter(
            (well) =>
              Boolean(well) &&
              typeof well.id === 'string' &&
              well.era === activeEra &&
              visualDef.objects.some(
                (object) =>
                  object.id === well.id && object.type === 'ENERGY_WELL',
              ) &&
              isFiniteWorldPosition(well.position),
          )
        : [];
    const target = selectInteractionTarget(
      { x: p.x, y: p.y, z: p.z },
      objects,
      wells,
      activeEra,
    );

    currentTargetRef.current = target;
    const nextKey = target ? `${target.kind}:${target.id}` : null;
    if (nextKey !== lastFocusedKeyRef.current) {
      lastFocusedKeyRef.current = nextKey;
      setFocusedId(target ? target.id : null);
    }

    const nextObjectFocusId =
      target && target.kind === 'OBJECT' ? target.id : null;
    if (nextObjectFocusId !== lastDispatchedFocusObjectIdRef.current) {
      lastDispatchedFocusObjectIdRef.current = nextObjectFocusId;
      bridge.dispatchCommand({
        type: 'FOCUS_OBJECT',
        targetObjectId: nextObjectFocusId,
      });
    }
  });

  // Keyboard interaction handler (E / F / Enter)
  useEffect(() => {
    const handleResponse = (
      targetId: string,
      response: BridgeCommandResponse,
    ) => {
      if (!response.ok) {
        triggerRejectionCue(targetId);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isEditableElementFocused()) {
        return;
      }
      if (screen !== 'PLAYING' || isInputLockedRef?.current) {
        return;
      }

      const target = currentTargetRef.current;
      if (!target) {
        return;
      }

      const state = bridge.getState();
      if (!state?.level || !state.timeline) {
        return;
      }

      if (event.code === CONTROLS.EXTRACT.code && target.kind === 'OBJECT') {
        const res = bridge.requestChronoAction({
          action: 'EXTRACT_TIME',
          targetObjectId: target.id,
          era: getSafeTimelineEra(state.timeline.activeEra),
        });
        handleResponse(target.id, res);
      } else if (
        event.code === CONTROLS.TRANSFER.code &&
        target.kind === 'OBJECT'
      ) {
        const res = bridge.requestChronoAction({
          action: 'TRANSFER_TIME',
          targetObjectId: target.id,
          era: getSafeTimelineEra(state.timeline.activeEra),
        });
        handleResponse(target.id, res);
      } else if (
        event.code === CONTROLS.INSPECT.code &&
        target.kind === 'OBJECT'
      ) {
        const res = bridge.dispatchCommand({
          type: 'INSPECT_OBJECT',
          targetObjectId: target.id,
        });
        handleResponse(target.id, res);
      } else if (event.code === CONTROLS.ACTIVATE.code) {
        if (target.kind === 'ENERGY_WELL') {
          const res = bridge.collectEnergyWell(target.id);
          handleResponse(target.id, res);
        } else {
          const res = bridge.activateAnchor(target.id);
          handleResponse(target.id, res);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bridge, isInputLockedRef, screen, triggerRejectionCue]);

  const handleInspectClick = useCallback(
    (id: string) => {
      if (screen !== 'PLAYING') {
        return;
      }
      const res = bridge.dispatchCommand({
        type: 'INSPECT_OBJECT',
        targetObjectId: id,
      });
      if (!res.ok) {
        triggerRejectionCue(id);
      }
    },
    [bridge, screen, triggerRejectionCue],
  );

  return (
    <ObjectRenderer
      focusedId={focusedId}
      rejectedTarget={rejectedTarget}
      onHoverChange={handleHoverChange}
      onInspectClick={handleInspectClick}
      quality={quality}
    />
  );
}
