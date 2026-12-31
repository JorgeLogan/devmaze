import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { cellAt, cellInFront, cellKey, DELTAS, isSolid, type GameState } from './game'
import { DroppedArrows, Guardian, HeldWeapon, Projectile, Skeleton } from './Creatures'
import { HEROES } from './heroes'
import { Crack } from './Crack'
import { CHEST, CRACK, DOOR_CLOSED, DOOR_OPEN, ENEMY, EXIT, GUARDIAN, LEVELS, TORCH } from './levels'
import { ceilingTexture, floorTexture, wallTexture, woodTexture } from './textures'

const CELL = 2
const HEIGHT = 2
const EYE = 1.1
/** Luces reales a la vez. El resto de antorchas solo pinta la llama: así va fluido en móvil. */
const MAX_LIGHTS = 4

const damp = THREE.MathUtils.damp

function cellsOf(map: number[][], match: (cell: number) => boolean) {
  const cells: { x: number; y: number }[] = []
  map.forEach((row, y) => row.forEach((cell, x) => match(cell) && cells.push({ x, y })))
  return cells
}

/** Cámara en primera persona que persigue la posición lógica del jugador. */
function PlayerCamera({ x, y, turns }: { x: number; y: number; turns: number }) {
  const { camera, size } = useThree()
  const pose = useRef({ x: x * CELL, z: y * CELL, angle: (-turns * Math.PI) / 2 })

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    // En vertical hace falta más ángulo para ver algo a los lados.
    // oxlint-disable-next-line react/immutability -- la cámara de three.js se modifica directamente
    cam.fov = size.width < size.height ? 88 : 68
    cam.updateProjectionMatrix()
  }, [camera, size])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const p = pose.current
    p.x = damp(p.x, x * CELL, 11, dt)
    p.z = damp(p.z, y * CELL, 11, dt)
    p.angle = damp(p.angle, (-turns * Math.PI) / 2, 11, dt)
    // Un poco retrasada dentro de la celda, para ver mejor lo que hay delante.
    const back = 0.6
    camera.position.set(p.x + Math.sin(p.angle) * back, EYE, p.z + Math.cos(p.angle) * back)
    camera.rotation.set(0, p.angle, 0)
  })

  return <pointLight position={[x * CELL, EYE + 0.3, y * CELL]} color="#ffd9a8" intensity={2.2} distance={7} decay={1.6} />
}

function Walls({ map }: { map: number[][] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const cells = useMemo(() => cellsOf(map, isSolid), [map])

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4()
    cells.forEach((c, i) => ref.current!.setMatrixAt(i, matrix.makeTranslation(c.x * CELL, HEIGHT / 2, c.y * CELL)))
    ref.current!.instanceMatrix.needsUpdate = true
    ref.current!.computeBoundingSphere()
  }, [cells])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cells.length]}>
      <boxGeometry args={[CELL, HEIGHT, CELL]} />
      <meshLambertMaterial map={wallTexture} bumpMap={wallTexture} bumpScale={2} />
    </instancedMesh>
  )
}

function Slab({ map, texture, y, up }: { map: number[][]; texture: THREE.Texture; y: number; up: boolean }) {
  const cols = map[0].length
  const rows = map.length
  const tiled = useMemo(() => {
    const t = texture.clone()
    t.repeat.set(cols, rows)
    return t
  }, [texture, cols, rows])
  useEffect(() => () => tiled.dispose(), [tiled])

  return (
    <mesh position={[((cols - 1) * CELL) / 2, y, ((rows - 1) * CELL) / 2]} rotation-x={up ? -Math.PI / 2 : Math.PI / 2}>
      <planeGeometry args={[cols * CELL, rows * CELL]} />
      <meshLambertMaterial map={tiled} bumpMap={tiled} bumpScale={2} />
    </mesh>
  )
}

