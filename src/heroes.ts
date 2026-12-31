export type HeroId = 'warrior' | 'archer' | 'mage' | 'thief'

export interface Hero {
  life: number
  /** Casillas en línea recta a las que llega el arma. */
  range: number
  damage: number
  /** null = no gasta munición. */
  arrows: number | null
  /** Los enemigos no le golpean al acercarse. */
  stealthy: boolean
  /** Probabilidad de esquivar un golpe, de 0 a 1. */
  dodge: number
}

export const HEROES: Record<HeroId, Hero> = {
  warrior: { life: 3, range: 1, damage: 2, arrows: null, stealthy: false, dodge: 0.5 },
  archer: { life: 2, range: 2, damage: 1, arrows: 3, stealthy: false, dodge: 0 },
  mage: { life: 1, range: 3, damage: 2, arrows: null, stealthy: false, dodge: 0 },
  thief: { life: 2, range: 1, damage: 2, arrows: null, stealthy: true, dodge: 0 },
}

export const HERO_IDS = Object.keys(HEROES) as HeroId[]
