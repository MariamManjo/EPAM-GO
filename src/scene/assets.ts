import * as THREE from 'three'
import { QUESTIONS } from '../game/questions.ts'

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function logoTexture(bg: string | null, ink = '#464547') {
  return canvasTex(512, 160, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 512, 160) }
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = 'bold 120px "Arial Narrow", Arial, sans-serif'
    g.fillStyle = ink
    g.fillText('epam', 256, 86)
    g.strokeStyle = '#39c2d7'
    g.lineWidth = 16
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath(); g.moveTo(52, 40); g.lineTo(22, 80); g.lineTo(52, 120); g.stroke()
    g.beginPath(); g.moveTo(460, 40); g.lineTo(490, 80); g.lineTo(460, 120); g.stroke()
  })
}

export interface FaceSpec {
  skin: string
  shadow: string
  blush: string
  eye: string
  hair: string
  beard?: boolean
  mustache?: boolean
  stubble?: boolean
  tired?: boolean
  smile: 'grin' | 'smirk' | 'focused' | 'shock'
  freckles?: boolean
}

export const FACE_SPECS: FaceSpec[] = [
  { skin: '#f3cbb0', shadow: '#d9a483', blush: 'rgba(225,115,105,0.28)', eye: '#3b6e8c', hair: '#2a1b12', smile: 'grin', stubble: true },
  { skin: '#e6b896', shadow: '#c48f6b', blush: 'rgba(220,105,100,0.25)', eye: '#4a3525', hair: '#b8862d', smile: 'smirk', freckles: true },
  { skin: '#c68b63', shadow: '#9c6440', blush: 'rgba(195,85,75,0.22)', eye: '#2b1d14', hair: '#151518', smile: 'focused', beard: true },
  { skin: '#f5d4be', shadow: '#dba788', blush: 'rgba(230,120,115,0.3)', eye: '#2e6f52', hair: '#7a3b1e', smile: 'grin' },
  { skin: '#8d583a', shadow: '#633922', blush: 'rgba(160,70,60,0.2)', eye: '#1f140e', hair: '#121215', smile: 'smirk', mustache: true },
  { skin: '#efd0ba', shadow: '#cfa082', blush: 'rgba(215,110,100,0.22)', eye: '#455a7a', hair: '#4a3222', smile: 'focused', tired: true, stubble: true },
  { skin: '#d89d76', shadow: '#b37650', blush: 'rgba(205,95,85,0.25)', eye: '#362317', hair: '#1e1a18', smile: 'grin' },
  { skin: '#e8c1a3', shadow: '#c59673', blush: 'rgba(215,110,105,0.24)', eye: '#596e3a', hair: '#c9a042', smile: 'shock', tired: true },
]

/**
 * Generates a realistic painted human head texture.
 * SphereGeometry has u=0.5 at +X; rotating the head mesh by -PI/2 puts u=0.5 dead-center +Z.
 */
