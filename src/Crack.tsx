import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { crackGlowTexture, crackTexture } from './textures'

interface CrackProps {
  position: [number, number, number]
  angle: number
  found: boolean
  glowing: boolean
  onClick: () => void
}

/** Grieta en la pared. Al abrirla queda un hueco con el libro dentro. */
export function Crack({ position, angle, found, glowing, onClick }: CrackProps) {
  const glow = useRef<THREE.MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    if (glow.current) glow.current.opacity = 0.65 + Math.sin(clock.elapsedTime * 3) * 0.3
  })

  return (
    <group position={position} rotation-y={angle} onClick={onClick}>
      <mesh>
        <planeGeometry args={[1.5, 1.5]} />
        <meshBasicMaterial map={crackTexture} transparent depthWrite={false} />
      </mesh>
      {glowing && !found && (
        <mesh position={[0, 0, 0.004]}>
          <planeGeometry args={[1.5, 1.5]} />
          <meshBasicMaterial ref={glow} map={crackGlowTexture} transparent depthWrite={false} fog={false} />
        </mesh>
      )}
      {found && (
        <>
          <mesh position={[0, 0, 0.008]} scale={[1, 0.8, 1]}>
            <circleGeometry args={[0.36, 9]} />
            <meshBasicMaterial color="#080504" />
          </mesh>
          <group position={[0, -0.02, 0.05]} rotation-z={0.12}>
            <mesh>
              <boxGeometry args={[0.3, 0.38, 0.07]} />
              <meshLambertMaterial color="#8c2f24" emissive="#3a0f0a" />
            </mesh>
            <mesh position={[0.012, 0, 0]}>
              <boxGeometry args={[0.3, 0.34, 0.05]} />
              <meshLambertMaterial color="#efe3c4" emissive="#3d3524" />
            </mesh>
            <mesh position={[0, 0.03, 0.037]}>
              <circleGeometry args={[0.06, 4]} />
              <meshBasicMaterial color="#ffd866" />
            </mesh>
          </group>
        </>
      )}
    </group>
  )
}
