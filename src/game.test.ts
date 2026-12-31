import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { availableAction, cellAt, cellKey, createGame, DELTAS, direction, isBlocked, isSolid, reducer, type Action, type GameState } from './game'
import { HERO_IDS, HEROES, type HeroId } from './heroes'
import { CHEST, DOOR_CLOSED, DOOR_OPEN, CRACK, ENEMY, EXIT, FLOOR, GUARDIAN, LEVELS, type Level } from './levels'
import { isCorrect, RIDDLES } from './riddles'

const forward: Action = { type: 'move', forward: 1, right: 0 }
const act: Action = { type: 'interact' }
const run = (s: GameState, ...actions: Action[]) => actions.reduce(reducer, s)

// Pasillo: cofre | inicio | puerta | salida
const corridor: Level = {
  name: { es: 'test', en: 'test' },
  start: { x: 2, y: 1, dir: 1 },
  map: [
    [1, 1, 1, 1, 1, 1],
    [1, 6, 0, 2, 5, 1],
    [1, 1, 1, 1, 1, 1],
  ],
}

describe('reglas', () => {
  it('no atraviesa puertas cerradas, cofres ni paredes', () => {
    const s = createGame(corridor)
    for (const [f, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = reducer(s, { type: 'move', forward: f, right: r })
      expect([next.x, next.y]).toEqual([2, 1])
    }
  })

  it('sin llave la puerta sigue cerrada', () => {
    const s = run(createGame(corridor), act)
    expect(s.map[1][3]).toBe(DOOR_CLOSED)
    expect(s.message).toBe('locked')
  })

  it('cofre -> llave -> puerta -> salida', () => {
    const turn: Action = { type: 'turn', by: 1 }
    let s = run(createGame(corridor), turn, turn, act, act)
    expect(s.keys).toBe(1) // abrirlo dos veces no da dos llaves
    s = run(s, turn, turn, act)
    expect(s.keys).toBe(0)
    expect(s.map[1][3]).toBe(DOOR_OPEN)
    s = run(s, forward, forward)
    expect(s.won).toBe(true)
    expect(corridor.map[1][3]).toBe(DOOR_CLOSED) // el nivel original no cambia
  })

  it('girar a la izquierda desde el norte mira al oeste', () => {
    const s = run(createGame({ ...corridor, start: { x: 2, y: 1, dir: 0 } }), { type: 'turn', by: -1 }, act)
    expect(s.keys).toBe(1)
  })
})

// Pasillo recto: inicio, tres huecos y un esqueleto antes de la salida
const arena: Level = {
  name: { es: 'arena', en: 'arena' },
  start: { x: 1, y: 1, dir: 1 },
  map: [
    [1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 7, 5, 1],
    [1, 1, 1, 1, 1, 1, 1],
  ],
}
const fight = (hero: HeroId, ...actions: Action[]) => run(createGame(arena, 0, hero), ...actions)
const alive = (s: GameState) => s.map[1][4] === ENEMY

/** Se acerca veinte veces al esqueleto y cuenta cómo acaba cada una. */
function outcomes(hero: HeroId) {
  let s = { ...createGame(arena, 0, hero, 1), life: 100, x: 2 }
  return Array.from({ length: 20 }, () => {
    s = run(s, forward, { type: 'move', forward: -1, right: 0 })
    return s.strike?.dodged
  })
}

describe('combate', () => {
  it('cada arma llega justo hasta su rango', () => {
    for (const hero of HERO_IDS) {
      for (let distance = 1; distance <= 3; distance++) {
        const s = { ...createGame(arena, 0, hero), x: 4 - distance }
        expect(availableAction(s)).toBe(distance <= HEROES[hero].range ? 'attack' : null)
      }
    }
  })

  it('el guerrero esquiva la mitad de los golpes al acercarse y mata de uno', () => {
    let dodges = 0
    for (let seed = 0; seed < 1000; seed++) {
      const s = run(createGame(arena, 0, 'warrior', seed), forward, forward)
      const { by, dodged } = s.strike!
      expect([by, s.life, s.message]).toEqual(['4,1', dodged ? 3 : 2, dodged ? 'dodged' : 'ambushed'])
      expect(alive(reducer(s, act))).toBe(false)
      if (dodged) dodges++
    }
    expect(dodges).toBeGreaterThan(450)
    expect(dodges).toBeLessThan(550)
  })

  it('cada golpe se sortea de nuevo, y solo esquiva el guerrero', () => {
    expect(new Set(outcomes('warrior'))).toEqual(new Set([true, false]))
    expect(new Set(outcomes('archer'))).toEqual(new Set([false]))
    expect(new Set(outcomes('mage'))).toEqual(new Set([false]))
    expect(new Set(outcomes('thief'))).toEqual(new Set([undefined]))
  })

  it('el ladrón se acerca sin que le golpeen', () => {
    const s = fight('thief', forward, forward, act)
    expect(s.life).toBe(2)
    expect(alive(s)).toBe(false)
  })

  it('el mago mata a tres casillas, y muere si se acerca', () => {
    expect(alive(fight('mage', act))).toBe(false)
    const s = fight('mage', forward, forward)
    expect(s.dead).toBe(true)
    expect(reducer(s, act)).toBe(s)
  })

  it('el arquero gasta dos flechas y las recupera', () => {
    let s = fight('archer', forward, act, act)
    expect([alive(s), s.arrows, s.life]).toEqual([false, 1, 2])
    s = run(s, forward, forward)
    expect([s.arrows, s.message]).toEqual([3, 'arrowsPicked'])
  })

  it('un enemigo herido a tu lado devuelve el golpe', () => {
    expect(fight('archer', forward, act, forward).life).toBe(1)
    const s = run({ ...createGame(arena, 0, 'archer'), x: 3 }, act)
    expect([s.life, s.strike?.by, s.message]).toEqual([1, '4,1', 'struckBack'])
  })
})

describe('acertijos', () => {
  const gate: Level = { ...arena, map: [arena.map[0], [1, 0, 8, 5, 1, 1, 1], arena.map[2]] }

  it('el guardián no se aparta hasta que aciertas', () => {
    let s = run(createGame(gate), forward, act)
    expect(s.x).toBe(1)
    expect(reducer(s, forward)).toBe(s)
    s = reducer(s, { type: 'answer', text: 'ni idea' })
    expect(s.riddle?.fails).toBe(1)
    s = reducer(s, { type: 'answer', text: RIDDLES[s.riddle!.index].solution.es })
    expect(s.riddle).toBeNull()
    expect(run(s, forward, forward).won).toBe(true)
  })

  it('las soluciones valen en los dos idiomas y lo vacío nunca', () => {
    for (const riddle of RIDDLES) {
      expect(riddle.book.lesson.es).toContain(riddle.solution.es)
      expect(riddle.book.lesson.en).toContain(riddle.solution.en)
      expect(isCorrect(riddle, riddle.solution.es)).toBe(true)
      expect(isCorrect(riddle, riddle.solution.en)).toBe(true)
      expect(isCorrect(riddle, ' ')).toBe(false)
    }
  })

  it('perdona mayúsculas, espacios y artículos', () => {
    expect(isCorrect(RIDDLES[0], '  GIT   Pull origin main ')).toBe(true)
    expect(isCorrect(RIDDLES[0], 'git push')).toBe(false)
    expect(isCorrect(RIDDLES[6], '¡Un teclado!')).toBe(true)
  })
})

describe('grietas', () => {
  // Grieta detrás del inicio y guardián delante
  const library: Level = { ...arena, theme: 'git', map: [arena.map[0], [9, 0, 8, 5, 1, 1, 1], arena.map[2]] }
  const turn: Action = { type: 'turn', by: 1 }

  it('el libro da la solución de su guardián, y se puede releer', () => {
    for (let seed = 0; seed < 10; seed++) {
      let s = run(createGame(library, 0, 'mage', seed), turn, turn, act)
      const { lesson } = RIDDLES[s.book!].book
      expect(RIDDLES[s.book!].theme).toBe('git')
      expect(reducer(s, turn)).toBe(s)
      s = run(s, { type: 'close' })
      expect(s.book).toBeNull()
      expect(reducer(s, act).book).not.toBeNull()
      s = run(s, turn, turn, act)
      expect(lesson).toBe(RIDDLES[s.riddle!.index].book.lesson)
    }
  })

  it('no se atraviesan', () => expect(run(createGame(library), turn, turn, forward).x).toBe(1))
})

/** Comprueba que el libro de cada guardián se puede leer antes de enfrentarse a él. */
function booksComeFirst(level: Level): boolean {
  const { riddles } = createGame(level)
  const read = new Set<number>()
  const solved = new Set<string>()
  const guardians = level.map.flat().filter((c) => c === GUARDIAN).length
  for (let round = 0; round <= guardians; round++) {
    const seen = new Set([cellKey(level.start.x, level.start.y)])
    const queue = [[level.start.x, level.start.y]]
    const waiting: string[] = []
    for (const [cx, cy] of queue) {
      for (const [dx, dy] of DELTAS) {
        const [x, y] = [cx + dx, cy + dy]
        const key = cellKey(x, y)
        const cell = cellAt(level.map, x, y)
        if (seen.has(key)) continue
        seen.add(key)
        if (cell === CRACK) read.add(riddles[key])
        else if (cell === GUARDIAN && !solved.has(key)) waiting.push(key)
        else if (!isSolid(cell) && cell !== CHEST) queue.push([x, y])
      }
    }
    waiting.filter((key) => read.has(riddles[key])).forEach((key) => solved.add(key))
  }
  return solved.size === guardians
}

/** Resume una partida en un texto, para no explorar dos veces la misma. */
const stateId = (s: GameState) =>
  [s.x, s.y, direction(s.turns), s.life, s.arrows, s.keys, s.openedChests.size, s.map.join(), JSON.stringify([s.wounds, s.drops])].join('|')

/** Busca, con las reglas reales, alguna partida en la que el héroe llega a la salida. */
function canWin(level: Level, hero: HeroId): boolean {
  const moves: Action[] = [forward, { type: 'turn', by: 1 }, { type: 'turn', by: -1 }, act]
  const start = createGame(level, 0, hero)
  const seen = new Set([stateId(start)])
  const queue = [start]
  for (const s of queue) {
    for (const action of moves) {
      let next = reducer(s, action)
      if (next.riddle) next = reducer(next, { type: 'answer', text: RIDDLES[next.riddle.index].solution.en })
      if (next.book !== null) next = reducer(next, { type: 'close' })
      if (next.won) return true
      const key = stateId(next)
      if (next.dead || seen.has(key)) continue
      seen.add(key)
      queue.push(next)
    }
  }
  return false
}

/** Comprueba que no hay forma de quedarse sin llaves, se abran las puertas en el orden que sea. */
function neverStuck(level: Level, opened: ReadonlySet<string> = new Set()): boolean {
  const seen = new Set([cellKey(level.start.x, level.start.y)])
  const queue = [[level.start.x, level.start.y]]
  const doors = new Set<string>()
  let chests = 0
  while (queue.length) {
    const [cx, cy] = queue.pop()!
    if (cellAt(level.map, cx, cy) === EXIT) return true
    for (const [dx, dy] of DELTAS) {
      const [x, y] = [cx + dx, cy + dy]
      const key = cellKey(x, y)
      const cell = cellAt(level.map, x, y)
      if (seen.has(key)) continue
      if (cell === DOOR_CLOSED && !opened.has(key)) {
        doors.add(key)
        continue
      }
      if (isSolid(cell)) continue
      seen.add(key)
      if (cell === CHEST) chests++
      else queue.push([x, y])
    }
  }
  if (chests <= opened.size || doors.size === 0) return false
  return [...doors].every((d) => neverStuck(level, new Set(opened).add(d)))
}

describe.each(LEVELS)('nivel "$name.es"', (level) => {
  // Ningún nivel puede depender de la suerte: se comprueban sin esquivar nada.
  const { dodge } = HEROES.warrior
  beforeAll(() => void (HEROES.warrior.dodge = 0))
  afterAll(() => void (HEROES.warrior.dodge = dodge))

  it('es rectangular, está cerrado y empieza en suelo', () => {
    const { map, start } = level
    const width = map[0].length
    map.forEach((row, y) => {
      expect(row).toHaveLength(width)
      const border = row.filter((_, x) => x === 0 || y === 0 || x === width - 1 || y === map.length - 1)
      expect(border.every(isSolid)).toBe(true)
    })
    expect(map[start.y][start.x]).toBe(FLOOR)
    expect(isBlocked(map[start.y][start.x])).toBe(false)
  })

  it.each(HERO_IDS)('se puede ganar con %s', (hero) => expect(canWin(level, hero)).toBe(true))

  it('cada libro se encuentra antes que su guardián', () => expect(booksComeFirst(level)).toBe(true))

  it('nunca te quedas sin llaves', () => expect(neverStuck(level)).toBe(true))
})