function Door({ x, y, open, alongX }: { x: number; y: number; open: boolean; alongX: boolean }) {
  const panel = useRef<THREE.Group>(null)
  const height = 1.7
  const openY = 1.52

  useFrame((_, dt) => {
    const p = panel.current!.position
    p.y = damp(p.y, open ? openY : 0, 3.5, Math.min(dt, 0.1))
  })

  return (
    <group position={[x * CELL, 0, y * CELL]} rotation-y={alongX ? Math.PI / 2 : 0}>
      {[-0.88, 0.88].map((px) => (
        <mesh key={px} position={[px, HEIGHT / 2, 0]}>
          <boxGeometry args={[0.24, HEIGHT, 0.5]} />
          <meshLambertMaterial map={ceilingTexture} />
        </mesh>
      ))}
      <mesh position={[0, 1.85, 0]}>
        <boxGeometry args={[1.55, 0.3, 0.5]} />
        <meshLambertMaterial map={ceilingTexture} />
      </mesh>
      <group ref={panel}>
        <mesh position={[0, height / 2, 0]}>
          <boxGeometry args={[1.52, height, 0.14]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>
        {[0.35, 1.35].map((py) => (
          <mesh key={py} position={[0, py, 0]}>
            <boxGeometry args={[1.52, 0.12, 0.19]} />
            <meshLambertMaterial color="#5b5f66" />
          </mesh>
        ))}
        <mesh position={[0.5, 0.85, 0]}>
          <boxGeometry args={[0.2, 0.26, 0.22]} />
          <meshLambertMaterial color="#d6a640" />
        </mesh>
      </group>
    </group>
  )
}

function Chest({ x, y, open, angle }: { x: number; y: number; open: boolean; angle: number }) {
  const lid = useRef<THREE.Group>(null)
  const key = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    lid.current!.rotation.x = damp(lid.current!.rotation.x, open ? -1.9 : 0, 6, dt)
    // La llave sale flotando y desaparece.
    const k = key.current!
    if (open && k.scale.x > 0.01) {
      k.visible = true
      k.position.y += dt * 0.7
      k.rotation.y += dt * 5
      k.scale.setScalar(Math.max(0, k.scale.x - dt * 0.6))
    } else k.visible = false
  })

  return (
    <group position={[x * CELL, 0, y * CELL]} rotation-y={angle}>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[1, 0.5, 0.64]} />
        <meshLambertMaterial map={woodTexture} />
      </mesh>
      {[-0.4, 0.4].map((px) => (
        <mesh key={px} position={[px, 0.25, 0]}>
          <boxGeometry args={[0.1, 0.52, 0.68]} />
          <meshLambertMaterial color="#d6a640" />
        </mesh>
      ))}
      <group ref={lid} position={[0, 0.5, -0.32]}>
        <mesh position={[0, 0.12, 0.32]}>
          <boxGeometry args={[1.04, 0.24, 0.68]} />
          <meshLambertMaterial map={woodTexture} />
        </mesh>
        <mesh position={[0, 0.03, 0.67]}>
          <boxGeometry args={[0.18, 0.22, 0.06]} />
          <meshLambertMaterial color="#f0c050" />
        </mesh>
      </group>
      <group ref={key} position={[0, 0.6, 0]} visible={false}>
        <mesh position={[0, 0.16, 0]}>
          <torusGeometry args={[0.1, 0.03, 8, 16]} />
          <meshBasicMaterial color="#ffd866" />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <boxGeometry args={[0.05, 0.3, 0.05]} />
          <meshBasicMaterial color="#ffd866" />
        </mesh>
        <mesh position={[0.07, -0.18, 0]}>
          <boxGeometry args={[0.12, 0.05, 0.05]} />
          <meshBasicMaterial color="#ffd866" />
        </mesh>
      </group>
    </group>
  )
}

