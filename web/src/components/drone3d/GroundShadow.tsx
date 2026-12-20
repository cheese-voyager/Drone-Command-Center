import { useEffect, useMemo } from "react";
import { CanvasTexture } from "three";
import { DIM } from "./geometry";

const SIZE = 3.2; // satuan dunia (100 mm), menutupi jejak skid
const PX = 256;

/** Tekstur bayangan lembut: dua jalur di bawah skid dan satu genangan di bawah rotary chamber. */
function drawShadow(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = PX;
  canvas.height = PX;
  const ctx = canvas.getContext("2d");
  const texture = new CanvasTexture(canvas);
  if (!ctx) return texture;

  const toPx = (unit: number) => ((unit / SIZE) + 0.5) * PX;
  const footX = DIM.gearFootX / 100;
  const halfSkid = DIM.skidLength / 200;

  const base = ctx.createRadialGradient(PX / 2, PX / 2, 0, PX / 2, PX / 2, PX * 0.42);
  base.addColorStop(0, "rgba(22,43,35,0.2)");
  base.addColorStop(1, "rgba(22,43,35,0)");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, PX, PX);

  for (const side of [-1, 1]) {
    const cx = toPx(footX * side);
    // Elips memudar ke semua arah: ujung skid tidak berakhir dengan garis potong.
    const strip = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    strip.addColorStop(0, "rgba(22,43,35,0.42)");
    strip.addColorStop(1, "rgba(22,43,35,0)");
    ctx.save();
    ctx.translate(cx, PX / 2);
    ctx.scale(16, Math.min(PX / 2, toPx(halfSkid) - PX / 2 + 8));
    ctx.fillStyle = strip;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  const drum = ctx.createRadialGradient(PX / 2, PX / 2, 0, PX / 2, PX / 2, PX * 0.16);
  drum.addColorStop(0, "rgba(22,43,35,0.28)");
  drum.addColorStop(1, "rgba(22,43,35,0)");
  ctx.fillStyle = drum;
  ctx.fillRect(0, 0, PX, PX);

  texture.needsUpdate = true;
  return texture;
}

/*
 * shortcut: bayangan tanah statis (tidak mengikuti pitch/roll), karena ContactShadows drei
 * tidak tergambar pada setup ini. Ganti dengan bayangan dinamis bila attitude perlu tercermin.
 */
export function GroundShadow() {
  const texture = useMemo(drawShadow, []);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.002} renderOrder={-1}>
      <planeGeometry args={[SIZE, SIZE]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
