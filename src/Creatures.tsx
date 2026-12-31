import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { ARROW, BOW, createArm, DAGGER, DRAW_LENGTH, drawRope, JEWEL, ROPE, STAFF, SWORD } from './arms'
import type { GameState } from './game'
import type { HeroId } from './heroes'
import { createGuardianMaterials, createOrb } from './mist'

const damp = THREE.MathUtils.damp
const BONE = { color: '#e8dfc6', emissive: '#4a4030' }

/** Media luna del tajo, de punta a punta en diagonal. */
const slashShape = new THREE.Shape()
slashShape.absarc(0, 0, 0.75, -0.6, 2.2, false)
slashShape.quadraticCurveTo(0.76, 0.76, 0.75 * Math.cos(-0.6), 0.75 * Math.sin(-0.6))

const ATTACK_SECONDS = 1
/** Lo que tarda un guardián en deshacerse en bruma. */
const VANISH_SECONDS = 1.8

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
  /** 0 = entero, 1 = deshecho del todo. */
  const gone = useRef(present ? 0 : 1)
  const [materials] = useState(createGuardianMaterials)
  useEffect(() => () => materials.dispose(), [materials])

  useFrame(({ camera, clock }, delta) => {
    const t = clock.elapsedTime
    const g = root.current!
    gone.current = present ? 0 : Math.min(gone.current + Math.min(delta, 0.1) / VANISH_SECONDS, 1)
    g.visible = gone.current < 1
    materials.update(t, gone.current)
    ghost.current!.position.y = Math.sin(t * 1.6) * 0.06 + gone.current * 0.2
    ghost.current!.rotation.y =
      Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z) - g.rotation.y
  })

  return (
    <group ref={root} position={position} rotation-y={alongX ? Math.PI / 2 : 0}>
      <group ref={ghost}>
        <mesh position={[0, 0.72, 0]} material={materials.robe}>
          <coneGeometry args={[0.46, 1.3, 14]} />
        </mesh>
        <mesh position={[0, 1.36, 0]} material={materials.hood}>
          <sphereGeometry args={[0.25, 16, 12]} />
        </mesh>
        <mesh position={[0, 1.34, 0.09]} material={materials.face}>
          <sphereGeometry args={[0.19, 16, 12]} />
        </mesh>
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} position={[x, 1.37, 0.265]} material={materials.eyes}>
            <sphereGeometry args={[0.028, 8, 6]} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 1, 0]} material={materials.barrier}>
        <planeGeometry args={[2, 2]} />
      </mesh>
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

/** Flecha tumbada que apunta hacia -z, centrada en su asta. */
function Arrow() {
  return (
    <group scale={0.55} position={[-0.01, -0.045, -0.2]}>
      <mesh {...ARROW} />
    </group>
  )
}

