import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CELL, COLS, DOOR_ORDER, ROWS, WALL_H, cellCenter, doorCells, floorCells, isWindow, props, tile, wallCells, zoneOf, type Prop } from '../game/layout.ts'
import { useGame } from '../game/store.ts'
import { assets, canvasTex, numberTexture, logoTexture, plaqueTexture } from './assets.ts'
import { Decor } from './Decor.tsx'
import { GreenMascot3D, Person, Walker } from './Characters.tsx'
import { WALKERS } from '../game/interact.ts'

const A = () => assets()
const NB: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const hasFloorNeighbor = (c: number, r: number) => NB.some(([dc, dr]) => tile(c + dc, r + dr) !== '#')
const neighborZone = (c: number, r: number) => {
  for (const [dc, dr] of NB) { const z = zoneOf(c + dc, r + dr); if (z !== '#' && z !== '.') return z }
  return '.'
}

function wallMat(c: number, r: number) {
  const a = A()
  switch (neighborZone(c, r)) {
    case 'g': return a.violetWall
    case 'k': return a.cream
    case 'm': return a.wallWood
    case 'o': return (c + r) % 3 === 0 ? a.wallNavy : a.wallLight
    case 'f': return a.wallNavy
    case 'r': return a.concrete
    default: return a.wallConcrete
  }
}

function floorMat(z: string) {
  const a = A()
  if (z === 'T') return a.trapPlate
  if (z === 'r' || z === 'f') return a.blueCarpet
  if (z === 'g') return a.taupe
  if (z === 'k' || z === '.') return a.concrete
  return a.greyCarpet
}

function Floors() {
  return (
    <>
      {floorCells.map(([c, r, z]) => {
        const [x, zz] = cellCenter(c, r)
        return (
          <mesh key={`${c},${r}`} position={[x, z === 'T' ? 0.008 : 0, zz]} rotation={[-Math.PI / 2, 0, 0]} material={floorMat(z)}>
            <planeGeometry args={[CELL, CELL]} />
          </mesh>
        )
      })}
      <mesh position={[56, 0.014, 12.5]} rotation={[-Math.PI / 2, 0, 0]} material={A().purpleRug}><planeGeometry args={[11, 5.6]} /></mesh>
      <mesh position={[98, 0.014, 64]} rotation={[-Math.PI / 2, 0, 0]} material={A().blueCarpet}><planeGeometry args={[30, 12]} /></mesh>
      <mesh position={[26, 0.014, 60.5]} rotation={[-Math.PI / 2, 0, 0]} material={A().blueCarpet}><planeGeometry args={[40, 14]} /></mesh>
    </>
  )
}

function Walls() {
  const a = A()
  const broken = useGame((s) => s.brokenWindow)
  return (
    <>
      {wallCells.map(([c, r]) => {
        if (!hasFloorNeighbor(c, r)) return null
        const [x, z] = cellCenter(c, r)
        if (isWindow(c, r)) {
          if (broken === `${c},${r}`) return null
          const alongX = r === 0 || r === ROWS - 1
          return (
            <group key={`${c},${r}`} position={[x, WALL_H / 2, z]} rotation={[0, alongX ? 0 : Math.PI / 2, 0]}>
              <mesh material={a.glass} scale={[CELL, WALL_H, 0.06]} geometry={a.boxGeo} />
              <mesh material={a.frame} position={[0, -WALL_H / 2 + 0.06, 0]} scale={[CELL, 0.12, 0.25]} geometry={a.boxGeo} />
              <mesh material={a.frame} position={[0, WALL_H / 2 - 0.06, 0]} scale={[CELL, 0.12, 0.25]} geometry={a.boxGeo} />
              <mesh material={a.frame} scale={[0.08, WALL_H, 0.2]} geometry={a.boxGeo} />
            </group>
          )
        }
        return <mesh key={`${c},${r}`} position={[x, WALL_H / 2, z]} scale={[CELL, WALL_H, CELL]} material={wallMat(c, r)} geometry={a.boxGeo} />
      })}
    </>
  )
}

type Strip = { x: number; y: number; z: number; sx: number; sy: number; sz: number }

