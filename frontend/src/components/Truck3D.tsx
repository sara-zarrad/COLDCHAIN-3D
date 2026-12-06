
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import type { Group } from 'three'


function FruitCrate({
  position,
  fruitColor,
  statusColor,
}: {
  position: [number, number, number]
  fruitColor: string
  statusColor: string
}) {
  const fruits = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        x: (i % 3) * 0.25 - 0.25,
        z: Math.floor(i / 3) * 0.25 - 0.12,
      })),
    []
  )

  return (
    <group position={position}>
      {/* Wooden crate */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.9, 0.65, 0.75]} />
        <meshStandardMaterial color="#A87545" roughness={0.85} />
      </mesh>

      {/* Wooden details */}
      {[-0.27, 0, 0.27].map((y) => (
        <mesh key={y} position={[0, y, 0.385]}>
          <boxGeometry args={[0.85, 0.035, 0.025]} />
          <meshStandardMaterial color="#D5A36D" />
        </mesh>
      ))}

      {/* Live cold-chain status indicator */}
      <mesh position={[0.34, 0.2, 0.43]}>
        <sphereGeometry args={[0.09, 24, 24]} />
        <meshBasicMaterial color={statusColor} toneMapped={false} />
      </mesh>

      {/* Fruit */}
      {fruits.map((fruit, i) => (
        <mesh
          key={i}
          position={[fruit.x, 0.36, fruit.z]}
          castShadow
        >
          <sphereGeometry args={[0.14, 18, 18]} />
          <meshStandardMaterial color={fruitColor} roughness={0.65} />
        </mesh>
      ))}
    </group>
  )
}


function CoolingFan() {
  const fanRef = useRef<Group>(null)

  useFrame((_, delta) => {
    if (fanRef.current) {
      fanRef.current.rotation.z += delta * 3
    }
  })

  return (
    <group ref={fanRef} position={[0, 0, 0.53]}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
          <boxGeometry args={[0.12, 0.68, 0.035]} />
          <meshStandardMaterial
            color="#83B4C1"
            metalness={0.65}
            roughness={0.3}
          />
        </mesh>
      ))}

      <mesh>
        <cylinderGeometry args={[0.12, 0.12, 0.12, 24]} />
        <meshStandardMaterial color="#DCE7EA" metalness={0.8} />
      </mesh>
    </group>
  )
}

function CoolingAirflow({ active }: { active: boolean }) {
  const airflowRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (!airflowRef.current) return

    airflowRef.current.position.x =
      1.3 + Math.sin(clock.elapsedTime * 1.5) * 0.18
  })

  if (!active) return null

  return (
    <group ref={airflowRef} position={[1.3, 2.25, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-i * 0.7, i * 0.08, 0.15]}>
          <boxGeometry args={[0.65, 0.025, 0.025]} />
          <meshStandardMaterial
            color="#72D5F0"
            emissive="#3BBDD9"
            emissiveIntensity={1.2}
            transparent
            opacity={0.65}
          />
        </mesh>
      ))}
    </group>
  )
}

