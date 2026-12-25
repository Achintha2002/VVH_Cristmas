"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace } from "three";

// A screen-sized label inside WebGL keeps text attached to the ornament
// without mounting a second DOM root or intercepting touch gestures.
export function SceneLabel({ text, position, plaque = false }: {
  text: string;
  position: [number, number, number];
  plaque?: boolean;
}) {
  const height = useThree(state => state.size.height);
  const fov = useThree(state => "fov" in state.camera ? state.camera.fov : 44);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const font = "600 24px system-ui, sans-serif";
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 40;
    canvas.height = 48;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#0d1017";
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(1, 1, canvas.width - 2, 46, plaque ? 8 : 23);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f3dfa3";
    ctx.fillText(text, canvas.width / 2, 24);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, [text, plaque]);
  useEffect(() => () => texture.dispose(), [texture]);

  const unit = Math.tan(fov * Math.PI / 360) / Math.max(1, height);
  return (
    <sprite position={position} scale={[texture.image.width * unit, 48 * unit, 1]} renderOrder={5}>
      <spriteMaterial map={texture} sizeAttenuation={false} transparent depthTest={plaque} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