function Ceiling() {
  const a = A()
  const ref = useRef<THREE.InstancedMesh>(null)
  const refViolet = useRef<THREE.InstancedMesh>(null)
  const { white, violet, rings, baffles } = useMemo(() => {
    const white: Strip[] = []
    const violet: Strip[] = []
    const rings: [number, number][] = []
    const baffles: [number, number][] = []
    floorCells.forEach(([c, r, z]) => {
      const [x, zz] = cellCenter(c, r)
      const y = WALL_H - 0.04
      if (z === 'r' || z === 'f' || z === '.' || z === 'T') {
        white.push({ x, y, z: zz - 1.2, sx: 4, sy: 0.05, sz: 0.1 }, { x, y, z: zz + 1.2, sx: 4, sy: 0.05, sz: 0.1 })
        white.push({ x: x - 1.2, y, z: zz, sx: 0.1, sy: 0.05, sz: 4 }, { x: x + 1.2, y, z: zz, sx: 0.1, sy: 0.05, sz: 4 })
      } else if (z === 'o') {
        white.push({ x, y: WALL_H - 0.5, z: zz - 1, sx: 3.4, sy: 0.07, sz: 0.07 }, { x, y: WALL_H - 0.5, z: zz + 1, sx: 3.4, sy: 0.07, sz: 0.07 })
      } else if (z === 'g') {
        if (tile(c, r - 1) === '#') violet.push({ x, y: WALL_H - 0.12, z: zz - 1.85, sx: 4, sy: 0.1, sz: 0.2 })
        if (tile(c, r + 1) === '#') violet.push({ x, y: WALL_H - 0.12, z: zz + 1.85, sx: 4, sy: 0.1, sz: 0.2 })
        if (tile(c - 1, r) === '#') violet.push({ x: x - 1.85, y: WALL_H - 0.12, z: zz, sx: 0.2, sy: 0.1, sz: 4 })
        if (tile(c + 1, r) === '#') violet.push({ x: x + 1.85, y: WALL_H - 0.12, z: zz, sx: 0.2, sy: 0.1, sz: 4 })
      } else if (z === 'k') {
        if ((c + r) % 2 === 0) rings.push([x, zz])
      } else if (z === 'm') {
        if (c % 2 === 0) baffles.push([x, zz])
      }
    })
    return { white, violet, rings, baffles }
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const quat = new THREE.Quaternion()
    const scl = new THREE.Vector3()
    const fill = (mesh: THREE.InstancedMesh | null, list: Strip[]) => {
      if (!mesh) return
      list.forEach((s, i) => {
        m.compose(pos.set(s.x, s.y, s.z), quat, scl.set(s.sx, s.sy, s.sz))
        mesh.setMatrixAt(i, m)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    fill(ref.current, white)
    fill(refViolet.current, violet)
  }, [white, violet])
  return (
    <>
      <mesh position={[(COLS * CELL) / 2, WALL_H, (ROWS * CELL) / 2]} rotation={[Math.PI / 2, 0, 0]} material={a.ceiling}>
        <planeGeometry args={[COLS * CELL, ROWS * CELL]} />
      </mesh>
      {floorCells.map(([c, r, z]) => {
        if (z !== 'g' && z !== 'o' && z !== 'k' && z !== 'm') return null
        const [x, zz] = cellCenter(c, r)
        return (
          <mesh key={`ce${c},${r}`} position={[x, WALL_H - 0.01, zz]} rotation={[Math.PI / 2, 0, 0]} material={z === 'g' ? a.ceilViolet : a.ceilGrey}>
            <planeGeometry args={[CELL, CELL]} />
          </mesh>
        )
      })}
      <instancedMesh ref={ref} args={[a.boxGeo, a.led, white.length]} frustumCulled={false} />
      <instancedMesh ref={refViolet} args={[a.boxGeo, a.violetLed, violet.length]} frustumCulled={false} />
      {rings.map(([x, z], i) => (
        <mesh key={`ring${i}`} position={[x, WALL_H - 0.5 - (i % 3) * 0.15, z]} rotation={[Math.PI / 2, 0, 0]} material={a.led}>
          <torusGeometry args={[0.55 + (i % 3) * 0.12, 0.025, 8, 40]} />
        </mesh>
      ))}
      {baffles.flatMap(([x, z], i) => [-1.4, -0.7, 0, 0.7, 1.4].map((o, j) => (
        <mesh key={`bf${i}-${j}`} position={[x, WALL_H - 0.35, z + o]} scale={[3.6, 0.5, 0.12]} material={j % 2 ? a.baffle : a.ceilGrey} geometry={a.boxGeo} />
      )))}
      {[0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1].map((j) => (
        <mesh key={`dm${i}-${j}`} position={[8 + i * 2.1, WALL_H - 0.05, 6 + j * 3.2 + (i % 2) * 0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.62, 28]} />
          <meshStandardMaterial color="#b8d0ff" metalness={1} roughness={0.06} />
        </mesh>
      )))}
      <mesh position={[98, WALL_H - 0.25, 60]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 44, 8]} /><meshStandardMaterial color="#b3262f" /></mesh>
      <mesh position={[26, WALL_H - 0.25, 62]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 50, 8]} /><meshStandardMaterial color="#b3262f" /></mesh>
    </>
  )
}

function Lights() {
  const spots: [number, number, string][] = [
    [14, 8, '#fff6ea'], [44, 34, '#9a96ff'], [34, 30, '#9a96ff'], [52, 12, '#fff2dc'], [70, 12, '#fff2dc'],
    [94, 36, '#fff6ea'], [100, 64, '#f2f6ff'], [82, 64, '#f2f6ff'], [30, 60, '#f2f6ff'], [14, 62, '#f2f6ff'],
    [8, 24, '#8ec8ff'], [36, 66, '#f2f6ff'],
  ]
  return (
    <>
      <ambientLight intensity={0.75} />
      <hemisphereLight args={['#dbe7ff', '#6c6f78', 0.85]} />
      {spots.map(([x, z, col]) => (
        <pointLight key={`${x},${z}`} position={[x, 3, z]} intensity={25} distance={24} decay={1.6} color={col} />
      ))}
    </>
  )
}

