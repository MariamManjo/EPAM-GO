import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { WALKERS, npcPos } from '../game/interact.ts'
import { assets, FACE_SPECS } from './assets.ts'

const A = () => assets()
const SHIRTS = ['#2d5bd6', '#e8d84a', '#d6456b', '#2f8f4e', '#8a5bd6', '#f08a2c', '#39c2d7']

function HumanHead({
  faceIdx,
  hairColor,
  hasGlasses,
  hasHeadphones,
  hasBun,
}: {
  faceIdx: number
  hairColor: string
  hasGlasses: boolean
  hasHeadphones: boolean
  hasBun: boolean
}) {
  const a = A()
  const spec = FACE_SPECS[faceIdx % FACE_SPECS.length]
  const faceMat = a.faces[faceIdx % a.faces.length]
  return (
    <group>
      {/* Head sphere rotated -PI/2 around Y so u=0.5 faces +Z */}
      <mesh rotation={[0, -Math.PI / 2, 0]} scale={[1.05, 1.14, 0.96]} material={faceMat}>
        <sphereGeometry args={[0.16, 24, 18]} />
      </mesh>
      {/* 3D sculpted nose */}
      <mesh position={[0, -0.01, 0.165]} rotation={[0.25, 0, 0]} material={faceMat}>
        <boxGeometry args={[0.032, 0.055, 0.036]} />
      </mesh>
      {/* 3D ears */}
      <mesh position={[-0.16, -0.01, 0]} scale={[0.4, 1.1, 0.65]} material={faceMat}>
        <sphereGeometry args={[0.042, 10, 8]} />
      </mesh>
      <mesh position={[0.16, -0.01, 0]} scale={[0.4, 1.1, 0.65]} material={faceMat}>
        <sphereGeometry args={[0.042, 10, 8]} />
      </mesh>
      {/* Sculpted hair cap + back hair */}
      <mesh position={[0, 0.055, -0.015]} scale={[1.06, 1.08, 1.06]}>
        <sphereGeometry args={[0.164, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
        <meshStandardMaterial color={hairColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.02, -0.095]} scale={[1.02, 1.05, 0.72]}>
        <sphereGeometry args={[0.155, 16, 12]} />
        <meshStandardMaterial color={hairColor} roughness={0.85} />
      </mesh>
      {hasBun && (
        <mesh position={[0, 0.11, -0.17]}>
          <sphereGeometry args={[0.068, 12, 10]} />
          <meshStandardMaterial color={hairColor} roughness={0.85} />
        </mesh>
      )}
      {/* 3D Eyeglasses */}
      {hasGlasses && (
        <group position={[0, 0.016, 0.162]}>
          <mesh position={[-0.055, 0, 0]} material={a.frame}><torusGeometry args={[0.036, 0.005, 8, 18]} /></mesh>
          <mesh position={[0.055, 0, 0]} material={a.frame}><torusGeometry args={[0.036, 0.005, 8, 18]} /></mesh>
          <mesh position={[0, 0.005, 0]} material={a.frame} geometry={a.boxGeo} scale={[0.04, 0.006, 0.006]} />
        </group>
      )}
      {/* Over-ear headphones */}
      {hasHeadphones && (
        <group>
          <mesh position={[-0.175, 0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={a.black}>
            <cylinderGeometry args={[0.05, 0.05, 0.035, 14]} />
          </mesh>
          <mesh position={[0.175, 0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={a.black}>
            <cylinderGeometry args={[0.05, 0.05, 0.035, 14]} />
          </mesh>
          <mesh position={[0, 0.19, 0]} material={a.cyan} geometry={a.boxGeo} scale={[0.35, 0.03, 0.035]} />
        </group>
      )}
      {/* Neck */}
      <mesh position={[0, -0.19, -0.01]} material={faceMat}>
        <cylinderGeometry args={[0.058, 0.068, 0.12, 12]} />
      </mesh>
      {/* Hidden ref keep for skin color */}
      <mesh visible={false}><boxGeometry args={[0.01, 0.01, 0.01]} /><meshStandardMaterial color={spec.skin} /></mesh>
    </group>
  )
}

export function Person({ x, z, i }: { x: number; z: number; i: number }) {
  const a = A()
  const head = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Mesh>(null)
  const armR = useRef<THREE.Mesh>(null)
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime
    if (armL.current) armL.current.rotation.x = Math.sin(t * 9 + i * 2) * 0.1
    if (armR.current) armR.current.rotation.x = Math.sin(t * 8 + i * 3) * 0.1
    if (head.current) {
      const near = Math.hypot(camera.position.x - x, camera.position.z - z) < 6
      const target = near ? Math.atan2(camera.position.x - x, camera.position.z - z) - Math.PI : 0
      const wrapped = Math.atan2(Math.sin(target), Math.cos(target))
      head.current.rotation.y += (Math.max(-1, Math.min(1, wrapped)) - head.current.rotation.y) * 0.1
      head.current.position.y = 1.35 + Math.sin(t * 2 + i) * 0.01
    }
  })
  const shirt = SHIRTS[i % SHIRTS.length]
  const spec = FACE_SPECS[i % FACE_SPECS.length]
  const skinCol = new THREE.Color(spec.skin)
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      {/* Office Chair */}
      <mesh position={[0, 0.48, -0.02]} material={a.black}><cylinderGeometry args={[0.23, 0.21, 0.08, 16]} /></mesh>
      <mesh position={[0, 0.85, -0.22]} material={a.black} geometry={a.boxGeo} scale={[0.42, 0.56, 0.07]} />
      <mesh position={[0, 0.24, -0.02]} material={a.steel}><cylinderGeometry args={[0.035, 0.035, 0.46, 8]} /></mesh>
      {/* Torso + Collar + Shoulders */}
      <mesh position={[0, 0.9, 0]}><boxGeometry args={[0.42, 0.54, 0.24]} /><meshStandardMaterial color={shirt} roughness={0.75} /></mesh>
      {/* EPAM Cyan Lanyard & ID Badge */}
      <mesh position={[0, 0.98, 0.125]} material={a.cyan} geometry={a.boxGeo} scale={[0.03, 0.34, 0.01]} />
      <mesh position={[0, 0.79, 0.13]} material={a.white} geometry={a.boxGeo} scale={[0.11, 0.14, 0.01]} />
      {/* Seated Legs + Shoes */}
      <mesh position={[-0.11, 0.55, 0.24]} material={a.pants}><boxGeometry args={[0.15, 0.14, 0.42]} /></mesh>
      <mesh position={[0.11, 0.55, 0.24]} material={a.pants}><boxGeometry args={[0.15, 0.14, 0.42]} /></mesh>
      <mesh position={[-0.11, 0.28, 0.43]} material={a.pants}><boxGeometry args={[0.14, 0.48, 0.14]} /></mesh>
      <mesh position={[0.11, 0.28, 0.43]} material={a.pants}><boxGeometry args={[0.14, 0.48, 0.14]} /></mesh>
      <mesh position={[-0.11, 0.05, 0.48]} material={a.shoes}><boxGeometry args={[0.15, 0.08, 0.24]} /></mesh>
      <mesh position={[0.11, 0.05, 0.48]} material={a.shoes}><boxGeometry args={[0.15, 0.08, 0.24]} /></mesh>
      {/* Typing Arms + Hands */}
      <mesh ref={armL} position={[-0.25, 0.92, 0.2]}><boxGeometry args={[0.09, 0.09, 0.42]} /><meshStandardMaterial color={shirt} roughness={0.75} /></mesh>
      <mesh ref={armR} position={[0.25, 0.92, 0.2]}><boxGeometry args={[0.09, 0.09, 0.42]} /><meshStandardMaterial color={shirt} roughness={0.75} /></mesh>
      <mesh position={[-0.25, 0.89, 0.43]}><sphereGeometry args={[0.048, 10, 8]} /><meshStandardMaterial color={skinCol} roughness={0.65} /></mesh>
      <mesh position={[0.25, 0.89, 0.43]}><sphereGeometry args={[0.048, 10, 8]} /><meshStandardMaterial color={skinCol} roughness={0.65} /></mesh>
      <group ref={head} position={[0, 1.35, 0]}>
        <HumanHead
          faceIdx={i}
          hairColor={spec.hair}
          hasGlasses={i % 3 === 0}
          hasHeadphones={i % 2 === 0}
          hasBun={i % 4 === 1}
        />
      </group>
    </group>
  )
}

export function Walker({ w, i }: { w: (typeof WALKERS)[number]; i: number }) {
  const a = A()
  const g = useRef<THREE.Group>(null)
  const lL = useRef<THREE.Group>(null)
  const lR = useRef<THREE.Group>(null)
  const aL = useRef<THREE.Group>(null)
  const aR = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const span = w.x1 - w.x0
    const d = (clock.elapsedTime * w.speed + i * 7) % (span * 2)
    const fwd = d < span
    const x = fwd ? w.x0 + d : w.x1 - (d - span)
    if (!g.current) return
    const ph = clock.elapsedTime * w.speed * 6.5 + i
    g.current.position.set(x, Math.abs(Math.sin(ph)) * 0.03, w.z)
    g.current.rotation.y = fwd ? Math.PI / 2 : -Math.PI / 2
    const sw = Math.sin(ph) * 0.65
    if (lL.current) lL.current.rotation.x = sw
    if (lR.current) lR.current.rotation.x = -sw
    if (aL.current) aL.current.rotation.x = -sw * 0.8
    if (aR.current) aR.current.rotation.x = sw * 0.8
    npcPos[i].x = x
    npcPos[i].z = w.z
  })
  const faceIdx = i + 2
  const spec = FACE_SPECS[faceIdx % FACE_SPECS.length]
  return (
    <group ref={g}>
      {/* Legs + Shoes */}
      <group ref={lL} position={[-0.11, 0.86, 0]}>
        <mesh position={[0, -0.4, 0]} material={a.pants}><cylinderGeometry args={[0.075, 0.065, 0.78, 12]} /></mesh>
        <mesh position={[0, -0.81, 0.04]} material={a.shoes}><boxGeometry args={[0.14, 0.09, 0.24]} /></mesh>
      </group>
      <group ref={lR} position={[0.11, 0.86, 0]}>
        <mesh position={[0, -0.4, 0]} material={a.pants}><cylinderGeometry args={[0.075, 0.065, 0.78, 12]} /></mesh>
        <mesh position={[0, -0.81, 0.04]} material={a.shoes}><boxGeometry args={[0.14, 0.09, 0.24]} /></mesh>
      </group>
      {/* Torso */}
      <mesh position={[0, 1.18, 0]}><boxGeometry args={[0.42, 0.62, 0.23]} /><meshStandardMaterial color={w.shirt} roughness={0.75} /></mesh>
      {/* Arms + Hands */}
      <group ref={aL} position={[-0.27, 1.42, 0]}>
        <mesh position={[0, -0.27, 0]}><cylinderGeometry args={[0.048, 0.042, 0.54, 10]} /><meshStandardMaterial color={w.shirt} roughness={0.75} /></mesh>
        <mesh position={[0, -0.56, 0]}><sphereGeometry args={[0.046, 10, 8]} /><meshStandardMaterial color={spec.skin} roughness={0.65} /></mesh>
      </group>
      <group ref={aR} position={[0.27, 1.42, 0]}>
        <mesh position={[0, -0.27, 0]}><cylinderGeometry args={[0.048, 0.042, 0.54, 10]} /><meshStandardMaterial color={w.shirt} roughness={0.75} /></mesh>
        <mesh position={[0, -0.56, 0]}><sphereGeometry args={[0.046, 10, 8]} /><meshStandardMaterial color={spec.skin} roughness={0.65} /></mesh>
      </group>
      {/* Real Human Head */}
      <group position={[0, 1.72, 0]}>
        <HumanHead
          faceIdx={faceIdx}
          hairColor={w.hair}
          hasGlasses={i % 2 === 1}
          hasHeadphones={false}
          hasBun={i % 3 === 0}
        />
      </group>
      {/* EPAM Cyan Lanyard & ID Badge */}
      <mesh position={[0, 1.32, 0.12]} material={a.cyan} geometry={a.boxGeo} scale={[0.03, 0.36, 0.01]} />
      <mesh position={[0, 1.13, 0.125]} material={a.white} geometry={a.boxGeo} scale={[0.11, 0.15, 0.01]} />
    </group>
  )
}

