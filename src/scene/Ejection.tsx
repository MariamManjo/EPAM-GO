import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { damp3 } from 'maath/easing'
import { sfx } from '../game/audio.ts'
import { isSolid, planWindowExit, type WindowPlan, DOOR_ORDER, worldToCell, doorCells, cellCenter } from '../game/layout.ts'
import { player } from '../game/player.ts'
import { useGame } from '../game/store.ts'
import { assets, FACE_SPECS } from './assets.ts'

interface Run {
  t: number
  plan: WindowPlan
  cum: number[]
  L: number
  spawn: [number, number]
  grab: [number, number]
  look: THREE.Vector3
  cam: THREE.Vector3
  vel: THREE.Vector3
  arrivedAt: number
  kickedAt: number
  screamed: boolean
}

const T_WALK = 2.2
const T_GRAB = 0.9
const CARRY_SPEED = 6
const _target = new THREE.Vector3()

function sample(run: Run, s: number): { x: number; z: number; dx: number; dz: number } {
  const p = run.plan.path
  const d = Math.max(0, Math.min(run.L, s))
  for (let i = 1; i < p.length; i++) {
    if (d <= run.cum[i] || i === p.length - 1) {
      const seg = run.cum[i] - run.cum[i - 1] || 1
      const f = Math.min(1, (d - run.cum[i - 1]) / seg)
      const dx = (p[i][0] - p[i - 1][0]) / seg, dz = (p[i][1] - p[i - 1][1]) / seg
      return { x: p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, z: p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f, dx, dz }
    }
  }
  return { x: p[0][0], z: p[0][1], dx: 0, dz: 1 }
}

function doorSpawn(): [number, number] | null {
  let best: [number, number] | null = null
  let bd = Infinity
  for (const [c, r] of Object.values(doorCells)) {
    const [x, z] = cellCenter(c, r)
    const d = Math.hypot(x - player.x, z - player.z)
    if (d < bd) { bd = d; best = [x, z] }
  }
  if (!best || bd > 12 || bd < 1.5) return null
  const dx = (best[0] - player.x) / bd, dz = (best[1] - player.z) / bd
  return [best[0] + dx * 0.5, best[1] + dz * 0.5]
}

function pickSpawn(): [number, number] {
  for (const dist of [6, 5, 4, 3]) {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let ok = true
      for (let d = 0.5; d <= dist; d += 0.5) {
        const [c, r] = worldToCell(player.x + dx * d, player.z + dz * d)
        if (isSolid(c, r, DOOR_ORDER)) { ok = false; break }
      }
      if (ok) return [player.x + dx * dist, player.z + dz * dist]
    }
  }
  return [player.x + 0.01, player.z + 0.01]
}

