
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows } from '@react-three/drei'

import Truck3D from './Truck3D'

interface TruckSceneProps {
  temperature: number | null
  riskLevel?: string
  riskScore?: number | null
}

export default function TruckScene({
  temperature,
  riskLevel = 'UNKNOWN',
  riskScore = null,
}: TruckSceneProps) {
  return (
    <div
      style={{
        width: '100%',
        height: '480px',
        background: '#131B2B',
        borderRadius: '12px',
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      <Canvas
        shadows
        camera={{
          position: [7, 5, 8],
          fov: 38,
          near: 0.1,
          far: 100,
        }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#26384A']} />

        <ambientLight intensity={1.5} />

        <directionalLight
          position={[8, 10, 8]}
          intensity={2}
          castShadow
        />

        <directionalLight
          position={[-5, 5, -5]}
          intensity={1}
          color="#5B91A3"
        />

        <Truck3D
          temperature={temperature}
          riskLevel={riskLevel}
          riskScore={riskScore}
        />

        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.35, 0]}
          receiveShadow
        >
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#26384A" />
        </mesh>

        <ContactShadows
          position={[0, 0.37, 0]}
          opacity={0.4}
          scale={12}
          blur={2}
        />

        <OrbitControls
          makeDefault
          target={[0, 1.7, 0]}
          enableRotate
          enableZoom
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.8}
          minDistance={5}
          maxDistance={14}
          minPolarAngle={0.2}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
    </div>
  )
}
