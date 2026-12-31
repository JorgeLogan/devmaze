import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { GameState } from './game'
import type { HeroId } from './heroes'
import { woodTexture } from './textures'

const damp = THREE.MathUtils.damp
const BONE = { color: '#e8dfc6', emissive: '#4a4030' }

/** Media luna del tajo, de punta a punta en diagonal. */
const slashShape = new THREE.Shape()
slashShape.absarc(0, 0, 0.75, -0.6, 2.2, false)
slashShape.quadraticCurveTo(0.76, 0.76, 0.75 * Math.cos(-0.6), 0.75 * Math.sin(-0.6))

const ATTACK_SECONDS = 1

/** Giro del brazo armado durante el ataque: levanta, descarga, aguanta la pose y vuelve. */
function swordArm(t: number) {
  const { lerp, smoothstep } = THREE.MathUtils
  if (t < 0.25) return lerp(0, -1.9, smoothstep(t, 0, 0.25))
  if (t < 0.4) return lerp(-1.9, 0.8, smoothstep(t, 0.25, 0.4))
  return lerp(0.8, 0, smoothstep(t, 0.75, 1))
}

interface SkeletonProps {
  position: [number, number, number]
  alive: boolean
  wounds: number
  /** Cambia a un número nuevo cada vez que este esqueleto golpea. */
  strike: number
}

/** Esqueleto que mira siempre al jugador. */
export function Skeleton({ position, alive, wounds, strike }: SkeletonProps) {
  const root = useRef<THREE.Group>(null)
  const seen = useRef(wounds)
  const shake = useRef(0)
  const body = useRef<THREE.Group>(null)
  const arm = useRef<THREE.Group>(null)
  const slash = useRef<THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>>(null)
  const lastStrike = useRef(strike)
  const attackTime = useRef(ATTACK_SECONDS)

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const g = root.current!
    if (seen.current !== wounds) {
      seen.current = wounds
      shake.current = 1
    }
    shake.current = damp(shake.current, 0, 7, dt)
    g.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z)
    g.rotation.z = Math.sin(clock.elapsedTime * 45) * shake.current * 0.2
    g.position.y = alive ? Math.sin(clock.elapsedTime * 2.2) * 0.02 : g.position.y
    if (lastStrike.current !== strike) {
      lastStrike.current = strike
      if (strike > 0) attackTime.current = 0
    }
    attackTime.current = Math.min(ATTACK_SECONDS, attackTime.current + dt)
    const t = attackTime.current / ATTACK_SECONDS
    arm.current!.rotation.x = swordArm(t)
    // Se echa hacia delante con el golpe.
    body.current!.position.z = Math.sin(t * Math.PI) * 0.3
    const flash = THREE.MathUtils.clamp((t - 0.27) / 0.45, 0, 1)
    slash.current!.visible = alive && flash > 0 && flash < 1
    slash.current!.material.opacity = (1 - flash) * 0.85
    slash.current!.rotation.z = 0.7 - Math.min(flash * 4, 1) * 0.9
    // Al morir se desploma.
    g.scale.y = damp(g.scale.y, alive ? 1 : 0, 6, dt)
    g.visible = g.scale.y > 0.02
  })

  return (
    <group ref={root} position={position}>
      <group ref={body}>
        <mesh position={[0, 1.42, 0]}>
          <sphereGeometry args={[0.2, 16, 12]} />
          <meshLambertMaterial {...BONE} />
        </mesh>
        <mesh position={[0, 1.25, 0.06]}>
          <boxGeometry args={[0.2, 0.12, 0.2]} />
          <meshLambertMaterial {...BONE} />
        </mesh>
        {[-0.075, 0.075].map((x) => (
          <group key={x} position={[x, 1.42, 0.165]}>
            <mesh>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshBasicMaterial color="#120806" />
            </mesh>
            <mesh position={[0, 0, 0.045]}>
              <sphereGeometry args={[0.022, 8, 6]} />
              <meshBasicMaterial color="#ff3b1f" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.88, 0]}>
          <boxGeometry args={[0.07, 0.62, 0.07]} />
          <meshLambertMaterial {...BONE} />
        </mesh>
        {[0.44, 0.38, 0.3].map((width, i) => (
          <mesh key={width} position={[0, 1.08 - i * 0.12, 0.03]}>
            <boxGeometry args={[width, 0.05, 0.2]} />
            <meshLambertMaterial {...BONE} />
          </mesh>
        ))}
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[0.3, 0.1, 0.16]} />
          <meshLambertMaterial {...BONE} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.11, 0.29, 0]}>
              <cylinderGeometry args={[0.04, 0.035, 0.58, 8]} />
              <meshLambertMaterial {...BONE} />
            </mesh>
            {/* El grupo gira desde el hombro; solo se anima el brazo de la espada. */}
            <group ref={side > 0 ? arm : undefined} position={[side * 0.24, 1.1, 0.03]}>
              <mesh position={[side * 0.06, -0.18, 0.09]} rotation={[-0.7, 0, side * 0.25]}>
                <cylinderGeometry args={[0.032, 0.032, 0.46, 8]} />
                <meshLambertMaterial {...BONE} />
              </mesh>
              {side > 0 && (
                <group position={[0.14, -0.3, 0.27]} rotation={[0.35, 0, -0.25]}>
                  <mesh position={[0, 0.36, 0]}>
                    <boxGeometry args={[0.07, 0.65, 0.02]} />
                    <meshLambertMaterial color="#8b7a66" emissive="#2a1d12" />
                  </mesh>
                  <mesh>
                    <boxGeometry args={[0.24, 0.05, 0.06]} />
                    <meshLambertMaterial color="#5b4326" />
                  </mesh>
                </group>
              )}
            </group>
          </group>
        ))}
      </group>
      <mesh ref={slash} position={[-0.1, 0.95, 0.85]} visible={false}>
        <shapeGeometry args={[slashShape, 24]} />
        <meshBasicMaterial color="#ffe3cf" transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

