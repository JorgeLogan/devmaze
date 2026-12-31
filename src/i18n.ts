import type { HeroId } from './heroes'

export type Lang = 'es' | 'en'
export type Text = Record<Lang, string>

const es = {
  chooseHero: 'Elige tu personaje',
  language: 'Idioma',
  life: 'Vida',
  range: 'Rango',
  arrows: 'Flechas',
  keys: 'Llaves',
  minimap: 'Minimapa',
  menu: 'Volver a la selección de personaje',
  play: 'Comenzar la aventura',
  enter: 'Entrar en la mazmorra',
  turnLeft: 'Girar a la izquierda',
  turnRight: 'Girar a la derecha',
  forward: 'Avanzar',
  back: 'Retroceder',
  strafeLeft: 'Paso a la izquierda',
  strafeRight: 'Paso a la derecha',
  action: 'Acción',
  levelDone: '¡Nivel superado!',
  escaped: '¡Has escapado!',
  steps: 'Pasos:',
  nextLevel: 'Siguiente nivel',
  playAgain: 'Jugar otra vez',
  dead: 'Has caído…',
  deadText: 'La mazmorra se queda con tus huesos. De momento.',
  retry: 'Intentarlo de nuevo',
  hit: '¡Golpe!',
  damage: 'Daño',
  dodge: '¡Esquivado!',
  guardian: 'El guardián habla',
  answer: 'Tu respuesta',
  reply: 'Responder',
  leave: 'Retirarse',
  book: 'Un libro entre las piedras',
  closeBook: 'Cerrar el libro',
  wrong: 'No es eso.',
  hint: 'Pista:',
  pity: 'El guardián se apiada de ti. La respuesta es:',
  actions: {
    chest: 'Abrir cofre',
    door: 'Abrir puerta',
    locked: 'Cerrada',
    riddle: 'Hablar',
    crack: 'Mirar grieta',
    attack: 'Atacar',
    noArrows: 'Sin flechas',
  },
  messages: {
    keyFound: '¡Has encontrado una llave!',
    doorOpened: 'La llave gira y la puerta se abre.',
    locked: 'Cerrada. Necesitas una llave.',
    ambushed: '¡El esqueleto te golpea al acercarte!',
    wounded: 'Le has dado, pero sigue en pie.',
    struckBack: '¡El esqueleto te devuelve el golpe!',
    dodged: '¡Has esquivado el golpe!',
    killed: '¡Esqueleto derrotado!',
    killedArrows: '¡Derrotado! Recoge tus flechas.',
    arrowsPicked: 'Has recuperado tus flechas.',
    noArrows: 'No te quedan flechas.',
    guardianGone: 'Correcto. La barrera se desvanece.',
  },
  heroes: {
    warrior: {
      name: 'Guerrero',
      weapon: 'Espada corta',
      trait: 'Aguanta más golpes que nadie y esquiva la mitad.',
      story:
        'Apostaste en la taberna que saldrías de la cripta antes de que se enfriara el estofado. Nadie te dijo que la puerta se cerraba por fuera. Afilas la espada, aprietas los dientes y piensas en la cena.',
    },
    archer: {
      name: 'Arquero',
      weapon: 'Arco',
      trait: 'Recupera las flechas de sus presas.',
      story:
        'Seguiste a un ciervo blanco hasta unas ruinas y el suelo se abrió bajo tus pies. Solo han sobrevivido tres flechas a la caída. Aquí no hay viento, ni ciervos, ni margen para fallar.',
    },
    mage: {
      name: 'Mago',
      weapon: 'Báculo',
      trait: 'Llega más lejos que nadie, pero es muy frágil.',
      story:
        'El hechizo debía llevarte a la biblioteca. Una runa mal escrita y has aparecido en una mazmorra. Lo bueno es que conservas el báculo. Lo malo es que cualquier golpe puede ser el último.',
    },
    thief: {
      name: 'Ladrón',
      weapon: 'Daga',
      trait: 'Sigiloso ante los enemigos, y ve brillar las grietas.',
      story:
        'El mapa prometía un tesoro sin vigilancia. Mentía en lo de la vigilancia y, por lo que ves, también en lo del tesoro. Te pegas a las sombras: si nadie te oye llegar, nadie te verá salir.',
    },
  } satisfies Record<HeroId, object>,
}