export function Ejection() {
  const group = useRef<THREE.Group>(null)
  const lLeg = useRef<THREE.Group>(null)
  const rLeg = useRef<THREE.Group>(null)
  const lArm = useRef<THREE.Group>(null)
  const rArm = useRef<THREE.Group>(null)
  const siren = useRef<THREE.PointLight>(null)
  const run = useRef<Run | null>(null)
  const a = assets()
  const bouncerFace = a.faces[2]
  const skinColor = FACE_SPECS[2].skin

  useFrame(({ camera }, rawDt) => {
    const g = group.current
    if (!g) return
    const phase = useGame.getState().phase
    if (phase !== 'ejecting') { g.visible = false; run.current = null; return }
    const dt = Math.min(rawDt, (import.meta.env.DEV && (window as unknown as { __maxDt?: number }).__maxDt) || 0.05)
    if (!run.current) {
      const plan = planWindowExit(player.x, player.z)
      const cum = [0]
      for (let i = 1; i < plan.path.length; i++) cum.push(cum[i - 1] + Math.hypot(plan.path[i][0] - plan.path[i - 1][0], plan.path[i][1] - plan.path[i - 1][1]))
      const spawn = doorSpawn() ?? pickSpawn()
      const d = Math.hypot(spawn[0] - player.x, spawn[1] - player.z) || 1
      const grab: [number, number] = [player.x + ((spawn[0] - player.x) / d) * Math.min(1.2, d), player.z + ((spawn[1] - player.z) / d) * Math.min(1.2, d)]
      run.current = {
        t: 0, plan, cum, L: cum[cum.length - 1], spawn, grab,
        look: new THREE.Vector3(spawn[0], 1.7, spawn[1]), cam: new THREE.Vector3(player.x, 1.65, player.z),
        vel: new THREE.Vector3(), arrivedAt: -1, kickedAt: -1, screamed: false,
      }
      g.visible = false
    }
    const r = run.current
    r.t += dt
    const t = r.t
    let bx: number, bz: number, face = 0, walk = 0, armsUp = 0, kick = 0

    g.visible = t >= 0.35
    if (t < T_WALK) {
      const f = 1 - Math.pow(1 - t / T_WALK, 2)
      bx = r.spawn[0] + (r.grab[0] - r.spawn[0]) * f
      bz = r.spawn[1] + (r.grab[1] - r.spawn[1]) * f
      face = Math.atan2(r.grab[0] - r.spawn[0], r.grab[1] - r.spawn[1])
      walk = t * 8
      const yaw = Math.atan2(-(bx - player.x), -(bz - player.z))
      let dy = yaw - player.yaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      player.yaw += dy * Math.min(1, dt * 5)
      player.pitch += (0.08 - player.pitch) * Math.min(1, dt * 4)
      camera.position.set(player.x + (Math.random() - 0.5) * 0.015 * t, 1.65, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0)
    } else {
      const tc = t - T_WALK - T_GRAB
      const u = Math.max(0, tc) * CARRY_SPEED
      const sb = Math.min(u, Math.max(0, r.L - 1.0))
      const b = sample(r, sb)
      const blend = Math.max(0, 1 - Math.max(0, tc) / 0.5)
      bx = b.x + (r.grab[0] - b.x) * blend
      bz = b.z + (r.grab[1] - b.z) * blend
      const atEnd = u >= r.L - 1.0
      face = atEnd ? Math.atan2(r.plan.out[0], r.plan.out[1]) : Math.atan2(b.dx, b.dz)
      if (tc < 0) {
        face = Math.atan2(player.x - bx, player.z - bz)
        armsUp = 1
        camera.position.set(player.x + (Math.random() - 0.5) * 0.06, 1.65 + (Math.random() - 0.5) * 0.05, player.z)
        r.cam.copy(camera.position)
      } else if (r.kickedAt < 0) {
        walk = t * 8
        armsUp = 1
        const c = sample(r, Math.min(u + 1.5, r.L))
        _target.set(c.x, 1.9 + Math.sin(t * 9) * 0.06, c.z)
        damp3(r.cam, _target, 0.12, dt)
        r.look.set(bx, 1.9, bz)
        camera.position.copy(r.cam)
        camera.lookAt(r.look)
        camera.rotation.z = Math.sin(t * 9) * 0.04
        if (atEnd) {
          if (r.arrivedAt < 0) r.arrivedAt = t
          const w = Math.min(1, (t - r.arrivedAt) / 0.7)
          kick = -w * 1.1
          if (t - r.arrivedAt > 0.7) {
            r.kickedAt = t
            void sfx('kick')
            const [wc, wr] = r.plan.window
            useGame.getState().setBroken(`${wc},${wr}`)
            r.vel.set(r.plan.out[0] * 9, 3.5, r.plan.out[1] * 9)
          }
        }
      } else {
        const since = t - r.kickedAt
        kick = since < 0.15 ? 1.6 : 1.6 - Math.min(1.6, (since - 0.15) * 3)
        armsUp = 0
        r.vel.y -= 13 * dt
        r.cam.addScaledVector(r.vel, dt)
        camera.position.copy(r.cam)
        r.look.set(bx, 1.6, bz)
        camera.lookAt(r.look)
        camera.rotation.z += since * 0.5
        if (!r.screamed && since > 0.2) { r.screamed = true; void sfx('wilhelm') }
        if (since > 3.6) useGame.getState().finishEject()
      }
    }

    g.position.set(bx, 0, bz)
    g.rotation.y = face
    if (siren.current) siren.current.intensity = 18 + Math.sin(t * 16) * 14
    const sw = Math.sin(walk) * 0.7
    if (lLeg.current) lLeg.current.rotation.x = sw
    if (rLeg.current) rLeg.current.rotation.x = kick !== 0 ? kick : -sw
    if (lArm.current) lArm.current.rotation.x = armsUp ? -1.5 : -sw * 0.6
    if (rArm.current) rArm.current.rotation.x = armsUp ? -1.5 : sw * 0.6
  }, 1)

  const arm = (side: 1 | -1, ref: React.RefObject<THREE.Group | null>) => (
    <group ref={ref} position={[side * 0.54, 1.75, 0]}>
      <mesh position={[0, -0.34, 0]} material={a.charcoal}><cylinderGeometry args={[0.085, 0.075, 0.68, 12]} /></mesh>
      <mesh position={[0, -0.72, 0]}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color={skinColor} roughness={0.65} /></mesh>
    </group>
  )
  const leg = (side: 1 | -1, ref: React.RefObject<THREE.Group | null>) => (
    <group ref={ref} position={[side * 0.2, 0.95, 0]}>
      <mesh position={[0, -0.42, 0]} material={a.pants}><cylinderGeometry args={[0.12, 0.1, 0.84, 12]} /></mesh>
      <mesh position={[0, -0.88, 0.06]} material={a.black} geometry={a.boxGeo} scale={[0.22, 0.14, 0.36]} />
    </group>
  )

  return (
    <group ref={group} visible={false}>
      <pointLight ref={siren} position={[0, 2.5, 0.5]} color="#ff3b5c" intensity={20} distance={14} />
      {/* Muscular Security Torso */}
      <mesh position={[0, 1.38, 0]} material={a.charcoal} geometry={a.boxGeo} scale={[0.88, 0.92, 0.44]} />
      <mesh position={[0, 1.44, 0.23]} material={a.logoChest}><planeGeometry args={[0.78, 0.25]} /></mesh>
      {/* Official EPAM Security Lanyard */}
      <mesh position={[0, 1.62, 0.23]} material={a.cyan} geometry={a.boxGeo} scale={[0.04, 0.48, 0.02]} />
      <mesh position={[0, 1.15, 0.24]} material={a.white} geometry={a.boxGeo} scale={[0.16, 0.22, 0.02]} />
      {/* Real Human Head + Aviator Shades */}
      <group position={[0, 2.08, 0]}>
        <mesh rotation={[0, -Math.PI / 2, 0]} scale={[1.05, 1.15, 0.98]} material={bouncerFace}>
          <sphereGeometry args={[0.23, 24, 18]} />
        </mesh>
        <mesh position={[0, -0.02, 0.24]} material={bouncerFace} geometry={a.boxGeo} scale={[0.045, 0.075, 0.045]} />
        {/* Hair cap */}
        <mesh position={[0, 0.08, -0.02]} scale={[1.05, 1.02, 1.05]}>
          <sphereGeometry args={[0.235, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
          <meshStandardMaterial color="#151518" roughness={0.85} />
        </mesh>
        {/* Dark security sunglasses */}
        <mesh position={[-0.08, 0.03, 0.225]} material={a.black} geometry={a.boxGeo} scale={[0.12, 0.065, 0.03]} />
        <mesh position={[0.08, 0.03, 0.225]} material={a.black} geometry={a.boxGeo} scale={[0.12, 0.065, 0.03]} />
        <mesh position={[0, 0.04, 0.225]} material={a.steel} geometry={a.boxGeo} scale={[0.3, 0.015, 0.02]} />
      </group>
      {arm(-1, lArm)}
      {arm(1, rArm)}
      {leg(-1, lLeg)}
      {leg(1, rLeg)}
    </group>
  )
}