export function humanFaceMaterial(spec: FaceSpec) {
  const map = canvasTex(512, 256, (g) => {
    const cx = 256
    const cy = 128

    // Base skin tone + soft radial contour shading
    g.fillStyle = spec.skin
    g.fillRect(0, 0, 512, 256)
    const grad = g.createRadialGradient(cx, cy - 8, 18, cx, cy, 130)
    grad.addColorStop(0, 'rgba(255,255,255,0.12)')
    grad.addColorStop(0.7, 'rgba(0,0,0,0)')
    grad.addColorStop(1, 'rgba(0,0,0,0.16)')
    g.fillStyle = grad
    g.fillRect(0, 0, 512, 256)

    // Cheek warmth
    g.fillStyle = spec.blush
    g.beginPath(); g.ellipse(cx - 34, cy + 16, 15, 9, 0, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(cx + 34, cy + 16, 15, 9, 0, 0, Math.PI * 2); g.fill()

    // Freckles
    if (spec.freckles) {
      g.fillStyle = 'rgba(130,72,42,0.45)'
      for (const [fx, fy] of [[-32, 12], [-25, 16], [-38, 18], [32, 12], [25, 16], [38, 18]]) {
        g.beginPath(); g.arc(cx + fx, cy + fy, 1.5, 0, Math.PI * 2); g.fill()
      }
    }

    // Stubble / Beard
    if (spec.stubble || spec.beard) {
      g.fillStyle = spec.beard ? spec.hair : 'rgba(40,32,28,0.18)'
      g.beginPath()
      g.moveTo(cx - 42, cy + 18)
      g.quadraticCurveTo(cx, cy + 72, cx + 42, cy + 18)
      g.lineTo(cx + 36, cy + 48)
      g.quadraticCurveTo(cx, cy + 82, cx - 36, cy + 48)
      g.closePath()
      g.fill()
    }

    // Eye sockets & optional tired under-eye shadows (developer life)
    for (const side of [-1, 1]) {
      const ex = cx + side * 24
      const ey = cy - 10
      g.fillStyle = spec.shadow
      g.globalAlpha = spec.tired ? 0.52 : 0.25
      g.beginPath(); g.ellipse(ex, ey + 4, 13, 8, 0, 0, Math.PI * 2); g.fill()
      g.globalAlpha = 1

      // Sclera (white of eye)
      g.fillStyle = '#f8fafc'
      g.beginPath(); g.ellipse(ex, ey, 10.5, 6.2, 0, 0, Math.PI * 2); g.fill()

      // Iris
      g.fillStyle = spec.eye
      g.beginPath(); g.arc(ex, ey, 5.2, 0, Math.PI * 2); g.fill()

      // Pupil
      g.fillStyle = '#0f172a'
      g.beginPath(); g.arc(ex, ey, 2.7, 0, Math.PI * 2); g.fill()

      // Catchlight highlight
      g.fillStyle = '#ffffff'
      g.beginPath(); g.arc(ex - 1.6, ey - 1.7, 1.3, 0, Math.PI * 2); g.fill()

      // Upper lash line
      g.strokeStyle = '#1f1814'
      g.lineWidth = 2.4
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(ex - 11, ey - 1)
      g.quadraticCurveTo(ex, ey - 8, ex + 11, ey - 1)
      g.stroke()

      // Expressive Eyebrow
      g.strokeStyle = spec.hair
      g.lineWidth = 4.2
      g.beginPath()
      const browTilt = spec.smile === 'focused' ? side * 2 : spec.smile === 'shock' ? -4 : -1
      g.moveTo(ex - 12, ey - 13 + browTilt)
      g.quadraticCurveTo(ex, ey - 17, ex + 12, ey - 13 - browTilt)
      g.stroke()
    }

    // Nose bridge shadow + nostrils
    g.strokeStyle = spec.shadow
    g.lineWidth = 2.6
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(cx - 2, cy - 8)
    g.lineTo(cx - 4, cy + 12)
    g.quadraticCurveTo(cx, cy + 16, cx + 4, cy + 12)
    g.stroke()
    g.fillStyle = 'rgba(70,35,20,0.45)'
    g.beginPath(); g.arc(cx - 4.5, cy + 13, 1.8, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.arc(cx + 4.5, cy + 13, 1.8, 0, Math.PI * 2); g.fill()

    // Mustache
    if (spec.mustache) {
      g.fillStyle = spec.hair
      g.beginPath()
      g.moveTo(cx - 18, cy + 25)
      g.quadraticCurveTo(cx, cy + 18, cx + 18, cy + 25)
      g.quadraticCurveTo(cx, cy + 24, cx - 18, cy + 25)
      g.fill()
    }

    // Mouth & lips
    const my = cy + 31
    g.lineCap = 'round'
    if (spec.smile === 'grin') {
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.moveTo(cx - 16, my - 2)
      g.quadraticCurveTo(cx, my + 12, cx + 16, my - 2)
      g.closePath()
      g.fill()
      g.strokeStyle = '#9c4b47'
      g.lineWidth = 2.2
      g.stroke()
    } else if (spec.smile === 'smirk') {
      g.strokeStyle = '#8f4440'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(cx - 13, my + 2)
      g.quadraticCurveTo(cx + 3, my + 4, cx + 15, my - 4)
      g.stroke()
    } else if (spec.smile === 'shock') {
      g.fillStyle = '#5c1f24'
      g.beginPath(); g.ellipse(cx, my + 2, 7, 8, 0, 0, Math.PI * 2); g.fill()
    } else {
      g.strokeStyle = '#924844'
      g.lineWidth = 2.8
      g.beginPath()
      g.moveTo(cx - 12, my)
      g.quadraticCurveTo(cx, my + 2, cx + 12, my)
      g.stroke()
    }
  })

  return new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.02 })
}

