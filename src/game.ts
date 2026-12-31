import { HEROES, type HeroId } from './heroes'
import type { MessageKey } from './i18n'
import { CHEST, CRACK, DOOR_CLOSED, DOOR_OPEN, ENEMY, EXIT, FLOOR, GUARDIAN, TORCH, WALL, type Level } from './levels'
import { isCorrect, RIDDLES, riddlesOf } from './riddles'

/** Reglas del juego, sin React ni three.js. */

export const ENEMY_LIFE = 2

export interface GameState {
  levelIndex: number
  hero: HeroId
  /** Acertijo (índice en RIDDLES) de cada guardián y de cada grieta, por celda. */
  riddles: Readonly<Record<string, number>>
  map: number[][]
  x: number
  y: number
  /** Cuartos de vuelta acumulados (sin módulo, para girar siempre por el lado corto). */
  turns: number
  life: number
  arrows: number | null
  keys: number
  /** Golpes recibidos por cada enemigo, por celda. */
  wounds: Readonly<Record<string, number>>
  /** Flechas en el suelo, por celda. */
  drops: Readonly<Record<string, number>>
  openedChests: ReadonlySet<string>
  /** Grietas ya abiertas. */
  foundBooks: ReadonlySet<string>
  explored: ReadonlySet<string>
  steps: number
  won: boolean
  dead: boolean
  riddle: { x: number; y: number; index: number; fails: number } | null
  /** Libro abierto (índice en RIDDLES). */
  book: number | null
  /** Último ataque, para animarlo. */
  attack: { id: number; x: number; y: number } | null
  /** Último golpe de un enemigo y la celda desde la que lo dio, para animarlo. */
  strike: { id: number; by: string; dodged: boolean } | null
  /** Estado del azar: va en la partida para que las reglas sigan siendo puras. */
  luck: number
  message: MessageKey | null
}

export type Action =
  | { type: 'move'; forward: number; right: number }
  | { type: 'turn'; by: 1 | -1 }
  | { type: 'interact' }
  | { type: 'answer'; text: string }
  /** Cierra el pergamino abierto, sea acertijo o libro. */
  | { type: 'close' }
  | { type: 'load'; level: Level; index: number; hero: HeroId; seed: number }

export const DELTAS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const

export const cellKey = (x: number, y: number) => `${x},${y}`
export const cellAt = (map: number[][], x: number, y: number) => map[y]?.[x] ?? WALL
export const isSolid = (cell: number) => cell === WALL || cell === TORCH || cell === CRACK
export const isBlocked = (cell: number) =>
  isSolid(cell) || cell === DOOR_CLOSED || cell === CHEST || cell === ENEMY || cell === GUARDIAN
const blocksSight = (cell: number) => isSolid(cell) || cell === DOOR_CLOSED || cell === GUARDIAN
export const direction = (turns: number) => ((turns % 4) + 4) % 4

function withCell(map: number[][], x: number, y: number, cell: number) {
  const copy = map.map((row) => [...row])
  copy[y][x] = cell
  return copy
}

/** Descubre lo que rodea al jugador y el pasillo que tiene delante. */
function explore(s: GameState): GameState {
  const explored = new Set(s.explored)
  const reveal = (cx: number, cy: number) => {
    for (let y = cy - 1; y <= cy + 1; y++)
      for (let x = cx - 1; x <= cx + 1; x++) if (s.map[y]?.[x] !== undefined) explored.add(cellKey(x, y))
  }
  const [dx, dy] = DELTAS[direction(s.turns)]
  let { x, y } = s
  reveal(x, y)
  while (!blocksSight(cellAt(s.map, x + dx, y + dy))) {
    x += dx
    y += dy
    reveal(x, y)
  }
  return { ...s, explored }
}

/** Reparte acertijos distintos entre los guardianes, y a cada grieta el del guardián que le toca. */
function assignRiddles({ map, theme = 'dev' }: Level, seed: number) {
  const pool = riddlesOf(theme)
  const find = (wanted: number) =>
    map.flatMap((row, y) => row.flatMap((cell, x) => (cell === wanted ? [cellKey(x, y)] : [])))
  const guardians = find(GUARDIAN)
  const riddle = (n: number) => pool[(seed + n) % pool.length]
  return Object.fromEntries([
    ...guardians.map((key, n) => [key, riddle(n)]),
    ...find(CRACK).map((key, n) => [key, riddle(n % (guardians.length || pool.length))]),
  ]) as Record<string, number>
}

export function createGame(level: Level, levelIndex = 0, hero: HeroId = 'warrior', seed = 0): GameState {
  return explore({
    levelIndex,
    hero,
    riddles: assignRiddles(level, seed),
    map: level.map.map((row) => [...row]),
    x: level.start.x,
    y: level.start.y,
    turns: level.start.dir,
    life: HEROES[hero].life,
    arrows: HEROES[hero].arrows,
    keys: 0,
    wounds: {},
    drops: {},
    openedChests: new Set(),
    foundBooks: new Set(),
    explored: new Set(),
    steps: 0,
    won: false,
    dead: false,
    riddle: null,
    book: null,
    attack: null,
    strike: null,
    luck: seed,
    message: null,
  })
}

export function cellInFront(s: GameState) {
  const [dx, dy] = DELTAS[direction(s.turns)]
  const x = s.x + dx
  const y = s.y + dy
  return { x, y, cell: cellAt(s.map, x, y) }
}

/** Primer enemigo en línea recta al que llega el arma. */
function findTarget(s: GameState) {
  const [dx, dy] = DELTAS[direction(s.turns)]
  for (let distance = 1; distance <= HEROES[s.hero].range; distance++) {
    const x = s.x + dx * distance
    const y = s.y + dy * distance
    const cell = cellAt(s.map, x, y)
    if (cell === ENEMY) return { x, y, distance }
    if (isBlocked(cell)) return null
  }
  return null
}

