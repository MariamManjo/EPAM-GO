import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CELL, WALL_H, cellCenter, floorCells, isWindow, tile, wallCells } from '../game/layout.ts'
import { assets, canvasTex } from './assets.ts'

// Framed office art: Sprint whiteboards, <epam> code blocks, mascot posters, and EPAM humor.
let cache: ReturnType<typeof build> | null = null
function build() {
  const board = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(512, 320, (g) => {
      g.fillStyle = '#f7f8fa'; g.fillRect(0, 0, 512, 320)
      g.fillStyle = '#1e3a8a'; g.font = 'bold 24px Arial'; g.fillText('Sprint 42', 22, 38)
      g.strokeStyle = '#2d5bd6'; g.lineWidth = 3
      const labels = ['Client', 'API', 'Kafka', 'Magic', 'Prod']
      for (let i = 0; i < 5; i++) {
        g.strokeRect(24 + i * 94, 64, 78, 48)
        g.fillStyle = '#1e293b'; g.font = 'bold 14px monospace'; g.fillText(labels[i], 34 + i * 94, 93)
        if (i < 4) {
          g.beginPath(); g.moveTo(102 + i * 94, 88); g.lineTo(118 + i * 94, 88); g.stroke()
        }
      }
      g.fillStyle = '#d6456b'; g.font = 'bold 22px sans-serif'; g.fillText('Bug #42069 -> Feature', 24, 172)
      g.fillStyle = '#0f766e'; g.fillText('SELECT * FROM coffee;', 24, 218)
      g.fillStyle = '#475569'; g.font = 'bold 18px monospace'; g.fillText('Time: 39.9 / 40h', 24, 266)
    }),
  })
  const code = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#0c101a'; g.fillRect(0, 0, 256, 256)
      g.font = '15px monospace'
      const lines = [
        '<epam>',
        '  while (!fri5pm) {',
        '    ship(code)',
        '  }',
        '  if (lives === 0) {',
        '    bouncer.yeet()',
        '  }',
        '</epam>',
      ]
      lines.forEach((l, i) => {
        g.fillStyle = i % 3 === 0 ? '#39c2d7' : i % 3 === 1 ? '#9ad17a' : '#ffd43b'
        g.fillText(l, 16, 42 + i * 26)
      })
    }),
  })
  const epamPoster = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(256, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 256, 256)
      gr.addColorStop(0, '#0f172a'); gr.addColorStop(1, '#1e3a8a')
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256)
      g.strokeStyle = '#39c2d7'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 236)
      g.fillStyle = '#39c2d7'; g.font = 'bold 30px Arial'; g.textAlign = 'center'
      g.fillText('<epam>', 128, 62)
      g.fillStyle = '#f8fafc'; g.font = 'bold 18px sans-serif'
      g.fillText('LOG TIME', 128, 120)
      g.fillText('SEND KUDOS', 128, 155)
      g.fillStyle = '#ffd43b'
      g.fillText('NO FRI DEPLOY', 128, 195)
    }),
  })
  const gitPoster = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#141926'; g.fillRect(0, 0, 256, 256)
      g.strokeStyle = '#fbbf24'; g.lineWidth = 5; g.strokeRect(10, 10, 236, 236)
      g.fillStyle = '#fbbf24'; g.font = 'bold 26px monospace'; g.textAlign = 'center'
      g.fillText('IN CASE OF FIRE', 128, 66)
      g.fillStyle = '#f8fafc'; g.font = 'bold 18px monospace'
      g.fillText('1. git commit', 128, 120)
      g.fillText('2. git push', 128, 156)
      g.fillText('3. leave building', 128, 192)
    }),
  })
  const frame = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.45, metalness: 0.4 })
  const base = new THREE.MeshStandardMaterial({ color: '#23252c', roughness: 0.7 })
  const stripe = new THREE.MeshStandardMaterial({ color: '#39c2d7', emissive: '#39c2d7', emissiveIntensity: 0.6 })
  return { board, code, epamPoster, gitPoster, frame, base, stripe, box: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1) }
}
const D = () => (cache ??= build())