/** Espectro encapuchado tras una barrera mágica. */
export function Guardian({ position, present, alongX }: { position: [number, number, number]; present: boolean; alongX: boolean }) {
  const root = useRef<THREE.Group>(null)
  const ghost = useRef<THREE.Group>(null)
  const barrier = useRef<THREE.MeshBasicMaterial>(null)

  useFrame(({ camera, clock }, delta) => {
    const t = clock.elapsedTime
    const g = root.current!
    const scale = damp(g.scale.x, present ? 1 : 0, 4, Math.min(delta, 0.1))
    g.scale.setScalar(scale)
    g.visible = scale > 0.02
    ghost.current!.position.y = Math.sin(t * 1.6) * 0.06
    ghost.current!.rotation.y =
      Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z) - g.rotation.y
    barrier.current!.opacity = 0.24 + Math.sin(t * 2.5) * 0.07
  })

  return (
    <group ref={root} position={position} rotation-y={alongX ? Math.PI / 2 : 0}>
      <group ref={ghost}>
        <mesh position={[0, 0.72, 0]}>
          <coneGeometry args={[0.46, 1.3, 14]} />
          <meshLambertMaterial color="#3b2a63" emissive="#1a1035" />
        </mesh>
        <mesh position={[0, 1.36, 0]}>
          <sphereGeometry args={[0.25, 16, 12]} />
          <meshLambertMaterial color="#4a3578" emissive="#20143f" />
        </mesh>
        <mesh position={[0, 1.34, 0.09]}>
          <sphereGeometry args={[0.19, 16, 12]} />
          <meshBasicMaterial color="#07040f" />
        </mesh>
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} position={[x, 1.37, 0.265]}>
            <sphereGeometry args={[0.028, 8, 6]} />
            <meshBasicMaterial color="#d9a6ff" />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 1, 0]}>
        <planeGeometry args={[2, 2]} />
        <meshBasicMaterial ref={barrier} color="#a45cff" transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {[0.72, 0.88].map((radius) => (
        <mesh key={radius} position={[0, 1, 0]}>
          <torusGeometry args={[radius, 0.012, 6, 48]} />
          <meshBasicMaterial color="#d9a6ff" />
        </mesh>
      ))}
    </group>
  )
}

export function DroppedArrows({ position, count }: { position: [number, number, number]; count: number }) {
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[(i - 0.5) * 0.25, 0.04, 0]} rotation={[0, i * 0.7 + 0.3, 0]}>
          <Arrow />
        </group>
      ))}
    </group>
  )
}

/** Flecha tumbada que apunta hacia -z. */
function Arrow() {
  return (
    <>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.018, 0.018, 0.7, 6]} />
        <meshLambertMaterial color="#c49a5e" emissive="#3a2810" />
      </mesh>
      <mesh position={[0, 0, -0.4]} rotation-x={-Math.PI / 2}>
        <coneGeometry args={[0.045, 0.12, 6]} />
        <meshLambertMaterial color="#d5dae0" emissive="#33373c" />
      </mesh>
      <mesh position={[0, 0, 0.3]}>
        <boxGeometry args={[0.1, 0.01, 0.14]} />
        <meshLambertMaterial color="#b3402e" emissive="#3a100a" />
      </mesh>
    </>
  )
}