/** Flecha o bola de fuego que vuela hasta el objetivo. */
export function Projectile({ hero, from, to }: { hero: HeroId; from: THREE.Vector3Tuple; to: THREE.Vector3Tuple }) {
  const ref = useRef<THREE.Group>(null)
  const progress = useRef(0)
  const wait = useRef(hero === 'archer' ? DRAW_SECONDS : 0)
  const path = useRef({ from: new THREE.Vector3(...from), to: new THREE.Vector3(...to) })

  useFrame((_, delta) => {
    const g = ref.current!
    const { from: origin, to: target } = path.current
    wait.current -= Math.min(delta, 0.1)
    if (wait.current > 0) return
    progress.current += (Math.min(delta, 0.1) * 14) / Math.max(origin.distanceTo(target), 1)
    g.visible = progress.current < 1
    g.position.lerpVectors(origin, target, Math.min(progress.current, 1))
    // El modelo apunta a -z y lookAt orienta +z: se mira hacia el origen.
    g.lookAt(origin)
  })

  return (
    <group ref={ref} position={from} visible={false}>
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

/** El codo, fijo respecto a la cámara y siempre fuera de la vista. */
const ELBOW = { side: 0.14, y: -0.72, z: -0.3 }
const elbow = new THREE.Vector3()
const gripAt = new THREE.Vector3()
const twist = new THREE.Quaternion()

/** Lo que tarda el arquero en tensar, y en poner otra flecha tras soltar. */
const DRAW_SECONDS = 0.14
const RELOAD_SECONDS = 0.45

/** El arco, con la flecha puesta mientras queden. */
function Bow({ attack, arrows }: { attack: GameState['attack']; arrows: number | null }) {
  const arrow = useRef<THREE.Group>(null)
  const last = useRef(attack?.id)
  const since = useRef(Infinity)

  useFrame((_, delta) => {
    since.current += Math.min(delta, 0.1)
    if (last.current !== attack?.id) {
      last.current = attack?.id
      since.current = 0
    }
    const drawing = since.current < DRAW_SECONDS
    const loose = since.current - DRAW_SECONDS
    // Se tensa, suelta y la cuerda vibra hasta pararse.
    const pull = drawing ? 0.5 * (since.current / DRAW_SECONDS) : loose < 1 ? 0.07 * Math.exp(-loose * 9) * Math.sin(loose * 70) : 0
    drawRope(pull)
    const slide = Math.max(0, 1 - (loose - RELOAD_SECONDS) / 0.2)
    arrow.current!.visible = drawing || (loose > RELOAD_SECONDS && arrows !== 0)
    arrow.current!.position.z = (pull - 1) * DRAW_LENGTH + (drawing ? 0 : slide * 0.35)
  })

  return (
    <>
      <mesh {...BOW} />
      <mesh {...ROPE} frustumCulled={false} />
      <group ref={arrow}>
        <mesh {...ARROW} />
      </group>
    </>
  )
}

/** La mano que empuña, unida al codo por el antebrazo. */
const GRIPS: Record<HeroId, { at: THREE.Vector3Tuple; scale: number }> = {
  warrior: { at: [0, -0.1, 0], scale: 0.72 },
  thief: { at: [0, -0.1, 0], scale: 0.72 },
  archer: { at: [0, 0, 0], scale: 0.62 },
  mage: { at: [0, -0.06, 0], scale: 0.68 },
}

function Orb({ position }: { position: THREE.Vector3 }) {
  const [orb] = useState(() => createOrb(0.55))
  useEffect(() => () => orb.dispose(), [orb])
  useFrame(({ clock }) => orb.update(clock.elapsedTime))

  return (
    <mesh position={position} material={orb.material}>
      <planeGeometry args={[orb.size, orb.size]} />
    </mesh>
  )
}

function Staff() {
  return (
    // Girado dentro del puño para que el gancho se vea de perfil.
    <group rotation-y={1.1}>
      <mesh {...STAFF} />
      <Orb position={JEWEL} />
    </group>
  )
}

/** El arma en la mano, pegada a la cámara. */
export function HeldWeapon({ hero, attack, arrows }: Pick<GameState, 'hero' | 'attack' | 'arrows'>) {
  const { size } = useThree()
  const root = useRef<THREE.Group>(null)
  const hand = useRef<THREE.Group>(null)
  const last = useRef(attack?.id)
  const swing = useRef(0)
  const side = size.width < size.height ? 0.2 : 0.45
  const grip = GRIPS[hero]
  const arm = useMemo(() => createArm(hero), [hero])
  useEffect(() => () => arm.dispose(), [arm])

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
    else hand.current!.rotation.set(-0.25 - s * 0.3, 0, hero === 'mage' ? 0.12 : 0.22)

    // El codo, visto desde la mano: el antebrazo lo sigue esté donde esté.
    elbow.set(side + ELBOW.side, ELBOW.y + s * (melee ? 0.35 : 0), ELBOW.z).sub(hand.current!.position)
    elbow.applyQuaternion(twist.copy(hand.current!.quaternion).invert())
    arm.reach(elbow.sub(gripAt.set(...grip.at)).divideScalar(grip.scale))
  })

  return (
    <group ref={root}>
      <group ref={hand}>
        <group position={grip.at} scale={grip.scale}>
          {hero === 'warrior' && <mesh {...SWORD} />}
          {hero === 'thief' && <mesh {...DAGGER} />}
          {hero === 'archer' && <Bow attack={attack} arrows={arrows} />}
          {hero === 'mage' && <Staff />}
          <mesh geometry={arm.geometry} material={arm.material} frustumCulled={false} />
        </group>
      </group>
    </group>
  )
}