function Door({ id }: { id: string }) {
  const a = A()
  const [c, r] = doorCells[id]
  const [x, z] = cellCenter(c, r)
  const g = useRef<THREE.Group>(null)
  const light = useRef<THREE.Mesh>(null)
  const readerLed = useRef<THREE.Mesh>(null)
  const open = useRef(0)
  const numTex = useMemo(() => numberTexture(id), [id])
  useFrame((_, dt) => {
    const s = useGame.getState()
    const isOpen = s.openDoors.includes(id) || s.phase === 'ejecting'
    open.current += ((isOpen ? 1 : 0) - open.current) * Math.min(1, dt * 4)
    if (g.current) g.current.position.y = open.current * (WALL_H - 0.2)
    const active = DOOR_ORDER[s.doorIdx] === id
    const statusCol = isOpen ? '#27d46a' : active ? '#ffb020' : '#39c2d7'
    if (light.current) (light.current.material as THREE.MeshBasicMaterial).color.set(statusCol)
    if (readerLed.current) (readerLed.current.material as THREE.MeshBasicMaterial).color.set(statusCol)
  })
  return (
    <group position={[x, 0, z]} rotation={[0, tile(c + 1, r) === '#' ? Math.PI / 2 : 0, 0]}>
      <group ref={g}>
        <mesh position={[0, 1.55, 0]} scale={[0.1, 3.1, CELL - 0.1]} material={a.glass} geometry={a.boxGeo} />
        <mesh position={[0, 1.55, 0]} scale={[0.14, 3.1, 0.12]} material={a.frame} geometry={a.boxGeo} />
        <mesh position={[0, 0.05, 0]} scale={[0.16, 0.1, CELL]} material={a.frame} geometry={a.boxGeo} />
      </group>
      <mesh position={[0, 3.28, 0]} scale={[0.25, 0.14, CELL - 0.2]} material={a.frame} geometry={a.boxGeo} />
      <mesh ref={light} position={[-0.14, 3.28, 0]} scale={[0.04, 0.08, CELL - 0.6]}>
        <boxGeometry />
        <meshBasicMaterial color="#39c2d7" toneMapped={false} />
      </mesh>
      <mesh position={[-0.2, 2.86, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.25, 0.42]} />
        <meshBasicMaterial map={numTex} toneMapped={false} />
      </mesh>
      <mesh position={[0.2, 2.86, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.25, 0.42]} />
        <meshBasicMaterial map={numTex} toneMapped={false} />
      </mesh>
      {/* EPAM RFID Badge Reader Pedestal */}
      <group position={[-0.26, 1.15, CELL / 2 - 0.36]}>
        <mesh scale={[0.08, 0.36, 0.24]} material={a.frame} geometry={a.boxGeo} />
        <mesh position={[-0.045, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={a.rfidPad}>
          <planeGeometry args={[0.2, 0.3]} />
        </mesh>
        <mesh ref={readerLed} position={[-0.046, 0.15, 0]} scale={[0.02, 0.03, 0.16]}>
          <boxGeometry />
          <meshBasicMaterial color="#39c2d7" toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

function Box({ p, s, m }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material }) {
  return <mesh position={p} scale={s} material={m} geometry={A().boxGeo} />
}

function EpamChevron3D({ x, y, z, scale = 1 }: { x: number; y: number; z: number; scale?: number }) {
  const a = A()
  return (
    <group position={[x, y, z]} scale={[scale, scale, scale]}>
      {/* Left '<' */}
      <mesh position={[-0.95, 0.12, 0]} rotation={[0, 0, -0.7]} material={a.cyan} geometry={a.boxGeo} scale={[0.07, 0.3, 0.08]} />
      <mesh position={[-0.95, -0.12, 0]} rotation={[0, 0, 0.7]} material={a.cyan} geometry={a.boxGeo} scale={[0.07, 0.3, 0.08]} />
      {/* Right '>' */}
      <mesh position={[0.95, 0.12, 0]} rotation={[0, 0, 0.7]} material={a.cyan} geometry={a.boxGeo} scale={[0.07, 0.3, 0.08]} />
      <mesh position={[0.95, -0.12, 0]} rotation={[0, 0, -0.7]} material={a.cyan} geometry={a.boxGeo} scale={[0.07, 0.3, 0.08]} />
    </group>
  )
}

function PingPongTable({ x, z }: { x: number; z: number }) {
  const a = A()
  const ball = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ball.current) return
    const t = clock.elapsedTime * 3.6
    ball.current.position.set(Math.sin(t) * 1.12, 0.85 + Math.abs(Math.cos(t * 2)) * 0.28, Math.cos(t * 0.7) * 0.42)
  })
  return (
    <group position={[x, 0, z]}>
      {[-1.15, 1.15].flatMap((lx) => [-0.6, 0.6].map((lz) => (
        <mesh key={`${lx},${lz}`} position={[lx, 0.38, lz]} material={a.steel} geometry={a.boxGeo} scale={[0.07, 0.76, 0.07]} />
      )))}
      <mesh position={[0, 0.78, 0]} material={a.pingPongTop} geometry={a.boxGeo} scale={[2.74, 0.05, 1.52]} />
      <mesh position={[0, 0.86, 0]} material={a.white} geometry={a.boxGeo} scale={[0.02, 0.14, 1.56]} />
      <mesh position={[0, 0.86, -0.78]} material={a.black} geometry={a.boxGeo} scale={[0.05, 0.16, 0.05]} />
      <mesh position={[0, 0.86, 0.78]} material={a.black} geometry={a.boxGeo} scale={[0.05, 0.16, 0.05]} />
      <mesh position={[-1.1, 0.82, 0.45]} rotation={[0, 0.4, 0]} material={a.pink} geometry={a.boxGeo} scale={[0.24, 0.02, 0.16]} />
      <mesh position={[1.1, 0.82, -0.45]} rotation={[0, -0.3, 0]} material={a.cyanMatte} geometry={a.boxGeo} scale={[0.24, 0.02, 0.16]} />
      <mesh ref={ball} position={[0, 0.95, 0]} material={a.white}>
        <sphereGeometry args={[0.036, 12, 10]} />
      </mesh>
    </group>
  )
}

function TelescopeKiosk({ x, z }: { x: number; z: number }) {
  const a = A()
  const star = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (star.current) {
      star.current.rotation.y = clock.elapsedTime * 1.4
      star.current.position.y = 2.08 + Math.sin(clock.elapsedTime * 2.5) * 0.04
    }
  })
  return (
    <group position={[x, 0, z]} rotation={[0, 0.45, 0]}>
      <mesh position={[0, 0.06, 0]} material={a.black} geometry={a.boxGeo} scale={[0.72, 0.12, 0.56]} />
      <mesh position={[0, 0.68, -0.05]} material={a.steel} geometry={a.boxGeo} scale={[0.24, 1.15, 0.18]} />
      <group position={[0, 1.38, 0.04]} rotation={[-0.25, 0, 0]}>
        <mesh material={a.frame} geometry={a.boxGeo} scale={[0.68, 0.96, 0.06]} />
        <mesh position={[0, 0, 0.034]} material={a.telescopeScreen}>
          <planeGeometry args={[0.6, 0.88]} />
        </mesh>
      </group>
      <mesh ref={star} position={[0, 2.08, 0.04]} material={a.cyan}>
        <octahedronGeometry args={[0.11, 0]} />
      </mesh>
    </group>
  )
}

function OfficeFridge({ x, z }: { x: number; z: number }) {
  const a = A()
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.05, 0]} material={a.steel} geometry={a.boxGeo} scale={[1.05, 2.1, 0.9]} />
      <mesh position={[0, 1.05, 0.455]} material={a.fridgeDoor}>
        <planeGeometry args={[1.0, 2.04]} />
      </mesh>
      <mesh position={[0.38, 1.6, 0.49]} material={a.frame} geometry={a.boxGeo} scale={[0.04, 0.42, 0.05]} />
      <mesh position={[0.38, 0.95, 0.49]} material={a.frame} geometry={a.boxGeo} scale={[0.04, 0.52, 0.05]} />
    </group>
  )
}

