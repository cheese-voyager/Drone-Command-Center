export const TERRAIN_WIDTH = 42;
export const TERRAIN_DEPTH = 28;
export const TERRAIN_SEGMENTS_X = 28;
export const TERRAIN_SEGMENTS_Z = 20;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const LAKE_CENTER = { x: 10.5, z: 3.5 };
export const LAKE_RADIUS_X = 4.1;
export const LAKE_RADIUS_Z = 2.9;
export const LAKE_SURFACE_Y = -0.62;

export const terrainHeight = (x: number, z: number) => {
  const ripple = Math.sin(x * 0.28) * 0.42 + Math.cos(z * 0.34) * 0.32 + Math.sin((x + z) * 0.16) * 0.22;
  const lake = Math.exp(-(((x - LAKE_CENTER.x) / LAKE_RADIUS_X) ** 2 + ((z - LAKE_CENTER.z) / LAKE_RADIUS_Z) ** 2)) * 1.05;
  return ripple - lake - 0.75;
};

export const terrainSurfaceHeight = (x: number, z: number) => {
  const cx = clamp(x, -TERRAIN_WIDTH / 2, TERRAIN_WIDTH / 2);
  const cz = clamp(z, -TERRAIN_DEPTH / 2, TERRAIN_DEPTH / 2);
  const stepX = TERRAIN_WIDTH / TERRAIN_SEGMENTS_X;
  const stepZ = TERRAIN_DEPTH / TERRAIN_SEGMENTS_Z;
  const gx = (cx + TERRAIN_WIDTH / 2) / stepX;
  const gz = (cz + TERRAIN_DEPTH / 2) / stepZ;
  const ix = Math.min(TERRAIN_SEGMENTS_X - 1, Math.floor(gx));
  const iz = Math.min(TERRAIN_SEGMENTS_Z - 1, Math.floor(gz));
  const tx = gx - ix;
  const tz = gz - iz;
  const x0 = -TERRAIN_WIDTH / 2 + ix * stepX;
  const z0 = -TERRAIN_DEPTH / 2 + iz * stepZ;
  const x1 = x0 + stepX;
  const z1 = z0 + stepZ;
  const h00 = terrainHeight(x0, z0);
  const h01 = terrainHeight(x0, z1);
  const h11 = terrainHeight(x1, z1);
  const h10 = terrainHeight(x1, z0);

  if (tx + tz <= 1) {
    return h00 * (1 - tx - tz) + h01 * tz + h10 * tx;
  }
  return h01 * (1 - tx) + h11 * (tx + tz - 1) + h10 * (1 - tz);
};

export const terrainSurfaceMax = (x: number, z: number, radiusX = 0, radiusZ = 0) => {
  const offsets: [number, number][] = [
    [0, 0],
    [-radiusX, -radiusZ],
    [-radiusX, radiusZ],
    [radiusX, -radiusZ],
    [radiusX, radiusZ],
  ];
  return Math.max(...offsets.map(([offsetX, offsetZ]) => terrainSurfaceHeight(x + offsetX, z + offsetZ)));
};

export function isInLake(x: number, z: number, padding = 0) {
  const nx = (x - LAKE_CENTER.x) / (LAKE_RADIUS_X + padding);
  const nz = (z - LAKE_CENTER.z) / (LAKE_RADIUS_Z + padding);
  return nx * nx + nz * nz <= 1;
}

export function isInWater(x: number, z: number, lakePadding = 0.2) {
  return isInLake(x, z, lakePadding);
}



