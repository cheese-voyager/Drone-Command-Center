export function LabExterior() {
  return (
    <group>
      <mesh receiveShadow position={[0, -0.36, 0]}>
        <boxGeometry args={[34, 0.3, 26]} />
        <meshStandardMaterial color="#8a9890" roughness={0.96} />
      </mesh>
      <mesh receiveShadow position={[0, -0.205, 0]}>
        <boxGeometry args={[21.2, 0.03, 15.2]} />
        <meshStandardMaterial color="#7a877f" roughness={0.9} />
      </mesh>
      {[
        [0, -7.35, 21.2, 0.18],
        [0, 7.35, 21.2, 0.18],
        [-10.55, 0, 0.18, 14.9],
        [10.55, 0, 0.18, 14.9],
      ].map(([x, z, w, d], index) => (
        <mesh key={index} receiveShadow position={[x, -0.18, z]}>
          <boxGeometry args={[w, 0.02, d]} />
          <meshStandardMaterial color={index < 2 ? "#d7b23a" : "#c79f2c"} roughness={0.8} />
        </mesh>
      ))}
      {[
        [0, -7.5, 21.4, 0.12],
        [0, 7.5, 21.4, 0.12],
        [-10.7, 0, 0.12, 15.1],
        [10.7, 0, 0.12, 15.1],
      ].map(([x, z, w, d], index) => (
        <mesh key={`stripe-${index}`} position={[x, -0.175, z]}>
          <boxGeometry args={[w, 0.012, d]} />
          <meshStandardMaterial color="#394b43" roughness={0.9} />
        </mesh>
      ))}

      <mesh receiveShadow position={[-14.5, -0.2, -2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 22]} />
        <meshStandardMaterial color="#7f8e72" roughness={1} />
      </mesh>
      <mesh receiveShadow position={[0, -0.2, -12.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[42, 10]} />
        <meshStandardMaterial color="#7a8870" roughness={1} />
      </mesh>
      <mesh receiveShadow position={[-13.5, -0.19, -10.5]} rotation={[-Math.PI / 2, 0, 0.2]}>
        <planeGeometry args={[8, 3.2]} />
        <meshStandardMaterial color="#9ca9a2" roughness={0.95} />
      </mesh>
      <mesh receiveShadow position={[-12.8, -0.19, -4.2]} rotation={[-Math.PI / 2, 0, -0.1]}>
        <planeGeometry args={[3.4, 5.4]} />
        <meshStandardMaterial color="#a8b4ad" roughness={0.95} />
      </mesh>

      {[
        [-14.5, -8.5, 1.1],
        [-16.2, -5.2, 0.9],
        [-13.2, -13.5, 1.3],
        [-8.5, -13.2, 1.0],
        [5.5, -13.8, 1.2],
      ].map(([x, z, s], index) => (
        <group key={index} position={[x, -0.22, z]} scale={[s, s, s]}>
          <mesh castShadow position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.12, 0.16, 1.6, 6]} />
            <meshStandardMaterial color="#7a6244" flatShading />
          </mesh>
          <mesh castShadow position={[0, 1.9, 0]}>
            <coneGeometry args={[0.9, 1.8, 7]} />
            <meshStandardMaterial color={index % 2 === 0 ? "#5f8f58" : "#4f8250"} flatShading />
          </mesh>
          <mesh castShadow position={[0, 2.8, 0]}>
            <coneGeometry args={[0.65, 1.3, 7]} />
            <meshStandardMaterial color={index % 2 === 0 ? "#6aa062" : "#588f58"} flatShading />
          </mesh>
        </group>
      ))}

      <group position={[12.8, -0.22, -5.6]}>
        <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
          <boxGeometry args={[1.4, 0.9, 0.9]} />
          <meshStandardMaterial color="#9ca9a2" flatShading />
        </mesh>
        <mesh position={[0, 0.45, 0.46]}>
          <boxGeometry args={[1.1, 0.65, 0.02]} />
          <meshStandardMaterial color="#566a61" flatShading />
        </mesh>
        <mesh position={[0, 0.45, 0.48]}>
          <circleGeometry args={[0.22, 12]} />
          <meshBasicMaterial color="#394b43" />
        </mesh>
      </group>

      <group position={[-12.2, -0.22, 4.8]} rotation={[0, 0.4, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.35, 0]}>
          <boxGeometry args={[1.8, 0.7, 1]} />
          <meshStandardMaterial color="#6f7d45" flatShading />
        </mesh>
        <mesh castShadow position={[0, 0.75, 0]}>
          <boxGeometry args={[1.85, 0.08, 1.05]} />
          <meshStandardMaterial color="#d9d2b6" flatShading />
        </mesh>
      </group>

      {[
        [-11.8, -6.8],
        [-13.4, -2.2],
        [-6.2, -12.2],
        [2.5, -12.8],
        [11.5, -11.2],
      ].map(([x, z], index) => (
        <mesh key={`bush-${index}`} castShadow position={[x, 0.02, z]}>
          <sphereGeometry args={[0.45 + (index % 3) * 0.12, 7, 6]} />
          <meshStandardMaterial color={index % 2 === 0 ? "#739f63" : "#5f8f58"} flatShading />
        </mesh>
      ))}

      <mesh position={[0, 1.5, -18]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[50, 12]} />
        <meshBasicMaterial color="#c6d1c8" transparent opacity={0.45} />
      </mesh>
    </group>
  );
}
