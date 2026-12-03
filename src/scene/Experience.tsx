import { Canvas, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Office } from './Office.tsx'
import { Player } from './Player.tsx'
import { Ejection } from './Ejection.tsx'
import { Hands } from './Hands.tsx'

const isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return true
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
    const gpu = String(gl.getParameter(param))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
  } catch {
    return false
  }
})()

function SceneEnvironment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.55
    pmrem.dispose()
    return () => {
      scene.environment = null
      env.dispose()
    }
  }, [gl, scene])
  return null
}

export function Experience() {
  const [contextLost, setContextLost] = useState(false)

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 1.75]}
        camera={{ fov: 72, near: 0.08, far: 700, position: [10, 1.65, 10] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement
          dom.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            setContextLost(true)
          })
          dom.addEventListener('webglcontextrestored', () => setContextLost(false))
        }}
      >
        <fog attach="fog" args={['#c3d0e6', 90, 420]} />
        <SceneEnvironment />
        <Office />
        <Player />
        <Ejection />
        <Hands />
        {!isSoftwareGl && (
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.65} luminanceThreshold={1} mipmapBlur />
            <Vignette eskil={false} offset={0.22} darkness={0.48} />
          </EffectComposer>
        )}
      </Canvas>
      {contextLost && (
        <div className="overlay over">
          <h1>Graphics context paused</h1>
          <p>WebGL context was interrupted. Reload the page to re-enter the EPAM office.</p>
        </div>
      )}
    </div>
  )
}