function WaterCooler({ x, z }: { x: number; z: number }) {
  const a = A()
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.52, 0]} material={a.white} geometry={a.boxGeo} scale={[0.42, 1.04, 0.42]} />
      <mesh position={[0, 0.78, 0.22]} material={a.black} geometry={a.boxGeo} scale={[0.34, 0.24, 0.03]} />
      <mesh position={[-0.08, 0.8, 0.25]} material={a.blue} geometry={a.boxGeo} scale={[0.04, 0.06, 0.04]} />
      <mesh position={[0.08, 0.8, 0.25]} material={a.pink} geometry={a.boxGeo} scale={[0.04, 0.06, 0.04]} />
      <mesh position={[0, 1.32, 0]} material={a.waterJug}>
        <cylinderGeometry args={[0.17, 0.17, 0.56, 16]} />
      </mesh>
    </group>
  )
}

function Coffee({ x, z }: { x: number; z: number }) {
  const a = A()
  const p1 = useRef<THREE.Mesh>(null)
  const p2 = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (p1.current) {
      const f = (t * 0.6) % 1
      p1.current.position.set(0.45, 0.2 + f * 0.45, 0.05)
      p1.current.scale.setScalar(0.5 + f * 0.8)
    }
    if (p2.current) {
      const f = (t * 0.6 + 0.5) % 1
      p2.current.position.set(0.48, 0.2 + f * 0.45, 0.05)
      p2.current.scale.setScalar(0.5 + f * 0.8)
    }
  })
  return (
    <group position={[x, 1.1, z]}>
      <mesh position={[0, 0.34, 0]} scale={[0.58, 0.68, 0.44]} material={a.black} geometry={a.boxGeo} />
      <mesh position={[0, 0.52, 0.23]} scale={[0.42, 0.14, 0.02]} material={a.cyan} geometry={a.boxGeo} />
      <mesh position={[0, 0.05, 0.28]} scale={[0.18, 0.12, 0.16]} material={a.white} geometry={a.boxGeo} />
      <mesh position={[0.45, 0.06, 0.05]} material={a.cyanMatte}><cylinderGeometry args={[0.06, 0.05, 0.12, 12]} /></mesh>
      <mesh position={[0.62, 0.06, 0.05]} material={a.white}><cylinderGeometry args={[0.06, 0.05, 0.12, 12]} /></mesh>
      {/* Rising 3D steam puffs */}
      <mesh ref={p1} position={[0.45, 0.28, 0.05]} material={a.white}><sphereGeometry args={[0.035, 8, 8]} /></mesh>
      <mesh ref={p2} position={[0.48, 0.4, 0.05]} material={a.white}><sphereGeometry args={[0.03, 8, 8]} /></mesh>
      {/* Croissant plate */}
      <mesh position={[1.15, 0.02, 0.1]} material={a.white}><cylinderGeometry args={[0.24, 0.2, 0.025, 16]} /></mesh>
      <mesh position={[1.1, 0.06, 0.08]} rotation={[0.2, 0.4, 0]} material={a.pastry}><torusGeometry args={[0.06, 0.028, 8, 12, Math.PI * 1.2]} /></mesh>
      <mesh position={[1.22, 0.06, 0.12]} rotation={[0.2, -0.5, 0]} material={a.pastry}><torusGeometry args={[0.06, 0.028, 8, 12, Math.PI * 1.2]} /></mesh>
    </group>
  )
}

function Tv({ x, z }: { x: number; z: number }) {
  const canvas = useMemo(() => { const c = document.createElement('canvas'); c.width = 512; c.height = 288; return c }, [])
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t }, [canvas])
  const last = useRef(-1)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (t - last.current < 0.07) return
    last.current = t
    const g = canvas.getContext('2d')!
    const ch = useGame.getState().tv
    g.fillStyle = '#05060a'
    g.fillRect(0, 0, 512, 288)
    if (ch === 0) {
      g.fillStyle = '#c0222e'
      g.beginPath(); g.arc(24, 264, 5, 0, 7); g.fill()
    } else if (ch === 1) {
      const gr = g.createLinearGradient(0, 0, 512, 288)
      gr.addColorStop(0, '#0f255c'); gr.addColorStop(1, '#3b2478')
      g.fillStyle = gr; g.fillRect(0, 0, 512, 288)
      const px = (Math.sin(t * 0.9) * 0.5 + 0.5) * 320 + 96
      const py = (Math.sin(t * 1.2) * 0.5 + 0.5) * 200 + 44
      g.fillStyle = '#39c2d7'; g.font = 'bold 48px Arial'; g.textAlign = 'center'
      g.fillText('<epam>', px, py)
      g.textAlign = 'left'
    } else if (ch === 2) {
      g.fillStyle = '#14123a'; g.fillRect(0, 0, 512, 288)
      const active = Math.floor(t * 1.6) % 4
      g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'
      const cols = ['#6fb7ff', '#ff7ad9', '#6ff2a6', '#ff6b6b']
      for (let k = 0; k < 4; k++) {
        const cx = 70 + k * 124, cy = 144
        g.strokeStyle = cols[k]; g.globalAlpha = k === active ? 1 : 0.3
        g.beginPath()
        if (k === 0) { g.moveTo(cx - 34, cy - 34); g.lineTo(cx + 34, cy + 34); g.moveTo(cx + 34, cy - 34); g.lineTo(cx - 34, cy + 34) }
        else if (k === 1) g.rect(cx - 34, cy - 34, 68, 68)
        else if (k === 2) { g.moveTo(cx, cy - 40); g.lineTo(cx + 40, cy + 32); g.lineTo(cx - 40, cy + 32); g.closePath() }
        else g.arc(cx, cy, 36, 0, Math.PI * 2)
        g.stroke()
      }
      g.globalAlpha = 1
    } else if (ch === 3) {
      g.fillStyle = '#021208'; g.fillRect(0, 0, 512, 288)
      g.font = '18px monospace'
      const chars = '<>/{}01'
      for (let c = 0; c < 32; c++) for (let r = 0; r < 16; r++) {
        const y = (r * 18 + t * (40 + (c % 5) * 14)) % 288
        g.fillStyle = `rgba(60,255,120,${0.15 + ((r + c) % 5) * 0.15})`
        g.fillText(chars[(c * 3 + r + Math.floor(t * 3)) % 7], c * 16, y)
      }
      g.fillStyle = '#e8fff0'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.fillText('<epam>', 256, 160); g.textAlign = 'left'
    } else if (ch === 4) {
      g.fillStyle = '#141724'; g.fillRect(0, 0, 512, 288)
      for (let i = 0; i < 6; i++) {
        const gx = 24 + (i % 3) * 158, gy = 30 + Math.floor(i / 3) * 100
        g.fillStyle = '#23293e'; g.fillRect(gx, gy, 146, 86)
        g.fillStyle = i === 1 ? '#39c2d7' : '#64748b'
        g.beginPath(); g.arc(gx + 73, gy + 42, 20, 0, Math.PI * 2); g.fill()
      }
      g.fillStyle = '#ef4444'; g.fillRect(126, 236, 260, 34)
      g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.textAlign = 'center'
      g.fillText('YOU ARE ON MUTE', 256, 259); g.textAlign = 'left'
    } else {
      g.fillStyle = '#091426'; g.fillRect(0, 0, 512, 288)
      g.fillStyle = '#39c2d7'; g.font = 'bold 30px Arial'; g.fillText('★ TELESCOPE', 24, 54)
      g.fillStyle = '#ffd43b'; g.font = 'bold 56px Arial'; g.fillText('+99 KUDOS', 24, 152)
      g.fillStyle = '#4ade80'; g.font = 'bold 22px monospace'; g.fillText('PROD STATUS: NO FRI DEPLOY', 24, 232)
    }
    tex.needsUpdate = true
  })
  const a = A()
  return (
    <group>
      <mesh position={[x, 1.95, z + 0.05]} scale={[2.7, 1.55, 0.07]} material={a.black} geometry={a.boxGeo} />
      <mesh position={[x, 1.95, z + 0.09]}><planeGeometry args={[2.56, 1.42]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <pointLight position={[x, 1.8, z + 1.4]} intensity={6} distance={7} color="#7a8cff" />
      <mesh position={[x, 0.95, z + 0.22]} scale={[2.6, 0.06, 0.38]} material={a.violetWall} geometry={a.boxGeo} />
      <mesh position={[x + 0.4, 1.03, z + 0.24]} scale={[0.55, 0.09, 0.28]} material={a.white} geometry={a.boxGeo} />
      <mesh position={[x - 0.45, 1.0, z + 0.26]} scale={[0.16, 0.04, 0.1]} material={a.black} geometry={a.boxGeo} />
      <mesh position={[x - 0.7, 1.0, z + 0.26]} scale={[0.16, 0.04, 0.1]} material={a.black} geometry={a.boxGeo} />
    </group>
  )
}