const hash = (a: number, b: number, c: number) => Math.abs(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453) % 1

const SKIP = (z: string, dc: number, dr: number) =>
  (z === 'g' && dr !== 0) || (z === 'k' && dr === -1) || (z === 'm' && dc !== 0) || (z === 'r' && dr === -1) || (z === 'f' && dr === 1)

export function Decor() {
  const d = D()
  const a = assets()
  const baseRef = useRef<THREE.InstancedMesh>(null)
  const stripeRef = useRef<THREE.InstancedMesh>(null)

  const walls = useMemo(() => wallCells.filter(([c, r]) => !isWindow(c, r) && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).some(([dc, dr]) => tile(c + dc, r + dr) !== '#')), [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const quat = new THREE.Quaternion()
    const scl = new THREE.Vector3()
    walls.forEach(([c, r], i) => {
      const [x, z] = cellCenter(c, r)
      m.compose(pos.set(x, 0.11, z), quat, scl.set(CELL + 0.07, 0.22, CELL + 0.07))
      baseRef.current?.setMatrixAt(i, m)
      m.compose(pos.set(x, 1.05, z), quat, scl.set(CELL + 0.04, 0.05, CELL + 0.04))
      stripeRef.current?.setMatrixAt(i, m)
    })
    if (baseRef.current) baseRef.current.instanceMatrix.needsUpdate = true
    if (stripeRef.current) stripeRef.current.instanceMatrix.needsUpdate = true
  }, [walls])

  const items = useMemo(() => {
    const out: { key: string; x: number; z: number; ry: number; kind: string }[] = []
    for (const [c, r, zone] of floorCells) {
      const t = tile(c, r)
      if (zone === 'T' || /\d/.test(t)) continue
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) {
        if (tile(c + dc, r + dr) !== '#' || isWindow(c + dc, r + dr) || SKIP(zone, dc, dr)) continue
        const h = hash(c, r, dc * 3 + dr)
        if (h > 0.42) continue
        const [x, z] = cellCenter(c, r)
        const kind = zone === 'o' || zone === 'm'
          ? (h < 0.09 ? 'board' : h < 0.17 ? 'code' : h < 0.25 ? 'mascot' : h < 0.33 ? 'sheet' : 'git')
          : (h < 0.1 ? 'mascot' : h < 0.18 ? 'sheet' : h < 0.26 ? 'code' : h < 0.34 ? 'epam' : 'git')
        out.push({ key: `${c},${r},${dc},${dr}`, x: x + dc * (CELL / 2 - 0.03), z: z + dr * (CELL / 2 - 0.03), ry: Math.atan2(-dc, -dr), kind })
      }
    }
    return out
  }, [])

  return (
    <>
      <instancedMesh ref={baseRef} args={[d.box, d.base, walls.length]} frustumCulled={false} />
      <instancedMesh ref={stripeRef} args={[d.box, d.stripe, walls.length]} frustumCulled={false} />
      {items.map((it) => {
        const w = it.kind === 'board' ? 2.4 : 1.18
        const h = it.kind === 'board' ? 1.5 : 1.18
        const mat = it.kind === 'board'
          ? d.board
          : it.kind === 'code'
            ? d.code
            : it.kind === 'epam'
              ? d.epamPoster
              : it.kind === 'mascot'
                ? a.mascotLogo
                : it.kind === 'sheet'
                  ? a.mascotSheet
                  : d.gitPoster
        return (
          <group key={it.key} position={[it.x, WALL_H / 2 + 0.1, it.z]} rotation={[0, it.ry, 0]}>
            <mesh geometry={d.box} material={d.frame} scale={[w + 0.12, h + 0.12, 0.03]} />
            <mesh geometry={d.plane} material={mat} position={[0, 0, 0.02]} scale={[w, h, 1]} />
          </group>
        )
      })}
    </>
  )
}
