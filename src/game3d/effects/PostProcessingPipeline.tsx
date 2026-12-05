import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { QualityTier } from '../config/quality';

export interface PostProcessingPreset {
  readonly enabled: boolean;
  readonly bloomThreshold: number;
  readonly bloomStrength: number;
  readonly bloomRadius: number;
  readonly msaaSamples: number;
}

export function getPostProcessingPreset(
  quality: QualityTier,
): PostProcessingPreset {
  switch (quality) {
    case 'low':
      return {
        enabled: false,
        bloomThreshold: 1,
        bloomStrength: 0,
        bloomRadius: 0,
        msaaSamples: 0,
      };
    case 'high':
      return {
        enabled: true,
        bloomThreshold: 0.88,
        bloomStrength: 0.28,
        bloomRadius: 0.42,
        msaaSamples: 4,
      };
    case 'medium':
    default:
      return {
        enabled: true,
        bloomThreshold: 0.9,
        bloomStrength: 0.2,
        bloomRadius: 0.3,
        msaaSamples: 0,
      };
  }
}

export interface PostProcessingPipelineProps {
  quality: QualityTier;
}

/**
 * Quality-aware HDR EffectComposer pipeline (subtle Chrono bloom + ACES OutputPass).
 * Automatically bypassed on LOW quality to maximize laptop frame rates.
 */
export function PostProcessingPipeline({
  quality,
}: PostProcessingPipelineProps) {
  const { gl, scene, camera, size, viewport } = useThree();
  const preset = getPostProcessingPreset(quality);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);

  useEffect(() => {
    if (!preset.enabled) {
      composerRef.current = null;
      bloomPassRef.current = null;
      return undefined;
    }

    const dpr = Math.min(2, Math.max(1, viewport.dpr || 1));
    const width = Math.max(1, size.width);
    const height = Math.max(1, size.height);
    const pixelWidth = Math.max(1, Math.floor(width * dpr));
    const pixelHeight = Math.max(1, Math.floor(height * dpr));

    let renderTarget: THREE.WebGLRenderTarget | null = null;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;

    try {
      renderTarget = new THREE.WebGLRenderTarget(pixelWidth, pixelHeight, {
        type: THREE.HalfFloatType,
        samples: preset.msaaSamples,
      });

      composer = new EffectComposer(gl, renderTarget);
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);

      const renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(pixelWidth, pixelHeight),
        preset.bloomStrength,
        preset.bloomRadius,
        preset.bloomThreshold,
      );
      outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);

      composerRef.current = composer;
      bloomPassRef.current = bloomPass;
    } catch (error) {
      console.warn(
        '[PostProcessingPipeline] Falling back to direct WebGL rendering:',
        error instanceof Error ? error.message : String(error),
      );
      composerRef.current = null;
      bloomPassRef.current = null;
    }

    return () => {
      composerRef.current = null;
      bloomPassRef.current = null;
      bloomPass?.dispose();
      outputPass?.dispose();
      composer?.dispose();
      renderTarget?.dispose();
    };
    // Resize is handled in-place below without reallocating FBOs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, gl, preset.enabled, preset.msaaSamples, scene]);

  useEffect(() => {
    const bloomPass = bloomPassRef.current;
    if (bloomPass) {
      bloomPass.strength = preset.bloomStrength;
      bloomPass.radius = preset.bloomRadius;
      bloomPass.threshold = preset.bloomThreshold;
    }
  }, [preset.bloomRadius, preset.bloomStrength, preset.bloomThreshold]);

  useEffect(() => {
    const composer = composerRef.current;
    if (!composer || size.width <= 0 || size.height <= 0) {
      return;
    }
    const dpr = Math.min(2, Math.max(1, viewport.dpr || 1));
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [size.height, size.width, viewport.dpr]);

  useFrame(() => {
    const composer = composerRef.current;
    if (composer) {
      const prevAutoReset = gl.info.autoReset;
      gl.info.autoReset = false;
      gl.info.reset();
      try {
        composer.render();
      } finally {
        gl.info.autoReset = prevAutoReset;
      }
    }
  }, 1);

  return null;
}