function carpet(base: string, speck: string) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = Math.random() > 0.5 ? speck : 'rgba(0,0,0,0.12)'
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
    }
  }, true)
}

function makeScreenTex(kind: 'ide' | 'jira' | 'teams') {
  return canvasTex(256, 160, (g) => {
    if (kind === 'ide') {
      g.fillStyle = '#0d111a'; g.fillRect(0, 0, 256, 160)
      g.fillStyle = '#182032'; g.fillRect(0, 0, 46, 160)
      g.fillStyle = '#39c2d7'; g.font = 'bold 11px monospace'; g.fillText('<epam>', 6, 18)
      const cols = ['#39c2d7', '#8ce99a', '#ffd43b', '#ff8787', '#a5d8ff']
      for (let i = 0; i < 9; i++) {
        g.fillStyle = cols[i % cols.length]
        g.fillRect(58 + (i % 3) * 14, 18 + i * 14, 50 + ((i * 37) % 110), 6)
      }
    } else if (kind === 'jira') {
      g.fillStyle = '#131722'; g.fillRect(0, 0, 256, 160)
      g.fillStyle = '#2563eb'; g.fillRect(0, 0, 256, 22)
      g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.fillText('SPRINT 42', 10, 15)
      const cols = ['#334155', '#39c2d7', '#ef4444']
      for (let c = 0; c < 3; c++) {
        g.fillStyle = '#1e2433'; g.fillRect(10 + c * 80, 30, 72, 120)
        for (let r = 0; r < 3; r++) {
          g.fillStyle = cols[c]; g.fillRect(16 + c * 80, 40 + r * 34, 60, 24)
        }
      }
    } else {
      g.fillStyle = '#1a1c28'; g.fillRect(0, 0, 256, 160)
      for (let i = 0; i < 4; i++) {
        const x = 12 + (i % 2) * 118, y = 12 + Math.floor(i / 2) * 68
        g.fillStyle = '#272b3d'; g.fillRect(x, y, 110, 60)
        g.fillStyle = i === 1 ? '#39c2d7' : '#64748b'
        g.beginPath(); g.arc(x + 55, y + 28, 16, 0, Math.PI * 2); g.fill()
      }
      g.fillStyle = '#ef4444'; g.fillRect(66, 134, 124, 18)
      g.fillStyle = '#fff'; g.font = 'bold 10px sans-serif'; g.fillText('MUTED', 108, 146)
    }
  })
}

