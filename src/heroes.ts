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
}

export const HEROES: Record<HeroId, Hero> = {
  warrior: { life: 3, range: 1, damage: 2, arrows: null, stealthy: false },
  archer: { life: 2, range: 2, damage: 1, arrows: 3, stealthy: false },
  mage: { life: 1, range: 3, damage: 2, arrows: null, stealthy: false },
  thief: { life: 2, range: 1, damage: 2, arrows: null, stealthy: true },
}

export const HERO_IDS = Object.keys(HEROES) as HeroId[]