function TemperatureSensor({
  temperature,
  statusColor,
}: {
  temperature: number | null
  statusColor: string
}) {
  return (
    <group position={[0.1, 2.38, 0.92]}>
      <mesh castShadow>
        <boxGeometry args={[0.3, 0.22, 0.16]} />
        <meshStandardMaterial color="#263B4B" metalness={0.5} />
      </mesh>

      <mesh position={[0, 0, 0.09]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial
          color={statusColor}
          emissive={statusColor}
          emissiveIntensity={1.8}
        />
      </mesh>

      <Html position={[0, 0.38, 0]} center distanceFactor={8}>
        <div
          style={{
            background: 'rgba(16, 24, 39, 0.96)',
            border: `1px solid ${statusColor}`,
            borderRadius: '8px',
            padding: '9px 12px',
            color: '#CFEAE0',
            whiteSpace: 'nowrap',
            fontFamily: 'Arial, sans-serif',
            boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
          }}
        >
          <div style={{ fontSize: '9px', color: '#91A7B5' }}>
            DS18B20 SENSOR
          </div>
          <strong style={{ fontSize: '17px' }}>
            {temperature === null ? '—' : `${temperature.toFixed(2)}°C`}
          </strong>
        </div>
      </Html>
    </group>
  )
}

interface Truck3DProps {
  temperature: number | null
  riskLevel?: string
  riskScore?: number | null
}

export default function Truck3D({
  temperature,
  riskLevel = 'UNKNOWN',
  riskScore = null,
}: Truck3DProps) {
  const temperatureStatus =
    temperature === null
      ? 'UNKNOWN'
      : temperature < 2
        ? 'TOO_COLD'
        : temperature > 8
          ? 'TOO_HOT'
          : 'SAFE'

  const normalizedRisk = riskLevel.toUpperCase()

  const status =
    normalizedRisk === 'CRITICAL'
      ? 'CRITICAL'
      : normalizedRisk === 'HIGH'
        ? 'HIGH RISK'
        : normalizedRisk === 'MEDIUM'
          ? 'WARNING'
          : temperatureStatus

  const statusColor =
    status === 'SAFE'
      ? '#62C99B'
      : status === 'CRITICAL'
        ? '#FF3B50'
        : status === 'HIGH RISK'
          ? '#FF704D'
          : status === 'WARNING' || status === 'TOO_HOT'
            ? '#E9A23B'
            : status === 'TOO_COLD'
              ? '#55BCEB'
              : '#91A7B5'

  const airflowActive = status === 'SAFE'

  return (
    <group>
      {/* Container floor */}
      <mesh position={[0, 0.55, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.18, 2.7]} />
        <meshStandardMaterial color="#526575" metalness={0.5} />
      </mesh>

      {/* Insulated rear wall */}
      <mesh position={[0, 1.85, -1.3]} castShadow>
        <boxGeometry args={[6.4, 2.55, 0.14]} />
        <meshStandardMaterial color="#DCE7EA" metalness={0.25} roughness={0.55} />
      </mesh>

      {/* Rear wall panel divisions */}
      {[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((x) => (
        <mesh key={x} position={[x, 1.85, -1.215]}>
          <boxGeometry args={[0.025, 2.4, 0.025]} />
          <meshStandardMaterial color="#A5B8C1" />
        </mesh>
      ))}

      {/* End walls */}
      {[-3.15, 3.15].map((x) => (
        <mesh key={x} position={[x, 1.85, 0]} castShadow>
          <boxGeometry args={[0.14, 2.55, 2.7]} />
          <meshStandardMaterial color="#D5E0E4" roughness={0.5} />
        </mesh>
      ))}

      {/* Top frame */}
      <mesh position={[0, 3.15, -1.3]}>
        <boxGeometry args={[6.4, 0.12, 0.14]} />
        <meshStandardMaterial color="#AEBCC3" metalness={0.65} />
      </mesh>

      <mesh position={[0, 3.15, 1.3]}>
        <boxGeometry args={[6.4, 0.12, 0.14]} />
        <meshStandardMaterial color="#AEBCC3" metalness={0.65} />
      </mesh>

      {/* Fruit cargo */}

      {/* Fruit cargo with live cold-chain indicators */}
      <FruitCrate
        position={[-1.9, 1.0, -0.65]}
        fruitColor="#F28C28"
        statusColor={statusColor}
      />

      <FruitCrate
        position={[-0.75, 1.0, -0.65]}
        fruitColor="#D84B4B"
        statusColor={statusColor}
      />

      <FruitCrate
        position={[0.4, 1.0, -0.65]}
        fruitColor="#E8C547"
        statusColor={statusColor}
      />

      <FruitCrate
        position={[-1.9, 1.68, -0.65]}
        fruitColor="#E8C547"
        statusColor={statusColor}
      />

      <FruitCrate
        position={[-0.75, 1.68, -0.65]}
        fruitColor="#F28C28"
        statusColor={statusColor}
      />

      <FruitCrate
        position={[0.4, 1.68, -0.65]}
        fruitColor="#D84B4B"
        statusColor={statusColor}
      />


      {/* Refrigeration unit */}
      <group position={[2.65, 1.85, -0.75]}>
        <mesh castShadow>
          <boxGeometry args={[0.75, 1.75, 0.9]} />
          <meshStandardMaterial
            color="#DCE7EA"
            metalness={0.65}
            roughness={0.35}
          />
        </mesh>

        <mesh position={[0, 0, 0.48]}>
          <boxGeometry args={[0.55, 1.35, 0.06]} />
          <meshStandardMaterial color="#263B4B" />
        </mesh>

        <CoolingFan />

        <mesh position={[0, -0.68, 0.52]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial
            color={statusColor}
            emissive={statusColor}
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>

      {/* Cooling airflow */}
      <CoolingAirflow active={airflowActive} />

      {/* Temperature sensor */}
      <TemperatureSensor
        temperature={temperature}
        statusColor={statusColor}
      />

      {/* Live cold-chain status */}
      <Html position={[0, 3.45, 0]} center distanceFactor={9}>
        <div
          style={{
            background: 'rgba(16, 24, 39, 0.96)',
            border: `1px solid ${statusColor}`,
            borderRadius: '9px',
            padding: '10px 15px',
            color: '#CFEAE0',
            fontFamily: 'Arial, sans-serif',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            boxShadow: `0 4px 18px ${statusColor}30`,
          }}
        >
          <div style={{ fontSize: '9px', color: '#91A7B5' }}>
            COLD-CHAIN STATUS
          </div>

          <strong style={{ color: statusColor, fontSize: '13px' }}>
            {status === 'UNKNOWN' ? 'WAITING FOR SENSOR' : status}
          </strong>

          <div style={{ fontSize: '10px', marginTop: '5px', color: '#CFEAE0' }}>
            Risk score: {riskScore === null ? '—' : `${riskScore}/100`}
          </div>
        </div>
      </Html>
    </group>
  )
}
