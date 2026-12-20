export type Obstacle = { x: number; z: number; radius: number };

export const OBSTACLES: Obstacle[] = [
  { x: -8.5, z: -5.5, radius: 2.3 },
  { x: -9.5, z: -0.8, radius: 2.8 },
  { x: -3.5, z: -6.5, radius: 2.3 },
  { x: -5.6, z: -4.3, radius: 1.6 },
  { x: 1.8, z: -4.2, radius: 1.1 },
  { x: 3, z: -2.5, radius: 2 },
  { x: 6, z: -4, radius: 1.6 },
  { x: -13.5, z: 5.5, radius: 2.1 },
  { x: -10, z: 8, radius: 2.1 },
  { x: 16, z: -5.5, radius: 2.1 },
  { x: 14.8, z: -8.2, radius: 2.1 },
  { x: 10.5, z: 3.5, radius: 4.4 },
];

export function pushOutOfObstacles(
  x: number,
  z: number,
  obstacles: readonly Obstacle[] = OBSTACLES,
): [number, number] {
  let currentX = x;
  let currentZ = z;
  for (let pass = 0; pass < 3; pass += 1) {
    for (const obstacle of obstacles) {
      const minDistance = obstacle.radius + 0.22;
      let dx = currentX - obstacle.x;
      let dz = currentZ - obstacle.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= minDistance) continue;
      if (distance < 0.0001) {
        dx = 1;
        dz = 0;
      }
      const scale = minDistance / (distance < 0.0001 ? 1 : distance);
      currentX = obstacle.x + dx * scale;
      currentZ = obstacle.z + dz * scale;
    }
  }
  return [currentX, currentZ];
}
