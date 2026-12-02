type EdgeFrameProps = {
  width: number;
  depth: number;
  y?: number;
};

export function EdgeFrame({ width, depth, y = 0 }: EdgeFrameProps) {
  const border = 0.2;
  const stripe = 0.12;
  const outerW = width + 1.6;
  const outerD = depth + 1.6;

  return (
    <group position={[0, y, 0]}>
      <mesh receiveShadow position={[0, -0.14, 0]}>
        <boxGeometry args={[outerW, 0.1, outerD]} />
        <meshStandardMaterial color="#8a9890" roughness={0.96} />
      </mesh>
      {[
        [0, -depth / 2 - border / 2, width + border * 2, border],
        [0, depth / 2 + border / 2, width + border * 2, border],
        [-width / 2 - border / 2, 0, border, depth],
        [width / 2 + border / 2, 0, border, depth],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} receiveShadow position={[x, -0.085, z]}>
          <boxGeometry args={[w, 0.025, d]} />
          <meshStandardMaterial color={i < 2 ? "#d7b23a" : "#c79f2c"} roughness={0.8} />
        </mesh>
      ))}
      {[
        [0, -depth / 2 - border - stripe / 2, width + border * 2 + stripe * 2, stripe],
        [0, depth / 2 + border + stripe / 2, width + border * 2 + stripe * 2, stripe],
        [-width / 2 - border - stripe / 2, 0, stripe, depth + border * 2 + stripe * 2],
        [width / 2 + border + stripe / 2, 0, stripe, depth + border * 2 + stripe * 2],
      ].map(([x, z, w, d], i) => (
        <mesh key={`s-${i}`} position={[x, -0.082, z]}>
          <boxGeometry args={[w, 0.018, d]} />
          <meshStandardMaterial color="#394b43" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
