import type { Text } from './i18n'
import type { Theme } from './riddles'

/** Valores que puede tener cada celda del array 2D. */
export const FLOOR = 0
export const WALL = 1
export const DOOR_CLOSED = 2
export const DOOR_OPEN = 3
/** Pared con una antorcha en cada cara que da a un hueco. */
export const TORCH = 4
export const EXIT = 5
/** Cofre con una llave. Ocupa la celda: se abre desde delante. */
export const CHEST = 6
/** Esqueleto: no se mueve, pero golpea a quien se pone a su lado. */
export const ENEMY = 7
/** Guardián: corta el paso hasta que aciertas su acertijo. */
export const GUARDIAN = 8
/** Pared con grieta. La grieta n esconde el libro que resuelve el guardián n (de izquierda a derecha y de arriba abajo). */
export const CRACK = 9

/** 0 = norte, 1 = este, 2 = sur, 3 = oeste */
export type Dir = 0 | 1 | 2 | 3

export interface Level {
  name: Text
  /** Tema de los acertijos. Sin indicarlo, programación en general. */
  theme?: Theme
  start: { x: number; y: number; dir: Dir }
  map: number[][]
}

export const LEVELS: Level[] = [
  {
    name: { es: 'La cripta olvidada', en: 'The Forgotten Crypt' },
    start: { x: 1, y: 5, dir: 0 },
    map: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 6, 0, 0, 1, 0, 0, 7, 1, 5, 1],
      [1, 1, 4, 0, 1, 0, 1, 0, 1, 8, 1],
      [1, 0, 0, 0, 2, 0, 1, 0, 2, 0, 9],
      [1, 0, 1, 1, 1, 4, 1, 0, 1, 4, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 0, 6, 1],
      [1, 1, 1, 4, 1, 1, 1, 4, 1, 1, 1],
    ],
  },
  {
    name: { es: 'Las galerías del carcelero', en: "The Jailer's Galleries" },
    start: { x: 1, y: 1, dir: 2 },
    map: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 4, 6, 0, 0, 1, 6, 0, 0, 1, 5, 1],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 4, 0, 1, 0, 1],
      [1, 0, 1, 0, 2, 0, 1, 0, 2, 0, 0, 0, 9, 0, 1],
      [1, 0, 4, 1, 1, 0, 4, 0, 1, 8, 1, 1, 1, 8, 1],
      [1, 7, 0, 0, 1, 0, 0, 7, 1, 0, 0, 0, 4, 0, 1],
      [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1],
      [1, 6, 0, 0, 3, 0, 0, 0, 1, 6, 0, 0, 2, 0, 1],
      [1, 1, 4, 1, 1, 1, 4, 1, 1, 1, 9, 4, 1, 1, 1],
    ],
  },
  {
    name: { es: 'La maldición de Git', en: 'The Curse of Git' },
    theme: 'git',
    start: { x: 1, y: 4, dir: 0 },
    map: [
      [1, 9, 4, 1, 1, 1, 9, 1, 1, 1, 4, 1, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 9],
      [1, 0, 1, 0, 8, 0, 1, 0, 1, 0, 1, 0, 1],
      [1, 0, 1, 0, 1, 0, 1, 7, 1, 0, 1, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 8, 0, 1, 7, 1],
      [1, 1, 4, 1, 1, 1, 4, 1, 1, 4, 1, 0, 1],
      [1, 5, 0, 0, 0, 8, 0, 0, 2, 0, 0, 0, 4],
      [1, 1, 1, 4, 1, 1, 1, 1, 1, 1, 6, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
  },
]