/** Caras de cada celda de ese tipo que dan a un hueco. */
function openFaces(map: number[][], wanted: number) {
  return cellsOf(map, (c) => c === wanted).flatMap(({ x, y }) =>
    DELTAS.flatMap(([dx, dy], dir) =>
      isSolid(cellAt(map, x + dx, y + dy)) ? [] : [{ id: `${x},${y},${dir}`, x, y, dx, dy, angle: Math.atan2(dx, dy) }],
    ),
  )
}

interface TorchSpot {
  id: string
  position: THREE.Vector3
  light: THREE.Vector3
  angle: number
}

function torchSpots(map: number[][]): TorchSpot[] {
  return openFaces(map, TORCH).map(({ id, x, y, dx, dy, angle }) => {
    const at = (d: number, h: number) => new THREE.Vector3((x + dx * d) * CELL, h, (y + dy * d) * CELL)
    return { id, position: at(0.5, 1.15), light: at(0.72, 1.55), angle }
  })
}

function Torches({ map }: { map: number[][] }) {
  const spots = useMemo(() => torchSpots(map), [map])
  const flames = useRef<(THREE.Group | null)[]>([])
  const lights = useRef<(THREE.PointLight | null)[]>([])

  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime
    const flicker = (i: number) => 1 + Math.sin(t * 11 + i * 4) * 0.08 + Math.sin(t * 23 + i * 7) * 0.05

    flames.current.forEach((flame, i) => flame?.scale.set(1, flicker(i) * 1.1, 1))

    const near = spots
      .map((spot, i) => ({ spot, i, d: spot.light.distanceTo(camera.position) }))
      .sort((a, b) => a.d - b.d)
    // Cada luz se apaga al acercarse al puesto de relevo, para que el cambio no dé un salto.
    const cutoff = near[MAX_LIGHTS]?.d ?? Infinity
    lights.current.forEach((light, slot) => {
      if (!light) return
      const torch = near[slot]
      if (!torch) {
        light.intensity = 0
        return
      }
      light.position.copy(torch.spot.light)
      light.intensity = 9 * flicker(torch.i) * Math.min(1, (cutoff - torch.d) / 1.5)
    })
  })

  return (
    <>
      {Array.from({ length: MAX_LIGHTS }, (_, i) => (
        <pointLight key={i} ref={(l) => void (lights.current[i] = l)} color="#ff8a35" distance={9} decay={1.6} intensity={0} />
      ))}
      {spots.map((spot, i) => (
        <group key={spot.id} position={spot.position} rotation-y={spot.angle}>
          <mesh position={[0, 0, 0.1]} rotation-x={0.35}>
            <cylinderGeometry args={[0.055, 0.03, 0.5, 8]} />
            <meshLambertMaterial color="#6b4423" />
          </mesh>
          <group ref={(g) => void (flames.current[i] = g)} position={[0, 0.24, 0.19]}>
            <mesh position={[0, 0.12, 0]}>
              <coneGeometry args={[0.1, 0.32, 8]} />
              <meshBasicMaterial color="#ff6a10" transparent opacity={0.5} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.07, 0]}>
              <coneGeometry args={[0.055, 0.2, 8]} />
              <meshBasicMaterial color="#ffe28a" />
            </mesh>
          </group>
        </group>
      ))}
    </>
  )
}

function Exit({ x, y }: { x: number; y: number }) {
  const portal = useRef<THREE.Group>(null)
  useFrame((_, dt) => void (portal.current!.rotation.y += dt * 0.8))
  return (
    <group position={[x * CELL, 1, y * CELL]}>
      <group ref={portal}>
        <mesh>
          <torusGeometry args={[0.6, 0.06, 10, 40]} />
          <meshBasicMaterial color="#9fe8ff" />
        </mesh>
        <mesh>
          <circleGeometry args={[0.57, 40]} />
          <meshBasicMaterial color="#38a9ff" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <pointLight color="#4fb8ff" intensity={6} distance={7} decay={1.6} />
    </group>
  )
}

interface DungeonProps {
  game: GameState
  playing: boolean
  onInteract: () => void
}