function FinishDesk({ x, z }: { x: number; z: number }) {
  const a = A()
  const canvas = useMemo(() => { const c = document.createElement('canvas'); c.width = 512; c.height = 320; return c }, [])
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t }, [canvas])
  const keys = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96
    const g = c.getContext('2d')!
    g.fillStyle = '#1b1d24'; g.fillRect(0, 0, 256, 96)
    g.fillStyle = '#e9ebf0'
    for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) g.fillRect(8 + k * 17.2, 8 + r * 20.5, 14.5, 17)
    g.fillRect(60, 90 - 22, 130, 15)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [])
  const plate = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64
    const g = c.getContext('2d')!
    g.fillStyle = '#39c2d7'; g.fillRect(0, 0, 256, 64)
    g.fillStyle = '#06222a'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.fillText('NEW EPAM EMPLOYEE', 128, 40)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [])
  const last = useRef(-1)
  const confetti = useRef<THREE.Points>(null)
  const conf = useMemo(() => {
    const n = 90
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3)
    const palette = ['#39c2d7', '#e8d84a', '#d6456b', '#2f8f4e', '#8a5bd6', '#f08a2c'].map((c) => new THREE.Color(c))
    for (let i = 0; i < n; i++) {
      pos.set([6 + Math.random() * 8, Math.random() * 3.4, 20.5 + Math.random() * 7], i * 3)
      const c = palette[i % palette.length]
      col.set([c.r, c.g, c.b], i * 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return geo
  }, [])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const won = useGame.getState().phase === 'victory'
    if (confetti.current) {
      confetti.current.visible = won
      if (won) {
        const p = conf.getAttribute('position') as THREE.BufferAttribute
        for (let i = 0; i < p.count; i++) {
          let y = p.getY(i) - dt * (0.7 + (i % 5) * 0.15)
          if (y < 0) y = 3.4
          p.setY(i, y)
          p.setX(i, p.getX(i) + Math.sin(t * 2 + i) * dt * 0.3)
        }
        p.needsUpdate = true
      }
    }
    if (t - last.current < 0.1) return
    last.current = t
    const g = canvas.getContext('2d')!
    const gr = g.createLinearGradient(0, 0, 512, 320)
    gr.addColorStop(0, '#0f2a6e'); gr.addColorStop(1, '#5a2aa8')
    g.fillStyle = gr; g.fillRect(0, 0, 512, 320)
    g.fillStyle = '#39c2d7'; g.font = 'bold 54px Arial'; g.textAlign = 'center'
    g.fillText('<epam>', 256, 110)
    g.fillStyle = '#fff'; g.font = 'bold 34px Arial'
    g.fillText(won ? 'Welcome aboard!' : 'Login: new.hire', 256, 185)
    g.fillStyle = '#39c2d7'; g.font = 'bold 24px monospace'
    g.fillText(won ? 'UPSA: ALLOCATED' : 'Waiting...', 256, 240)
    g.textAlign = 'left'
    tex.needsUpdate = true
  })
  return (
    <group>
      <Box p={[x, 0.75, z]} s={[2.1, 0.06, 1.0]} m={a.wallWood} />
      <Box p={[x - 0.95, 0.37, z]} s={[0.06, 0.74, 0.9]} m={a.black} />
      <Box p={[x + 0.95, 0.37, z]} s={[0.06, 0.74, 0.9]} m={a.black} />
      <Box p={[x, 0.45, z + 0.46]} s={[2.1, 0.7, 0.04]} m={a.white} />
      <mesh position={[x, 0.45, z + 0.49]}><planeGeometry args={[0.9, 0.22]} /><meshBasicMaterial map={plate} toneMapped={false} /></mesh>
      <Box p={[x, 1.2, z - 0.22]} s={[1.3, 0.78, 0.05]} m={a.black} />
      <mesh position={[x, 1.2, z - 0.19]}><planeGeometry args={[1.22, 0.7]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <Box p={[x, 0.9, z - 0.22]} s={[0.1, 0.28, 0.08]} m={a.black} />
      <Box p={[x, 0.79, z - 0.2]} s={[0.4, 0.02, 0.28]} m={a.black} />
      <mesh position={[x, 0.795, z + 0.18]}><boxGeometry args={[0.62, 0.025, 0.22]} /><meshStandardMaterial map={keys} /></mesh>
      <Box p={[x + 0.5, 0.795, z + 0.18]} s={[0.08, 0.03, 0.12]} m={a.white} />
      <mesh position={[x - 0.7, 0.84, z + 0.1]} material={a.cyan}><cylinderGeometry args={[0.05, 0.045, 0.1, 12]} /></mesh>
      <GreenMascot3D x={x + 0.82} y={0.78} z={z - 0.18} ry={-0.25} scale={0.32} />
      <Chair x={x + 0.1} z={z + 1.35} ry={Math.PI} m={a.blue} />
      <pointLight position={[x, 2.2, z + 1.5]} intensity={12} distance={8} color="#bfe8ff" />
      <points ref={confetti} geometry={conf} visible={false} frustumCulled={false}>
        <pointsMaterial size={0.1} vertexColors sizeAttenuation toneMapped={false} />
      </points>
    </group>
  )
}