/** Flecha o bola de fuego que vuela hasta el objetivo. */
export function Projectile({ hero, from, to }: { hero: HeroId; from: THREE.Vector3Tuple; to: THREE.Vector3Tuple }) {
  const ref = useRef<THREE.Group>(null)
  const progress = useRef(0)
  const path = useRef({ from: new THREE.Vector3(...from), to: new THREE.Vector3(...to) })

  useFrame((_, delta) => {
    const g = ref.current!
    const { from: origin, to: target } = path.current
    progress.current += (Math.min(delta, 0.1) * 14) / Math.max(origin.distanceTo(target), 1)
    g.visible = progress.current < 1
    g.position.lerpVectors(origin, target, Math.min(progress.current, 1))
    // El modelo apunta a -z y lookAt orienta +z: se mira hacia el origen.
    g.lookAt(origin)
  })

  return (
    <group ref={ref} position={from}>
      {hero === 'archer' ? (
        <Arrow />
      ) : (
        <>
          <mesh>
            <sphereGeometry args={[0.13, 14, 10]} />
            <meshBasicMaterial color="#e6faff" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.24, 14, 10]} />
            <meshBasicMaterial color="#4fb8ff" transparent opacity={0.45} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  )
}

function Blade({ length }: { length: number }) {
  // Una sola pieza recta, con la punta biselada en la propia hoja.
  const shape = useMemo(() => {
    const half = 0.032
    const s = new THREE.Shape()
    s.moveTo(-half, 0)
    s.lineTo(-half, length - 0.05)
    s.lineTo(0, length)
    s.lineTo(half, length - 0.05)
    s.lineTo(half, 0)
    return s
  }, [length])

  return (
    <>
      <mesh position={[0, 0, -0.007]}>
        <extrudeGeometry args={[shape, { depth: 0.014, bevelEnabled: false }]} />
        <meshLambertMaterial color="#cfd6de" emissive="#3c4147" />
      </mesh>
      {/* Acanaladura central */}
      <mesh position={[0, length * 0.42, 0.0075]}>
        <planeGeometry args={[0.012, length * 0.75]} />
        <meshLambertMaterial color="#8d97a3" emissive="#23272c" />
      </mesh>
      <mesh>
        <boxGeometry args={[0.2, 0.04, 0.05]} />
        <meshLambertMaterial color="#d6a640" emissive="#3d2c0c" />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.17, 8]} />
        <meshLambertMaterial color="#5a3518" emissive="#1c0f06" />
      </mesh>
    </>
  )
}

const WEAPONS: Record<HeroId, () => React.ReactNode> = {
  warrior: () => <Blade length={0.5} />,
  thief: () => <Blade length={0.24} />,
  archer: () => (
    <group position={[0, 0.14, 0]} rotation-y={-1.1} scale={0.6}>
      <mesh rotation-z={-Math.PI / 2}>
        <torusGeometry args={[0.36, 0.018, 8, 28, Math.PI]} />
        <meshLambertMaterial color="#9a6431" emissive="#2c1a0a" />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.004, 0.004, 0.72, 4]} />
        <meshBasicMaterial color="#d8d0bd" />
      </mesh>
    </group>
  ),
  mage: () => (
    <>
      <mesh>
        <cylinderGeometry args={[0.022, 0.03, 0.95, 8]} />
        <meshLambertMaterial map={woodTexture} emissive="#1c0f06" />
      </mesh>
      <mesh position={[0, 0.54, 0]}>
        <icosahedronGeometry args={[0.075, 0]} />
        <meshBasicMaterial color="#8fdcff" />
      </mesh>
      <mesh position={[0, 0.54, 0]}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshBasicMaterial color="#4fb8ff" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </>
  ),
}

/** El arma en la mano, pegada a la cámara. */
export function HeldWeapon({ hero, attack }: { hero: HeroId; attack: GameState['attack'] }) {
  const { size } = useThree()
  const root = useRef<THREE.Group>(null)
  const hand = useRef<THREE.Group>(null)
  const last = useRef(attack?.id)
  const swing = useRef(0)
  const side = size.width < size.height ? 0.2 : 0.45
  const Weapon = WEAPONS[hero]

  // Se monta después de la cámara: copia la pose ya actualizada de este fotograma.
  useFrame(({ camera, clock }, delta) => {
    root.current!.position.copy(camera.position)
    root.current!.quaternion.copy(camera.quaternion)
    if (last.current !== attack?.id) {
      last.current = attack?.id
      swing.current = 1
    }
    swing.current = Math.max(0, swing.current - Math.min(delta, 0.1) * 3.5)
    const s = Math.sin(swing.current * Math.PI)
    const melee = hero === 'warrior' || hero === 'thief'
    hand.current!.position.set(side, -0.36 + Math.sin(clock.elapsedTime * 1.8) * 0.008, -0.8 - s * (melee ? 0.35 : -0.12))
    // Las hojas se sostienen rectas; el arco y el báculo, algo inclinados.
    if (melee) hand.current!.rotation.set(-0.1 - s * 1.25, 0, s * 0.6)
    else hand.current!.rotation.set(-0.25 - s * 0.3, 0, 0.22)
  })

  return (
    <group ref={root}>
      <group ref={hand}>
        <Weapon />
      </group>
    </group>
  )
}