export function Dungeon({ game, playing, onInteract }: DungeonProps) {
  const { map, attack } = game
  // Del mapa original, para seguir pintando a los vencidos mientras desaparecen.
  const original = LEVELS[game.levelIndex].map
  const enemies = cellsOf(original, (c) => c === ENEMY)
  const guardians = cellsOf(original, (c) => c === GUARDIAN)
  const doors = cellsOf(map, (c) => c === DOOR_CLOSED || c === DOOR_OPEN)
  const chests = cellsOf(map, (c) => c === CHEST)
  const exits = cellsOf(map, (c) => c === EXIT)

  return (
    <>
      <color attach="background" args={['#050403']} />
      <fog attach="fog" args={['#050403', 4, 17]} />
      <ambientLight color="#8a93b5" intensity={0.45} />
      <PlayerCamera x={game.x} y={game.y} turns={game.turns} />
      <Walls map={map} />
      <Slab map={map} texture={floorTexture} y={0} up />
      <Slab map={map} texture={ceilingTexture} y={HEIGHT} up={false} />
      <Torches map={map} />
      {doors.map(({ x, y }) => (
        <Door
          key={cellKey(x, y)}
          x={x}
          y={y}
          open={map[y][x] === DOOR_OPEN}
          alongX={isSolid(cellAt(map, x, y - 1)) && isSolid(cellAt(map, x, y + 1))}
        />
      ))}
      {chests.map(({ x, y }) => {
        // El cofre mira hacia su primer hueco libre.
        const [dx, dy] = DELTAS.find(([ox, oy]) => !isSolid(cellAt(map, x + ox, y + oy))) ?? DELTAS[2]
        return (
          <Chest key={cellKey(x, y)} x={x} y={y} open={game.openedChests.has(cellKey(x, y))} angle={Math.atan2(dx, dy)} />
        )
      })}
      {openFaces(original, CRACK).map(({ id, x, y, dx, dy, angle }) => (
        <Crack
          key={id}
          position={[(x + dx * 0.505) * CELL, 1.05, (y + dy * 0.505) * CELL]}
          angle={angle}
          found={game.foundBooks.has(cellKey(x, y))}
          glowing={game.hero === 'thief'}
          onClick={() => {
            // Solo se alcanza la que tienes justo delante.
            const front = cellInFront(game)
            if (playing && front.x === x && front.y === y) onInteract()
          }}
        />
      ))}
      {enemies.map(({ x, y }) => (
        <Skeleton
          key={cellKey(x, y)}
          position={[x * CELL, 0, y * CELL]}
          alive={map[y][x] === ENEMY}
          wounds={game.wounds[cellKey(x, y)] ?? 0}
          strike={game.strike?.by === cellKey(x, y) ? game.strike.id : 0}
        />
      ))}
      {guardians.map(({ x, y }) => (
        <Guardian
          key={cellKey(x, y)}
          position={[x * CELL, 0, y * CELL]}
          present={map[y][x] === GUARDIAN}
          alongX={isSolid(cellAt(map, x, y - 1)) && isSolid(cellAt(map, x, y + 1))}
        />
      ))}
      {Object.entries(game.drops).map(([key, count]) => {
        const [x, y] = key.split(',').map(Number)
        return <DroppedArrows key={key} position={[x * CELL, 0, y * CELL]} count={count} />
      })}
      {attack && HEROES[game.hero].range > 1 && (
        <Projectile
          key={attack.id}
          hero={game.hero}
          from={[game.x * CELL, 0.95, game.y * CELL]}
          to={[attack.x * CELL, 1.05, attack.y * CELL]}
        />
      )}
      {playing && <HeldWeapon hero={game.hero} attack={attack} arrows={game.arrows} />}
      {exits.map(({ x, y }) => (
        <Exit key={cellKey(x, y)} x={x} y={y} />
      ))}
    </>
  )
}