export type Available = 'chest' | 'crack' | 'door' | 'locked' | 'riddle' | 'attack' | 'noArrows'

/** Qué haría el botón de acción ahora mismo, o null si no hay nada que hacer. */
export function availableAction(s: GameState): Available | null {
  const { x, y, cell } = cellInFront(s)
  if (cell === CHEST && !s.openedChests.has(cellKey(x, y))) return 'chest'
  if (cell === DOOR_CLOSED) return s.keys > 0 ? 'door' : 'locked'
  if (cell === GUARDIAN) return 'riddle'
  if (cell === CRACK) return 'crack'
  if (findTarget(s)) return s.arrows === 0 ? 'noArrows' : 'attack'
  return null
}

/** Siguiente número al azar, entre 0 y 1, y el estado con el que sacar el próximo (mulberry32). */
function roll(luck: number) {
  const next = (luck + 0x6d2b79f5) | 0
  let t = Math.imul(next ^ (next >>> 15), next | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return { value: ((t ^ (t >>> 14)) >>> 0) / 2 ** 32, luck: next }
}

/** Un enemigo ataca desde la celda `by`: quita una vida, salvo que el héroe lo esquive. */
function hurt(s: GameState, by: string, message: MessageKey): GameState {
  const { value, luck } = roll(s.luck)
  const dodged = value < HEROES[s.hero].dodge
  const next = { ...s, luck, strike: { id: (s.strike?.id ?? 0) + 1, by, dodged } }
  if (dodged) return { ...next, message: 'dodged' }
  const life = s.life - 1
  return { ...next, life, dead: life <= 0, message }
}

function attack(s: GameState): GameState {
  const target = findTarget(s)!
  const { x, y } = target
  const key = cellKey(x, y)
  const wounds = (s.wounds[key] ?? 0) + HEROES[s.hero].damage
  const next: GameState = {
    ...s,
    arrows: s.arrows === null ? null : s.arrows - 1,
    wounds: { ...s.wounds, [key]: wounds },
    attack: { id: (s.attack?.id ?? 0) + 1, x, y },
  }
  if (wounds < ENEMY_LIFE) {
    return target.distance === 1 ? hurt(next, key, 'struckBack') : { ...next, message: 'wounded' }
  }
  const map = withCell(s.map, x, y, FLOOR)
  if (s.arrows === null) return { ...next, map, message: 'killed' }
  // Cada herida es una flecha clavada: caen todas donde estaba el enemigo.
  return { ...next, map, drops: { ...s.drops, [key]: wounds / HEROES[s.hero].damage }, message: 'killedArrows' }
}

function interact(s: GameState): GameState {
  const { x, y } = cellInFront(s)
  switch (availableAction(s)) {
    case 'chest':
      return { ...s, keys: s.keys + 1, openedChests: new Set(s.openedChests).add(cellKey(x, y)), message: 'keyFound' }
    case 'door':
      return explore({ ...s, map: withCell(s.map, x, y, DOOR_OPEN), keys: s.keys - 1, message: 'doorOpened' })
    case 'riddle':
      return { ...s, riddle: { x, y, index: s.riddles[cellKey(x, y)], fails: 0 }, message: null }
    case 'crack': {
      const key = cellKey(x, y)
      return { ...s, book: s.riddles[key], foundBooks: new Set(s.foundBooks).add(key), message: null }
    }
    case 'attack':
      return attack(s)
    case 'locked':
      return { ...s, message: 'locked' }
    case 'noArrows':
      return { ...s, message: 'noArrows' }
    default:
      return s
  }
}

function move(s: GameState, forward: number, right: number): GameState {
  const [fx, fy] = DELTAS[direction(s.turns)]
  const [rx, ry] = DELTAS[direction(s.turns + 1)]
  const x = s.x + fx * forward + rx * right
  const y = s.y + fy * forward + ry * right
  const cell = cellAt(s.map, x, y)
  if (isBlocked(cell)) return s

  let next = explore({ ...s, x, y, steps: s.steps + 1, won: cell === EXIT, message: null })

  const key = cellKey(x, y)
  if (next.arrows !== null && next.drops[key]) {
    const { [key]: found, ...drops } = next.drops
    next = { ...next, arrows: next.arrows! + found, drops, message: 'arrowsPicked' }
  }

  if (HEROES[s.hero].stealthy) return next
  const enemy = DELTAS.find(([dx, dy]) => cellAt(next.map, x + dx, y + dy) === ENEMY)
  return enemy ? hurt(next, cellKey(x + enemy[0], y + enemy[1]), 'ambushed') : next
}

export function reducer(s: GameState, action: Action): GameState {
  if (action.type === 'load') return createGame(action.level, action.index, action.hero, action.seed)
  if (s.won || s.dead) return s

  if (s.book !== null) return action.type === 'close' ? { ...s, book: null } : s

  if (s.riddle) {
    if (action.type === 'close') return { ...s, riddle: null }
    if (action.type !== 'answer') return s
    if (!isCorrect(RIDDLES[s.riddle.index], action.text)) {
      return { ...s, riddle: { ...s.riddle, fails: s.riddle.fails + 1 } }
    }
    const { x, y } = s.riddle
    return explore({ ...s, map: withCell(s.map, x, y, FLOOR), riddle: null, message: 'guardianGone' })
  }

  switch (action.type) {
    case 'turn':
      return explore({ ...s, turns: s.turns + action.by, message: null })
    case 'interact':
      return interact(s)
    case 'move':
      return move(s, action.forward, action.right)
    default:
      return s
  }
}