type Dictionary = typeof es

const en: Dictionary = {
  chooseHero: 'Choose your hero',
  language: 'Language',
  life: 'Life',
  range: 'Range',
  arrows: 'Arrows',
  keys: 'Keys',
  minimap: 'Minimap',
  menu: 'Back to hero selection',
  play: 'Begin the adventure',
  enter: 'Enter the dungeon',
  turnLeft: 'Turn left',
  turnRight: 'Turn right',
  forward: 'Move forward',
  back: 'Move back',
  strafeLeft: 'Step left',
  strafeRight: 'Step right',
  action: 'Action',
  levelDone: 'Level complete!',
  escaped: 'You escaped!',
  steps: 'Steps:',
  nextLevel: 'Next level',
  playAgain: 'Play again',
  dead: 'You have fallen…',
  deadText: 'The dungeon keeps your bones. For now.',
  retry: 'Try again',
  hit: 'Hit!',
  damage: 'Damage',
  dodge: 'Dodged!',
  guardian: 'The guardian speaks',
  answer: 'Your answer',
  reply: 'Answer',
  leave: 'Step back',
  book: 'A book among the stones',
  closeBook: 'Close the book',
  wrong: 'That is not it.',
  hint: 'Hint:',
  pity: 'The guardian takes pity on you. The answer is:',
  actions: {
    chest: 'Open chest',
    door: 'Open door',
    locked: 'Locked',
    riddle: 'Talk',
    crack: 'Look inside',
    attack: 'Attack',
    noArrows: 'No arrows',
  },
  messages: {
    keyFound: 'You found a key!',
    doorOpened: 'The key turns and the door opens.',
    locked: 'Locked. You need a key.',
    ambushed: 'The skeleton hits you as you approach!',
    wounded: 'A hit, but it is still standing.',
    struckBack: 'The skeleton strikes back!',
    dodged: 'You dodged the blow!',
    killed: 'Skeleton defeated!',
    killedArrows: 'Defeated! Go and collect your arrows.',
    arrowsPicked: 'You recovered your arrows.',
    noArrows: 'You are out of arrows.',
    guardianGone: 'Correct. The barrier fades away.',
  },
  heroes: {
    warrior: {
      name: 'Warrior',
      weapon: 'Short sword',
      trait: 'Takes more hits than anyone and dodges half of them.',
      story:
        'You bet the whole tavern you would be out of the crypt before the stew went cold. Nobody mentioned that the door locks from the outside. You sharpen your sword, grit your teeth and think of dinner.',
    },
    archer: {
      name: 'Archer',
      weapon: 'Bow',
      trait: 'Recovers arrows from fallen prey.',
      story:
        'You followed a white stag into some ruins and the ground gave way beneath you. Only three arrows survived the fall. Down here there is no wind, no stag and no room for a miss.',
    },
    mage: {
      name: 'Mage',
      weapon: 'Staff',
      trait: 'Reaches further than anyone, but is very fragile.',
      story:
        'The spell was meant to take you to the library. One misspelled rune later, here you are in a dungeon. The good news: you still have your staff. The bad news: any blow could be your last.',
    },
    thief: {
      name: 'Thief',
      weapon: 'Dagger',
      trait: 'Sneaks past enemies and sees cracks glow.',
      story:
        'The map promised an unguarded treasure. It lied about the guards and, by the look of it, about the treasure too. You keep to the shadows: if nobody hears you come, nobody will see you leave.',
    },
  },
}

export const TEXTS: Record<Lang, Dictionary> = { es, en }
export type MessageKey = keyof Dictionary['messages']

const STORAGE_KEY = 'devMaze.lang'

export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'es' || saved === 'en') return saved
  } catch {
    // Almacenamiento bloqueado: se usa el idioma del navegador.
  }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // Sin almacenamiento, el idioma dura lo que dure la pestaña.
  }
}
