import type { Text } from './i18n'

export type Theme = 'dev' | 'git'

export interface Riddle {
  theme: Theme
  question: Text
  hint: Text
  /** Se comparan con la respuesta ya normalizada. Valen en cualquier idioma. */
  answers: RegExp
  /** Lo que revela el guardián cuando se apiada de ti. */
  solution: Text
  /** Libro escondido en una grieta: un poco de historia y la respuesta explicada. */
  book: { lore: Text; lesson: Text }
}

const same = (text: string): Text => ({ es: text, en: text })

export const RIDDLES: Riddle[] = [
  {
    theme: 'git',
    question: {
      es: 'Dime las palabras rúnicas para actualizar tu repositorio con los cambios del remoto.',
      en: 'Speak the runic words that update your repository with the changes from the remote.',
    },
    hint: { es: 'Son dos palabras. La segunda es «tirar», en inglés.', en: 'Two words. The second is the opposite of push.' },
    answers: /^git pull( .*)?$/,
    solution: same('git pull'),
    book: {
      lore: {
        es: 'Dos escribas copiaban el mismo libro en torres distintas. Cada mañana discutían, porque ninguno sabía qué había escrito el otro la noche anterior.',
        en: 'Two scribes copied the same book in different towers. They argued every morning, for neither knew what the other had written the night before.',
      },
      lesson: {
        es: 'Hasta que aprendieron a decir «git pull»: trae los cambios del repositorio remoto y los une a los tuyos.',
        en: 'Then they learned to say "git pull": it brings the changes from the remote repository and joins them to yours.',
      },
    },
  },
  {
    theme: 'git',
    question: {
      es: '¿Qué conjuro graba tus cambios en la historia del repositorio?',
      en: 'Which spell engraves your changes in the history of the repository?',
    },
    hint: { es: 'Empieza por «git» y suele llevar un mensaje.', en: 'It starts with "git" and usually carries a message.' },
    answers: /^git commit( .*)?$/,
    solution: same('git commit'),
    book: {
      lore: {
        es: 'Un cronista lo guardaba todo en la memoria. Una noche tropezó en la escalera y el reino perdió tres siglos de historia.',
        en: 'A chronicler kept everything in memory. One night they tripped on the stairs, and the realm lost three centuries of history.',
      },
      lesson: {
        es: 'Desde entonces se graba cada avance con «git commit»: guarda en la historia los cambios que has preparado, con un mensaje que los explica.',
        en: 'Since then every step is engraved with "git commit": it saves the changes you have prepared into history, with a message that explains them.',
      },
    },
  },
  {
    theme: 'dev',
    question: {
      es: '¿Qué palabras invocan las reliquias escritas en el pergamino package.json?',
      en: 'Which words summon the relics listed in the package.json scroll?',
    },
    hint: { es: 'El invocador se llama npm.', en: 'The summoner is called npm.' },
    answers: /^(npm (i|install|ci)|yarn( install)?|pnpm (i|install)|bun (i|install))$/,
    solution: same('npm install'),
    book: {
      lore: {
        es: 'Un alquimista heredó una receta magnífica, pero el armario estaba vacío. El pergamino package.json solo decía qué reliquias hacían falta.',
        en: 'An alchemist inherited a splendid recipe, but the cupboard was bare. The package.json scroll only named the relics required.',
      },
      lesson: {
        es: 'Bastó con pronunciar «npm install»: lee la lista y trae todas las dependencias del proyecto.',
        en: 'It was enough to say "npm install": it reads the list and fetches every dependency of the project.',
      },
    },
  },
  {
    theme: 'dev',
    question: {
      es: '¿Qué número maldito aparece cuando buscas una página que no existe?',
      en: 'Which cursed number appears when you seek a page that does not exist?',
    },
    hint: { es: 'Es un código HTTP de tres cifras y capicúa.', en: 'A three-digit HTTP code, and a palindrome.' },
    answers: /^(error )?404$/,
    solution: same('404'),
    book: {
      lore: {
        es: 'Muchos viajeros buscaron la sala que aparecía en un mapa antiguo. Al llegar solo encontraban un muro con tres cifras talladas.',
        en: 'Many travellers sought a room drawn on an old map. All they ever found was a wall with three digits carved into it.',
      },
      lesson: {
        es: 'Las cifras eran 404: es lo que responde un servidor web cuando no encuentra la página que le pides.',
        en: 'The digits were 404: it is what a web server replies when it cannot find the page you ask for.',
      },
    },
  },
  {
    theme: 'dev',
    question: {
      es: '¿En qué número empiezan a contar los arrays de JavaScript?',
      en: 'At which number do JavaScript arrays start counting?',
    },
    hint: { es: 'Antes que el primero.', en: 'Before the first.' },
    answers: /^(0|cero|zero)$/,
    solution: same('0'),
    book: {
      lore: {
        es: 'El arquitecto de esta torre numeró los pisos a su manera. Quien buscaba el primero siempre subía uno de más.',
        en: 'The architect of this tower numbered the floors in a peculiar way. Whoever looked for the first one always climbed too far.',
      },
      lesson: {
        es: 'Los arrays de JavaScript hacen lo mismo: el primer elemento está en la posición 0.',
        en: 'JavaScript arrays do the same: the first element sits at position 0.',
      },
    },
  },
  {
    theme: 'dev',
    question: {
      es: 'Bestia diminuta que vive en el código y quita el sueño a quien programa. ¿Quién es?',
      en: 'A tiny beast that lives in code and steals the sleep of those who write it. What is it?',
    },
    hint: { es: 'En inglés, un bicho.', en: 'An insect, more or less.' },
    answers: /^(bugs?|bichos?|error(es)?)$/,
    solution: same('bug'),
    book: {
      lore: {
        es: 'En 1947, quienes cuidaban una máquina enorme llamada Mark II encontraron una polilla atrapada en un relé. La pegaron en el cuaderno de registro.',
        en: 'In 1947 the keepers of a huge machine called the Mark II found a moth trapped in a relay. They taped it into the logbook.',
      },
      lesson: {
        es: 'Los fallos ya se llamaban así, pero aquella polilla se hizo famosa. Un error en el código es un «bug», un bicho.',
        en: 'Faults already had that name, but the moth made it famous. A mistake in the code is a "bug".',
      },
    },
  },
  {
    theme: 'dev',
    question: {
      es: 'Tengo teclas y no soy un piano; tengo espacio y no soy una habitación. ¿Qué soy?',
      en: 'I have keys but open no doors; I have space but no rooms. What am I?',
    },
    hint: { es: 'Lo usas para escribirme la respuesta.', en: 'You use it to type your answer.' },
    answers: /^(teclado|keyboard)$/,
    solution: { es: 'teclado', en: 'keyboard' },
    book: {
      lore: {
        es: 'Un bardo pidió un instrumento que hiciera hablar a las máquinas. El artesano le entregó una tabla llena de letras que no daba ni una nota.',
        en: 'A bard asked for an instrument that would make machines speak. The craftsman handed over a board full of letters that played no notes at all.',
      },
      lesson: {
        es: 'Tiene teclas y una barra de espacio. Lo has usado muchas veces: es el teclado.',
        en: 'It has keys and a space bar. You have used it many times: it is the keyboard.',
      },
    },
  },
  {
    theme: 'git',
    question: {
      es: '¿Qué palabras crean en tu máquina una copia completa de un repositorio lejano?',
      en: 'Which words create a full copy of a distant repository on your machine?',
    },
    hint: { es: 'Como hacer un doble idéntico de alguien.', en: 'Like making an identical double of someone.' },
    answers: /^git clone( .*)?$/,
    solution: same('git clone'),
    book: {
      lore: {
        es: 'Un rey quiso leer la gran biblioteca del norte sin salir de su castillo. Sus magos le trajeron una réplica exacta, con todas las versiones de cada libro.',
        en: 'A king wished to read the great northern library without leaving his castle. His mages brought an exact replica, with every version of every book.',
      },
      lesson: {
        es: 'El hechizo fue «git clone» seguido de la dirección: copia el repositorio entero, con toda su historia.',
        en: 'The spell was "git clone" followed by the address: it copies the whole repository, history included.',
      },
    },
  },
  {
    theme: 'git',
    question: {
      es: '¿Qué conjuro envía tus commits al repositorio remoto?',
      en: 'Which spell sends your commits to the remote repository?',
    },
    hint: { es: 'Es lo contrario de «pull».', en: 'The opposite of pull.' },
    answers: /^git push( .*)?$/,
    solution: same('git push'),
    book: {
      lore: {
        es: 'Una herrera forjó la mejor espada del reino y la guardó en su sótano. Nadie supo de ella hasta que alguien empujó la puerta.',
        en: 'A smith forged the finest sword in the realm and kept it in the cellar. Nobody knew of it until someone pushed the door.',
      },
      lesson: {
        es: 'Tus commits también esperan en tu máquina hasta que dices «git push»: los envía al remoto para que otros los vean.',
        en: 'Your commits also wait on your machine until you say "git push": it sends them to the remote for others to see.',
      },
    },
  },
  {
    theme: 'git',
    question: {
      es: '¿Qué palabras hacen brotar una rama nueva, donde experimentar sin tocar la principal?',
      en: 'Which words grow a new branch, where you can experiment without touching the main one?',
    },
    hint: { es: 'Vale «git switch» con una opción, o «git branch».', en: 'Either "git switch" with an option, or "git branch".' },
    answers: /^git (switch (-c|--create)|checkout -b|branch)( .*)?$/,
    solution: same('git switch -c'),
    book: {
      lore: {
        es: 'La jardinera del castillo probaba injertos imposibles, pero nunca en el tronco. Si uno se secaba, el árbol ni se enteraba.',
        en: 'The castle gardener tried impossible grafts, but never on the trunk. If one withered, the tree never noticed.',
      },
      lesson: {
        es: 'Para abrir tu propia rama di «git switch -c» y un nombre: la crea y te lleva a ella. «git branch» solo la crea.',
        en: 'To grow your own branch say "git switch -c" and a name: it creates it and takes you there. "git branch" only creates it.',
      },
    },
  },
  {
    theme: 'git',
    question: {
      es: '¿Qué conjuro une el trabajo de otra rama con la tuya?',
      en: 'Which spell joins the work of another branch into yours?',
    },
    hint: { es: 'En inglés, «fusionar».', en: 'Another word for blending together.' },
    answers: /^git merge( .*)?$/,
    solution: same('git merge'),
    book: {
      lore: {
        es: 'Dos ríos discutían cuál llegaría antes al mar. Se encontraron en un valle y desde allí bajaron juntos, con más fuerza.',
        en: 'Two rivers argued over which would reach the sea first. They met in a valley and flowed on together, stronger than before.',
      },
      lesson: {
        es: 'Las ramas se unen con «git merge» y el nombre de la otra. Si ambas cambiaron la misma línea habrá un conflicto, y tendrás que elegir.',
        en: 'Branches are joined with "git merge" and the name of the other one. If both changed the same line there is a conflict, and you must choose.',
      },
    },
  },
  {
    theme: 'git',
    question: {
      es: 'Antes de actuar, quien es prudente pregunta qué ha cambiado. ¿Con qué palabras?',
      en: 'Before acting, the wise ask what has changed. With which words?',
    },
    hint: { es: 'Pregunta por el estado, en inglés.', en: 'Ask for the state of things.' },
    answers: /^git status( .*)?$/,
    solution: same('git status'),
    book: {
      lore: {
        es: 'El vigía más viejo de la muralla nunca se perdió una batalla. Su secreto era aburrido: miraba antes de tocar la campana.',
        en: 'The oldest lookout on the wall never missed a battle. The secret was dull: look first, then ring the bell.',
      },
      lesson: {
        es: 'Su equivalente es «git status»: enseña qué archivos han cambiado y cuáles están listos para el próximo commit. No modifica nada.',
        en: 'The equivalent is "git status": it shows which files have changed and which are ready for the next commit. It modifies nothing.',
      },
    },
  },
]

/** Índices en RIDDLES de los acertijos de un tema. */
export const riddlesOf = (theme: Theme) => RIDDLES.flatMap((riddle, i) => (riddle.theme === theme ? [i] : []))

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[¿?¡!"'`«».$]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^(un|una|el|la|los|a|an|the) /, '')
}

export const isCorrect = (riddle: Riddle, answer: string) => riddle.answers.test(normalize(answer))