let cache: ReturnType<typeof build> | null = null
function build() {
  const blueCarpet = new THREE.MeshStandardMaterial({ map: carpet('#2f4a9e', 'rgba(255,255,255,0.18)'), roughness: 0.95 })
  const greyCarpet = new THREE.MeshStandardMaterial({ map: carpet('#9a9da3', 'rgba(255,255,255,0.3)'), roughness: 0.95 })

  const pingPongTop = new THREE.MeshStandardMaterial({
    roughness: 0.35,
    metalness: 0.08,
    map: canvasTex(512, 256, (g) => {
      g.fillStyle = '#143b6d'; g.fillRect(0, 0, 512, 256)
      g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 236)
      g.lineWidth = 4; g.beginPath(); g.moveTo(10, 128); g.lineTo(502, 128); g.stroke()
      g.fillStyle = 'rgba(57,194,215,0.9)'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'
      g.fillText('<epam>', 132, 70)
      g.fillText('<epam>', 380, 186)
    }),
  })

  const telescopeScreen = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(256, 384, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 384)
      gr.addColorStop(0, '#0a1628'); gr.addColorStop(1, '#112947')
      g.fillStyle = gr; g.fillRect(0, 0, 256, 384)
      g.fillStyle = '#39c2d7'; g.font = 'bold 26px Arial'; g.fillText('TELESCOPE', 20, 46)
      g.fillStyle = '#ffd43b'; g.font = 'bold 54px Arial'; g.fillText('★ 99', 34, 145)
      g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText('KUDOS', 34, 180)
      g.fillStyle = '#39c2d7'; g.font = 'bold 15px monospace'; g.fillText('UPSA: READY', 26, 250)
      g.fillStyle = '#4ade80'; g.fillText('TIME: 39.9h', 26, 285)
    }),
  })

  const fridgeDoor = new THREE.MeshStandardMaterial({
    roughness: 0.25,
    metalness: 0.72,
    map: canvasTex(256, 512, (g) => {
      g.fillStyle = '#c8cdd5'; g.fillRect(0, 0, 256, 512)
      g.fillStyle = '#8b93a0'; g.fillRect(0, 178, 256, 6)
      g.fillStyle = '#fde047'; g.fillRect(36, 62, 74, 74)
      g.fillStyle = '#1e293b'; g.font = 'bold 11px sans-serif'
      g.fillText('PROD', 46, 86); g.fillText('BACKUP', 46, 102); g.fillText('NO EAT', 46, 120)
      g.fillStyle = '#fda4af'; g.fillRect(136, 98, 78, 66)
      g.fillStyle = '#1e293b'; g.fillText('BOSS', 152, 122); g.fillText('LUNCH', 150, 138)
      g.fillStyle = '#39c2d7'; g.fillRect(46, 220, 88, 34)
      g.fillStyle = '#06222a'; g.font = 'bold 18px Arial'; g.fillText('<epam>', 56, 243)
    }),
  })

  const trapPlate = new THREE.MeshStandardMaterial({
    roughness: 0.55,
    map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#35141a'; g.fillRect(0, 0, 256, 256)
      g.save()
      g.strokeStyle = '#f59e0b'; g.lineWidth = 20
      for (let i = -256; i < 512; i += 52) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke()
      }
      g.restore()
      g.fillStyle = 'rgba(20, 10, 14, 0.9)'; g.fillRect(26, 82, 204, 92)
      g.strokeStyle = '#ef4444'; g.lineWidth = 5; g.strokeRect(26, 82, 204, 92)
      g.fillStyle = '#fbbf24'; g.font = 'bold 26px Arial'; g.textAlign = 'center'
      g.fillText('FRI 17:55', 128, 122)
      g.fillStyle = '#ff6b6b'; g.font = 'bold 20px Arial'
      g.fillText('DEPLOY', 128, 154)
    }),
  })

  const rfidPad = new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: canvasTex(128, 192, (g) => {
      g.fillStyle = '#0c111d'; g.fillRect(0, 0, 128, 192)
      g.strokeStyle = '#39c2d7'; g.lineWidth = 5; g.strokeRect(6, 6, 116, 180)
      g.fillStyle = '#39c2d7'; g.font = 'bold 20px Arial'; g.textAlign = 'center'
      g.fillText('<epam>', 64, 42)
      g.strokeStyle = '#94a3b8'; g.lineWidth = 4
      g.beginPath(); g.arc(64, 100, 22, -0.7, 0.7); g.stroke()
      g.beginPath(); g.arc(64, 100, 13, -0.7, 0.7); g.stroke()
      g.fillStyle = '#e2e8f0'; g.font = 'bold 14px monospace'; g.fillText('BADGE', 64, 158)
    }),
  })

  const cityWindowWall = new THREE.MeshStandardMaterial({
    roughness: 0.4,
    metalness: 0.3,
    map: canvasTex(128, 256, (g) => {
      g.fillStyle = '#5e6b7f'; g.fillRect(0, 0, 128, 256)
      for (let y = 10; y < 246; y += 20) {
        for (let x = 10; x < 118; x += 22) {
          const lit = ((x * 7 + y * 13) % 5) === 0
          g.fillStyle = lit ? '#dbeafe' : '#3a4659'
          g.fillRect(x, y, 14, 12)
        }
      }
    }, true),
  })

  return {
    blueCarpet,
    greyCarpet,
    wallLight: new THREE.MeshStandardMaterial({ color: '#e4e7ee', roughness: 0.85 }),
    wallNavy: new THREE.MeshStandardMaterial({ color: '#233a8c', roughness: 0.8 }),
    wallWood: new THREE.MeshStandardMaterial({ color: '#c49a6a', roughness: 0.65 }),
    wallConcrete: new THREE.MeshStandardMaterial({ color: '#9aa0a8', roughness: 0.9 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#a9adb3', roughness: 0.52 }),
    taupe: new THREE.MeshStandardMaterial({ map: carpet('#6e665c', 'rgba(255,255,255,0.12)'), roughness: 0.95 }),
    purpleRug: new THREE.MeshStandardMaterial({ color: '#8f6bc4', roughness: 0.9 }),
    violetWall: new THREE.MeshStandardMaterial({ color: '#3b3a86', roughness: 0.88 }),
    cream: new THREE.MeshStandardMaterial({ color: '#dcd7cb', roughness: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: '#c4c9d0', roughness: 0.22, metalness: 0.9 }),
    iridescent: new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (g) => { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#d9822b'); gr.addColorStop(0.3, '#9a5aa8'); gr.addColorStop(0.55, '#4fa07a'); gr.addColorStop(0.8, '#d97a5a'); gr.addColorStop(1, '#c98a2b'); g.fillStyle = gr; g.fillRect(0, 0, 256, 64) }), toneMapped: false }),
    beanBag: new THREE.MeshStandardMaterial({ color: '#5a68b8', roughness: 0.92 }),
    neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 3), toneMapped: false }),
    violetLed: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 3), toneMapped: false }),
    ceilGrey: new THREE.MeshStandardMaterial({ color: '#7c7f86', roughness: 0.95 }),
    ceilViolet: new THREE.MeshStandardMaterial({ color: '#3a3880', roughness: 0.95 }),
    pink: new THREE.MeshStandardMaterial({ color: '#b04a86', roughness: 0.65 }),
    baffle: new THREE.MeshStandardMaterial({ color: '#4a4670', roughness: 0.9 }),
    neonGlyphs: [0, 1, 2].map((i) => new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#23244f'; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill()
      g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#9fb4ff'; g.shadowBlur = 24
      g.beginPath()
      if (i === 0) { g.moveTo(80, 80); g.lineTo(176, 176); g.moveTo(176, 80); g.lineTo(80, 176) }
      else if (i === 1) { g.rect(80, 80, 96, 96) }
      else { g.moveTo(128, 70); g.lineTo(184, 176); g.lineTo(72, 176); g.closePath() }
      g.stroke()
    }) })),
    mascotLogo: (() => { const t = new THREE.TextureLoader().load('/mascot-logo.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) })(),
    mascotSheet: (() => { const t = new THREE.TextureLoader().load('/mascot-sheet.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) })(),
    greenMascotFace: new THREE.MeshStandardMaterial({
      roughness: 0.55,
      map: canvasTex(256, 256, (g) => {
        g.fillStyle = '#98f294'; g.fillRect(0, 0, 256, 256)
        // Left smaller squinted eye + cheeky brow
        g.fillStyle = '#fffce8'; g.strokeStyle = '#181d22'; g.lineWidth = 7
        g.beginPath(); g.ellipse(90, 108, 30, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke()
        g.fillStyle = '#181d22'; g.beginPath(); g.arc(98, 108, 9, 0, Math.PI * 2); g.fill()
        g.strokeStyle = '#181d22'; g.lineWidth = 10; g.lineCap = 'round'
        g.beginPath(); g.moveTo(58, 74); g.lineTo(116, 86); g.stroke()
        // Right giant wide eye + high brow
        g.fillStyle = '#fffce8'; g.lineWidth = 7
        g.beginPath(); g.ellipse(166, 98, 42, 46, 0, 0, Math.PI * 2); g.fill(); g.stroke()
        g.fillStyle = '#181d22'; g.beginPath(); g.arc(178, 98, 12, 0, Math.PI * 2); g.fill()
        g.strokeStyle = '#181d22'; g.lineWidth = 8
        g.beginPath(); g.moveTo(140, 42); g.quadraticCurveTo(170, 32, 194, 46); g.stroke()
        // Wide goofy grin + single white tooth + pink tongue
        g.fillStyle = '#181d22'
        g.beginPath()
        g.moveTo(64, 152)
        g.quadraticCurveTo(128, 174, 192, 150)
        g.quadraticCurveTo(164, 214, 120, 212)
        g.quadraticCurveTo(78, 208, 64, 152)
        g.fill()
        // Single tooth
        g.fillStyle = '#ffffff'
        g.fillRect(132, 162, 22, 18)
        // Pink tongue
        g.fillStyle = '#ef6f6c'
        g.beginPath(); g.ellipse(112, 198, 26, 12, 0.25, 0, Math.PI * 2); g.fill()
      }),
    }),
    trapPlate,
    ceiling: new THREE.MeshStandardMaterial({ color: '#1a1b20', roughness: 0.9 }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4), toneMapped: false }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#bcd8f2', transparent: true, opacity: 0.24, roughness: 0.06, metalness: 0.12 }),
    waterJug: new THREE.MeshPhysicalMaterial({ color: '#4cc9f0', transparent: true, opacity: 0.6, roughness: 0.1, metalness: 0.05 }),
    frame: new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.35, metalness: 0.72 }),
    white: new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.4 }),
    blue: new THREE.MeshStandardMaterial({ color: '#2d5bd6', roughness: 0.6 }),
    yellow: new THREE.MeshStandardMaterial({ color: '#e8d84a', roughness: 0.6 }),
    purple: new THREE.MeshStandardMaterial({ color: '#8a5bd6', roughness: 0.6 }),
    black: new THREE.MeshStandardMaterial({ color: '#202126', roughness: 0.45, metalness: 0.25 }),
    pants: new THREE.MeshStandardMaterial({ color: '#262b38', roughness: 0.8 }),
    shoes: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 }),
    pastry: new THREE.MeshStandardMaterial({ color: '#d9913b', roughness: 0.75 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#2f8f4e', roughness: 0.85 }),
    pot: new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.65 }),
    screen: new THREE.MeshBasicMaterial({ map: makeScreenTex('ide'), toneMapped: false }),
    screens: [
      new THREE.MeshBasicMaterial({ map: makeScreenTex('ide'), toneMapped: false }),
      new THREE.MeshBasicMaterial({ map: makeScreenTex('jira'), toneMapped: false }),
      new THREE.MeshBasicMaterial({ map: makeScreenTex('teams'), toneMapped: false }),
    ],
    faces: FACE_SPECS.map(humanFaceMaterial),
    pingPongTop,
    telescopeScreen,
    fridgeDoor,
    rfidPad,
    cityWindowWall,
    stickyYellow: new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.7 }),
    cyan: new THREE.MeshStandardMaterial({ color: '#39c2d7', emissive: '#39c2d7', emissiveIntensity: 1.5 }),
    cyanMatte: new THREE.MeshStandardMaterial({ color: '#39c2d7', roughness: 0.4, metalness: 0.15 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#464547', roughness: 0.48, metalness: 0.25 }),
    logoWhite: new THREE.MeshBasicMaterial({ map: logoTexture('#ffffff'), toneMapped: false }),
    logoDark: new THREE.MeshBasicMaterial({ map: logoTexture(null, '#f4f4f4'), transparent: true, toneMapped: false }),
    logoChest: new THREE.MeshBasicMaterial({ map: logoTexture(null, '#f4f4f4'), transparent: true, toneMapped: false }),
    boxGeo: new THREE.BoxGeometry(1, 1, 1),
    sky: canvasTex(8, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256)
      gr.addColorStop(0, '#5f86c9'); gr.addColorStop(0.6, '#a9c4ea'); gr.addColorStop(1, '#f1e3cf')
      g.fillStyle = gr; g.fillRect(0, 0, 8, 256)
    }),
  }
}
export const assets = () => (cache ??= build())