function Chair({ x, z, ry = 0, m }: { x: number; z: number; ry?: number; m?: THREE.Material }) {
  const a = A()
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.45, 0]} material={m ?? a.white}><cylinderGeometry args={[0.24, 0.2, 0.1, 16]} /></mesh>
      <mesh position={[0, 0.75, -0.22]} material={m ?? a.white} scale={[0.5, 0.5, 0.08]} geometry={a.boxGeo} />
      <mesh position={[0, 0.22, 0]} material={a.steel}><cylinderGeometry args={[0.035, 0.035, 0.44, 8]} /></mesh>
      <mesh position={[0, 0.04, 0]} material={a.black} geometry={a.boxGeo} scale={[0.38, 0.04, 0.05]} />
      <mesh position={[0, 0.04, 0]} rotation={[0, Math.PI / 2, 0]} material={a.black} geometry={a.boxGeo} scale={[0.38, 0.04, 0.05]} />
    </group>
  )
}

function PalmTree({ x, z }: { x: number; z: number }) {
  const a = A()
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.3, 0]} material={a.pot}><cylinderGeometry args={[0.38, 0.24, 0.6, 14]} /></mesh>
      <mesh position={[0, 1.15, 0]} material={a.wallWood}><cylinderGeometry args={[0.06, 0.09, 1.5, 8]} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = (i / 6) * Math.PI * 2
        return (
          <group key={i} position={[0, 1.85, 0]} rotation={[0, ang, 0]}>
            <mesh position={[0.45, 0.08, 0]} rotation={[0, 0, -0.35]} material={a.leaf} scale={[0.95, 0.08, 0.28]} geometry={a.boxGeo} />
          </group>
        )
      })}
    </group>
  )
}

