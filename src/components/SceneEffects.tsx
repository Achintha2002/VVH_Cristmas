"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useInView, useReducedMotion } from "framer-motion";
import { Vector2 } from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export function useSceneVisibility() {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const ready = useInView(ref, { once: true, margin: "180px" });
  return { ref, visible, ready };
}

export function SceneEffects({ distance, bright, subtle = false }: { distance: number; bright: boolean; subtle?: boolean }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const pipeline = useRef<{ composer: EffectComposer; bloom: UnrealBloomPass } | null>(null);
  const reduced = useReducedMotion();
  const elapsed = useRef(0);

  useEffect(() => {
    if (!gl.extensions.has("EXT_color_buffer_float")) return;
    const composer = new EffectComposer(gl);
    const render = new RenderPass(scene, camera);
    const bloom = new UnrealBloomPass(new Vector2(1, 1), subtle ? 0.09 : 0.53, subtle ? 0.12 : 0.52, subtle ? 1.35 : 1.04);
    const output = new OutputPass();
    composer.addPass(render);
    composer.addPass(bloom);
    composer.addPass(output);
    pipeline.current = { composer, bloom };
    return () => {
      pipeline.current = null;
      for (const pass of composer.passes) pass.dispose();
      composer.dispose();
    };
  }, [camera, gl, scene, subtle]);

  useEffect(() => {
    pipeline.current?.composer.setPixelRatio(viewport.dpr);
    pipeline.current?.composer.setSize(size.width, size.height);
  }, [size.width, size.height, viewport.dpr]);

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.05);
    const intro = reduced ? 0 : Math.max(0, 1 - elapsed.current / 1.65) ** 3;
    const fit = Math.max(1, 0.84 * size.height / size.width);
    camera.position.setLength(distance * fit * (1 + intro * 0.65));
    camera.updateMatrixWorld();
    if (!pipeline.current) return gl.render(scene, camera);
    const { composer, bloom } = pipeline.current;
    const strength = subtle ? (bright ? 0.16 : 0.09) : (bright ? 1.03 : 0.53);
    bloom.strength += (strength - bloom.strength) * Math.min(1, delta * 5);
    composer.render(delta);
  }, 1);
  return null;
}