export function GreenMascot3D({ x, y = 0, z, ry = 0, scale = 1 }: { x: number; y?: number; z: number; ry?: number; scale?: number }) {
  const a = A()
  const root = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (root.current) {
      root.current.position.y = y + Math.abs(Math.sin(t * 2.6)) * 0.05 * scale
      root.current.rotation.y = ry + Math.sin(t * 1.3) * 0.12
    }
    if (armR.current) {
      armR.current.rotation.z = -0.35 + Math.sin(t * 4.5) * 0.18
    }
  })
  return (
    <group ref={root} position={[x, y, z]} rotation={[0, ry, 0]} scale={[scale, scale, scale]}>
      {/* Legs */}
      <mesh position={[-0.18, 0.24, 0]} material={a.black}><cylinderGeometry args={[0.05, 0.05, 0.34, 10]} /></mesh>
      <mesh position={[0.18, 0.24, 0]} material={a.black}><cylinderGeometry args={[0.05, 0.05, 0.34, 10]} /></mesh>
      {/* Chunky white sneakers */}
      <mesh position={[-0.18, 0.07, 0.06]} material={a.shoes}><boxGeometry args={[0.19, 0.14, 0.34]} /></mesh>
      <mesh position={[0.18, 0.07, 0.06]} material={a.shoes}><boxGeometry args={[0.19, 0.14, 0.34]} /></mesh>
      <mesh position={[-0.18, 0.015, 0.06]} material={a.black}><boxGeometry args={[0.2, 0.03, 0.35]} /></mesh>
      <mesh position={[0.18, 0.015, 0.06]} material={a.black}><boxGeometry args={[0.2, 0.03, 0.35]} /></mesh>

      {/* Mint-green body */}
      <mesh position={[0, 0.56, 0]}>
        <boxGeometry args={[0.52, 0.34, 0.34]} />
        <meshStandardMaterial color="#98f294" roughness={0.6} />
      </mesh>
      {/* Black lanyard + <> white badge */}
      <mesh position={[0, 0.58, 0.175]} material={a.black}><boxGeometry args={[0.04, 0.28, 0.01]} /></mesh>
      <mesh position={[0, 0.48, 0.185]} material={a.white}><boxGeometry args={[0.16, 0.18, 0.015]} /></mesh>
      <mesh position={[0, 0.48, 0.195]} material={a.cyan}><boxGeometry args={[0.08, 0.04, 0.01]} /></mesh>

      {/* Mint-green head block + painted goofy face */}
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.68, 0.64, 0.44]} />
        <meshStandardMaterial color="#98f294" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.0, 0.224]} material={a.greenMascotFace}>
        <planeGeometry args={[0.64, 0.6]} />
      </mesh>

      {/* Spiky hair tufts */}
      <mesh position={[-0.14, 1.38, 0]} rotation={[0, 0, 0.25]}>
        <coneGeometry args={[0.1, 0.22, 8]} />
        <meshStandardMaterial color="#98f294" roughness={0.6} />
      </mesh>
      <mesh position={[0.05, 1.41, 0]} rotation={[0, 0, -0.15]}>
        <coneGeometry args={[0.12, 0.28, 8]} />
        <meshStandardMaterial color="#98f294" roughness={0.6} />
      </mesh>

      {/* Floating < and > dark code brackets */}
      <group position={[-0.44, 1.02, 0]} rotation={[0, 0, 0.15]}>
        <mesh position={[0, 0.06, 0]} rotation={[0, 0, -0.7]} material={a.black}><boxGeometry args={[0.05, 0.18, 0.06]} /></mesh>
        <mesh position={[0, -0.06, 0]} rotation={[0, 0, 0.7]} material={a.black}><boxGeometry args={[0.05, 0.18, 0.06]} /></mesh>
      </group>
      <group position={[0.44, 1.02, 0]} rotation={[0, 0, -0.15]}>
        <mesh position={[0, 0.06, 0]} rotation={[0, 0, 0.7]} material={a.black}><boxGeometry args={[0.05, 0.18, 0.06]} /></mesh>
        <mesh position={[0, -0.06, 0]} rotation={[0, 0, -0.7]} material={a.black}><boxGeometry args={[0.05, 0.18, 0.06]} /></mesh>
      </group>

      {/* Left arm holding coffee cup */}
      <group position={[-0.34, 0.64, 0.06]} rotation={[0, 0, 0.3]}>
        <mesh position={[-0.1, -0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={a.black}><cylinderGeometry args={[0.04, 0.04, 0.28, 8]} /></mesh>
        <mesh position={[-0.25, -0.04, 0]} material={a.white}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
        <mesh position={[-0.25, 0.08, 0]} material={a.white}><cylinderGeometry args={[0.065, 0.05, 0.16, 12]} /></mesh>
        <mesh position={[-0.25, 0.17, 0]} material={a.black}><cylinderGeometry args={[0.072, 0.072, 0.03, 12]} /></mesh>
      </group>

      {/* Right waving/pointing arm */}
      <group ref={armR} position={[0.34, 0.64, 0.06]} rotation={[0, 0, -0.35]}>
        <mesh position={[0.12, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} material={a.black}><cylinderGeometry args={[0.04, 0.04, 0.3, 8]} /></mesh>
        <mesh position={[0.28, 0.05, 0]} material={a.white}><sphereGeometry args={[0.075, 10, 8]} /></mesh>
        <mesh position={[0.38, 0.05, 0]} rotation={[0, 0, Math.PI / 2]} material={a.white}><cylinderGeometry args={[0.025, 0.025, 0.14, 8]} /></mesh>
      </group>
    </group>
  )
}