function Furniture({ p }: { p: Prop }) {
  const a = A()
  const { x, z } = p
  const idx = p.i ?? 0
  switch (p.k) {
    case 'recdesk':
      return (
        <group>
          <Box p={[x, 0.55, z]} s={[4.2, 1.1, 1.1]} m={a.white} />
          <mesh position={[x, 0.65, z + 0.56]}><planeGeometry args={[1.7, 0.53]} /><primitive object={a.logoWhite} attach="material" /></mesh>
          <EpamChevron3D x={x} y={0.65} z={z + 0.59} scale={0.95} />
          <Box p={[x, 0.2, z]} s={[3.6, 0.4, 1.3]} m={a.blue} />
          <Box p={[x - 1.3, 1.14, z]} s={[0.45, 0.06, 0.28]} m={a.black} />
          <Box p={[x + 1.3, 1.14, z]} s={[0.45, 0.06, 0.28]} m={a.black} />
        </group>
      )
    case 'telescope':
      return <TelescopeKiosk x={x} z={z} />
    case 'pingpong':
      return <PingPongTable x={x} z={z} />
    case 'fridge':
      return <OfficeFridge x={x} z={z} />
    case 'watercooler':
      return <WaterCooler x={x} z={z} />
    case 'sofa':
      return (
        <group>
          <Box p={[x, 0.35, z]} s={[2.2, 0.7, 1.2]} m={a.blue} />
          <Box p={[x, 0.85, z - 0.45]} s={[2.2, 0.6, 0.35]} m={a.blue} />
        </group>
      )
    case 'pouf':
      return <mesh position={[x, 0.22, z]} material={idx % 2 === 0 ? a.white : a.concrete}><cylinderGeometry args={[0.38, 0.38, 0.44, 24]} /></mesh>
    case 'palm':
      return <PalmTree x={x} z={z} />
    case 'plant':
      return <PalmTree x={x} z={z} />
    case 'bean':
      return <mesh position={[x, 0.38, z]} scale={[1, 0.62, 1]} material={a.beanBag}><sphereGeometry args={[0.8, 20, 14]} /></mesh>
    case 'tv':
      return <Tv x={x} z={24} />
    case 'finishdesk':
      return <FinishDesk x={x} z={z} />
    case 'coffee':
      return <Coffee x={x} z={z} />
    case 'table':
      return (
        <group>
          <Box p={[x, 0.74, z]} s={[p.hx * 2, 0.07, p.hz * 2]} m={z < 20 ? a.black : a.white} />
          <mesh position={[x - p.hx * 0.5, 0.37, z]} material={a.white}><cylinderGeometry args={[0.3, 0.45, 0.74, 16]} /></mesh>
          <mesh position={[x + p.hx * 0.5, 0.37, z]} material={a.white}><cylinderGeometry args={[0.3, 0.45, 0.74, 16]} /></mesh>
          {[-0.75, -0.25, 0.25, 0.75].flatMap((f, j) => [-1, 1].map((side) => (
            <Chair key={`${j}${side}`} x={x + f * (p.hx - 0.4)} z={z + side * (p.hz + 0.55)} ry={side > 0 ? Math.PI : 0} m={z < 20 ? a.cream : a.white} />
          )))}
        </group>
      )
    case 'bar':
      return (
        <group>
          <Box p={[x, 0.55, z]} s={[p.hx * 2, 1.1, 1.0]} m={a.wallWood} />
          <Box p={[x, 1.12, z]} s={[p.hx * 2 + 0.1, 0.06, 1.1]} m={a.wallWood} />
          {[-2.4, -1.2, 0, 1.2, 2.4].map((o) => (
            <group key={o} position={[x + o, 0, z + 0.95]}>
              <mesh position={[0, 0.7, 0]} material={a.wallWood}><cylinderGeometry args={[0.18, 0.18, 0.05, 12]} /></mesh>
              <mesh position={[0, 0.35, 0]} material={a.steel}><cylinderGeometry args={[0.03, 0.03, 0.7, 6]} /></mesh>
            </group>
          ))}
        </group>
      )
    case 'armchair':
      return (
        <group position={[x, 0, z]}>
          <mesh position={[0, 0.4, 0]} material={a.pink} scale={[1, 0.8, 1]}><sphereGeometry args={[0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} /></mesh>
          <Box p={[0, 0.15, 0]} s={[0.08, 0.3, 0.08]} m={a.blue} />
        </group>
      )
    case 'pod':
      return (
        <group position={[x, 0, z]}>
          <Box p={[0, 1.4, 0]} s={[2.6, 2.8, 2]} m={a.wallWood} />
          <mesh position={[0, 1.2, z > 40 ? -1.01 : 1.01]} rotation={[0, z > 40 ? Math.PI : 0, 0]} material={a.glass}><planeGeometry args={[2.1, 2.2]} /></mesh>
          <Box p={[0, 2.9, 0]} s={[2.7, 0.08, 2.1]} m={a.black} />
        </group>
      )
    case 'desk':
      return (
        <group position={[x, 0, z]}>
          <Box p={[0, 0.74, 0]} s={[1.9, 0.05, 1.0]} m={a.wallWood} />
          <Box p={[-0.9, 0.37, 0]} s={[0.05, 0.74, 0.9]} m={a.black} />
          <Box p={[0.9, 0.37, 0]} s={[0.05, 0.74, 0.9]} m={a.black} />
          <Box p={[0, 0.9, -0.5]} s={[1.9, 0.32, 0.04]} m={a.wallLight} />
          <group position={[-0.31, 1.04, -0.15]} rotation={[0, 0.12, 0]}>
            <Box p={[0, 0, 0]} s={[0.54, 0.32, 0.03]} m={a.black} />
            <mesh position={[0, 0, 0.017]} material={a.screens[idx % 3]}><planeGeometry args={[0.49, 0.27]} /></mesh>
          </group>
          <group position={[0.31, 1.04, -0.15]} rotation={[0, -0.12, 0]}>
            <Box p={[0, 0, 0]} s={[0.54, 0.32, 0.03]} m={a.black} />
            <mesh position={[0, 0, 0.017]} material={a.screens[(idx + 1) % 3]}><planeGeometry args={[0.49, 0.27]} /></mesh>
          </group>
          <Box p={[-0.08, 0.78, 0.16]} s={[0.44, 0.02, 0.16]} m={a.black} />
          <Box p={[0.25, 0.78, 0.16]} s={[0.06, 0.02, 0.1]} m={a.white} />
          <mesh position={[0.68, 0.82, 0.15]} material={a.cyanMatte}><cylinderGeometry args={[0.045, 0.04, 0.1, 10]} /></mesh>
          <Box p={[-0.68, 0.77, 0.15]} s={[0.1, 0.005, 0.1]} m={a.stickyYellow} />
        </group>
      )
    default:
      return null
  }
}

function Props() {
  const a = A()
  const roomPlaques = useMemo(() => ({
    reception: plaqueTexture('<epam> 12F', 'RECEPTION'),
    kitchen: plaqueTexture('CAFFEINE LAB', 'ESPRESSO · FRIDGE'),
    meeting: plaqueTexture('ROOM 404', 'NOT FOUND'),
    office: plaqueTexture('DELIVERY FLOOR', 'PROD ZONE'),
  }), [])

  const meetingBoard = useMemo(() => new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(512, 256, (g) => {
      g.fillStyle = '#0d1424'; g.fillRect(0, 0, 512, 256)
      g.fillStyle = '#39c2d7'; g.font = 'bold 28px Arial'; g.fillText('SPRINT 42 METRICS', 24, 46)
      g.fillStyle = '#22c55e'; g.fillRect(26, 82, 140, 66)
      g.fillStyle = '#eab308'; g.fillRect(184, 82, 140, 66)
      g.fillStyle = '#ef4444'; g.fillRect(342, 82, 140, 66)
      g.fillStyle = '#0f172a'; g.font = 'bold 18px monospace'
      g.fillText('COFFEE 99%', 38, 122)
      g.fillText('TIME 39.9h', 196, 122)
      g.fillText('BUGS: YES', 356, 122)
      g.fillStyle = '#39c2d7'; g.font = 'bold 20px monospace'; g.fillText('NO FRIDAY DEPLOYS', 26, 212)
    }),
  }), [])

  return (
    <>
      {props.map((p, i) => <Furniture key={i} p={p} />)}
      {props.filter((p) => p.k === 'desk').map((p, i) => (i % 3 !== 2 ? <Person key={`pe${i}`} x={p.x} z={p.z + 0.78} i={i} /> : null))}

      {/* Gaming room: neon X / square / triangle discs, curtains */}
      {[0, 1, 2].map((i) => (
        <mesh key={`neon${i}`} position={[26 + i * 8, 1.9 - (i === 1 ? 0.5 : 0), 43.96]} rotation={[0, Math.PI, 0]} material={a.neonGlyphs[i]}>
          <circleGeometry args={[1.5, 32]} />
        </mesh>
      ))}
      {[22, 50].map((x) => <Box key={`cur${x}`} p={[x, 1.7, 24.4]} s={[1.6, 3.2, 0.3]} m={a.violetWall} />)}

      {/* Kitchen: brushed steel cabinets and iridescent splashback */}
      <Box p={[68, 0.55, 4.5]} s={[10, 1.1, 1]} m={a.steel} />
      <mesh position={[68, 1.85, 3.02]}><planeGeometry args={[10, 1.4]} /><primitive object={a.iridescent} attach="material" /></mesh>

      {/* Meeting room: whiteboard + live metrics wall TV */}
      <Box p={[110.5, 1.6, 36]} s={[0.1, 1.6, 6]} m={a.white} />
      <Box p={[77.5, 1.7, 40]} s={[0.1, 1.25, 2.45]} m={a.black} />
      <mesh position={[77.57, 1.7, 40]} rotation={[0, Math.PI / 2, 0]} material={meetingBoard}>
        <planeGeometry args={[2.3, 1.12]} />
      </mesh>

      {/* Reception: column + gradient wall + 3D <epam> sculpture */}
      <Box p={[8, 1.7, 14.5]} s={[1.1, 3.4, 1.1]} m={a.wallConcrete} />
      <mesh position={[16, 1.7, 11.96]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[9, 3.2]} />
        <meshBasicMaterial map={logoTexture('#8a7ad8')} toneMapped={false} />
      </mesh>
      <mesh position={[14, 2.2, 3.04]}>
        <planeGeometry args={[4.4, 1.38]} />
        <meshBasicMaterial map={logoTexture('#0f1626', '#ffffff')} toneMapped={false} />
      </mesh>
      <EpamChevron3D x={14} y={2.2} z={3.08} scale={2.1} />
      <GreenMascot3D x={16.8} y={0} z={5.8} ry={-0.35} scale={0.92} />
      <GreenMascot3D x={32.5} y={0} z={27.5} ry={0.35} scale={0.85} />

      {/* EPAM Room Plaques */}
      <mesh position={[10, 2.75, 4.04]}>
        <planeGeometry args={[2.0, 0.5]} />
        <meshBasicMaterial map={roomPlaques.reception} toneMapped={false} />
      </mesh>
      <mesh position={[56, 2.75, 4.04]}>
        <planeGeometry args={[2.0, 0.5]} />
        <meshBasicMaterial map={roomPlaques.kitchen} toneMapped={false} />
      </mesh>
      <mesh position={[94, 2.75, 28.04]}>
        <planeGeometry args={[2.0, 0.5]} />
        <meshBasicMaterial map={roomPlaques.meeting} toneMapped={false} />
      </mesh>
      <mesh position={[98, 2.75, 56.04]}>
        <planeGeometry args={[2.0, 0.5]} />
        <meshBasicMaterial map={roomPlaques.office} toneMapped={false} />
      </mesh>
    </>
  )
}