export function numberTexture(n: string) {
  const idx = n === '0' ? 9 : Number(n) - 1
  const topic = (QUESTIONS[idx]?.topic ?? 'EPAM').toUpperCase()
  return canvasTex(512, 160, (g) => {
    g.fillStyle = '#0f1420'; g.fillRect(0, 0, 512, 160)
    g.strokeStyle = '#39c2d7'; g.lineWidth = 6; g.strokeRect(6, 6, 500, 148)
    g.fillStyle = '#39c2d7'; g.font = 'bold 72px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(`GATE ${n === '0' ? '10' : n}`, 256, 64, 470)
    g.fillStyle = '#cbd5e1'; g.font = 'bold 26px monospace'
    g.fillText(topic, 256, 122, 470)
  })
}

export function plaqueTexture(title: string, sub: string) {
  return canvasTex(512, 128, (g) => {
    g.fillStyle = '#0f1626'; g.fillRect(0, 0, 512, 128)
    g.strokeStyle = '#39c2d7'; g.lineWidth = 4; g.strokeRect(4, 4, 504, 120)
    g.fillStyle = '#39c2d7'; g.font = 'bold 38px Arial'; g.textAlign = 'left'; g.fillText(title, 26, 56)
    g.fillStyle = '#94a3b8'; g.font = '24px monospace'; g.fillText(sub, 26, 98)
  })
}
