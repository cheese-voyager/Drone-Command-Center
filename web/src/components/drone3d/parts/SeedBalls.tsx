import { useLayoutEffect, useMemo, useRef } from "react";
import { Matrix4, SphereGeometry, type InstancedMesh } from "three";
import { DIM, seedSlots, visibleSeedCount } from "../geometry";
import { usePartMaterials } from "../materials";
import { pickHandlers, useInspect } from "../inspect";

const SLOTS = seedSlots();
export const SEED_CAPACITY = SLOTS.length;

/** Seed bomb bulat. Terisi dari rotor ke atas sesuai rasio `fill`; null = tidak ada data, tidak ada bola. */
export function SeedBalls({ fill }: { fill: number | null | undefined }) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => new SphereGeometry(DIM.ballRadius, 18, 14), []);
  const m = usePartMaterials("seedBalls");
  const inspect = useInspect();
  const count = visibleSeedCount(fill, SEED_CAPACITY);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    for (let i = 0; i < count; i += 1) mesh.setMatrixAt(i, matrix.makeTranslation(SLOTS[i]));
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }, [count]);

  return <instancedMesh ref={ref} name="seedBalls" args={[geometry, undefined, SEED_CAPACITY]} material={m.get("seed")} castShadow {...pickHandlers(inspect, "seedBalls")} />;
}