function Skyline() {
  const a = A()
  const blocks = useMemo(() => {
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out: { p: [number, number, number]; s: [number, number, number] }[] = []
    for (let i = 0; i < 80; i++) {
      const ang = rnd() * Math.PI * 2
      const dist = 60 + rnd() * 150
      const cx = (COLS * CELL) / 2 + Math.cos(ang) * (dist + 60)
      const cz = (ROWS * CELL) / 2 + Math.sin(ang) * dist
      const h = 20 + rnd() * 70
      const top = dist > 120 ? 10 + rnd() * 50 : -6 - rnd() * 14
      out.push({ p: [cx, top - h / 2, cz], s: [6 + rnd() * 12, h, 6 + rnd() * 12] })
    }
    return out
  }, [])
  return (
    <>
      <mesh>
        <sphereGeometry args={[550, 24, 16]} />
        <meshBasicMaterial map={a.sky} side={THREE.BackSide} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[(COLS * CELL) / 2, -36, (ROWS * CELL) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color="#59606b" />
      </mesh>
      {blocks.map((b, i) => (
        <mesh key={i} position={b.p} scale={b.s} geometry={a.boxGeo} material={a.cityWindowWall} />
      ))}
    </>
  )
}

function Shards() {
  const broken = useGame((s) => s.brokenWindow)
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const data = useRef<{ v: THREE.Vector3 }[]>([])
  const info = useMemo(() => {
    if (!broken) return null
    const [c, r] = broken.split(',').map(Number)
    const [x, z] = cellCenter(c, r)
    const border = r === 0 ? [0, -1] : r === ROWS - 1 ? [0, 1] : c === 0 ? [-1, 0] : [1, 0]
    data.current = Array.from({ length: 26 }, () => ({
      v: new THREE.Vector3(border[0] * (3 + Math.random() * 6) + (Math.random() - 0.5) * 3, Math.random() * 4, border[1] * (3 + Math.random() * 6) + (Math.random() - 0.5) * 3),
    }))
    return { x, z, alongX: r === 0 || r === ROWS - 1, pos: data.current.map(() => [(Math.random() - 0.5) * 3.4, 0.3 + Math.random() * 2.8] as [number, number]) }
  }, [broken])
  useFrame((_, dt) => {
    if (!info) return
    data.current.forEach((d, i) => {
      const m = refs.current[i]
      if (!m) return
      d.v.y -= 16 * dt
      m.position.addScaledVector(d.v, dt)
      m.rotation.x += dt * 5
      m.rotation.z += dt * 4
    })
  })
  if (!info) return null
  return (
    <>
      {info.pos.map(([off, y], i) => (
        <mesh key={`${broken}-${i}`} ref={(el) => { refs.current[i] = el }} position={[info.x + (info.alongX ? off : 0), y, info.z + (info.alongX ? 0 : off)]} material={A().glass}>
          <boxGeometry args={[0.25, 0.25, 0.02]} />
        </mesh>
      ))}
    </>
  )
}

export function Office() {
  return (
    <>
      <Lights />
      <Skyline />
      <Floors />
      <Walls />
      <Ceiling />
      <Props />
      <Decor />
      {WALKERS.map((w, i) => <Walker key={i} w={w} i={i} />)}
      {DOOR_ORDER.map((id) => <Door key={id} id={id} />)}
      <Shards />
    </>
  )
}
