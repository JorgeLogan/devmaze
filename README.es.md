# Dev Maze

[English](README.md) · **Español**

### [▶ Jugar ahora](https://jorgelogan.github.io/devmaze/)

[![CodeQL](https://github.com/JorgeLogan/devmaze/actions/workflows/codeql.yml/badge.svg)](https://github.com/JorgeLogan/devmaze/actions/workflows/codeql.yml)
[![Calidad y deploy](https://github.com/JorgeLogan/devmaze/actions/workflows/deploy.yml/badge.svg)](https://github.com/JorgeLogan/devmaze/actions/workflows/deploy.yml)

Una mazmorra en primera persona para móvil, generada a partir de un array 2D. Hecha con React, three.js y [React Three Fiber](https://github.com/pmndrs/react-three-fiber).

<p>
  <img src="docs/es/heroes.jpg" width="200" alt="Selección de personaje: guerrero, arquero, mago y ladrón" />
  <img src="docs/es/skeleton.jpg" width="200" alt="El arquero apunta a un esqueleto al final del pasillo" />
  <img src="docs/es/riddle.jpg" width="200" alt="Un guardián plantea un acertijo en un pergamino" />
  <img src="docs/es/crack.jpg" width="200" alt="Una grieta brilla en la pared" />
</p>

## Cómo se juega

Elige idioma (español o inglés) y personaje, busca los cofres, consigue llaves, abre las puertas y llega al portal azul. Cada llave abre una puerta cualquiera y se gasta. El minimapa se va descubriendo según exploras.

| Personaje | Arma | Vida | Rango | Particularidad |
| --- | --- | --- | --- | --- |
| Guerrero | Espada corta | 3 | 1 | Aguanta más golpes y esquiva la mitad |
| Arquero | Arco, 3 flechas | 2 | 2 | Necesita dos flechas por enemigo y las recupera donde cae |
| Mago | Báculo | 1 | 3 | Llega más lejos |
| Ladrón | Daga | 2 | 1 | Los enemigos no le golpean al acercarse y ve brillar las grietas |

- **Esqueletos:** no se mueven, pero te quitan una vida cada vez que das un paso y quedas a su lado. El guerrero esquiva la mitad de los golpes.
- **Guardianes:** cierran el paso con una barrera hasta que aciertas su acertijo. Fallar no quita vida: a la primera dan una pista y a la tercera, la respuesta.
- **Grietas:** algunas paredes esconden un libro. Ponte delante y tócala: cuenta un poco de historia y explica la respuesta de un guardián.

El tercer nivel, *La maldición de Git*, solo pregunta por Git. No hace falta saberlo: los libros te lo enseñan.

| Acción | Móvil | Teclado |
| --- | --- | --- |
| Avanzar / retroceder | ▲ ▼ | W S o ↑ ↓ |
| Paso lateral | ◀ ▶ | A D |
| Girar | ↶ ↷ | Q E o ← → |
| Atacar, abrir, hablar o mirar | Botón de acción | Espacio |

## Ponerlo en marcha

Necesitas Node 22.12 o superior.

```sh
npm install
npm run dev
```

El servidor de desarrollo solo escucha en `localhost`. No lo expongas a la red con `--host`: para probar en el móvil, usa la versión publicada en GitHub Pages.

`npm run lint` revisa el código, `npm run typecheck` los tipos, `npm test` pasa los tests y `npm run build` genera la versión final en `dist/`.

## Crear tu mazmorra

Añade un nivel a [`src/levels.ts`](src/levels.ts):

```ts
{
  name: { es: 'Mi mazmorra', en: 'My dungeon' },
  start: { x: 2, y: 1, dir: 1 }, // 0 norte, 1 este, 2 sur, 3 oeste
  map: [
    [1, 1, 4, 1, 1, 1],
    [1, 6, 0, 2, 5, 1],
    [1, 1, 1, 1, 1, 1],
  ],
}
```

| Valor | Celda |
| --- | --- |
| 0 | Suelo |
| 1 | Pared |
| 2 | Puerta cerrada |
| 3 | Puerta abierta |
| 4 | Pared con antorcha |
| 5 | Salida |
| 6 | Cofre con una llave |
| 7 | Esqueleto |
| 8 | Guardián con acertijo |
| 9 | Pared con grieta y libro |

Los acertijos y sus libros están en [`src/riddles.ts`](src/riddles.ts). Con `theme: 'git'` el nivel solo usa los de Git; sin tema, los de programación en general.

La primera grieta del mapa resuelve el primer guardián, la segunda el segundo, y así, leyendo de izquierda a derecha y de arriba abajo.

Los tests revisan cada nivel: que esté cerrado por los bordes, que los cuatro personajes puedan ganarlo, que cada libro se encuentre antes que su guardián y que nunca puedas quedarte atascado sin llaves, abras las puertas en el orden que las abras.

## Estructura

- `src/levels.ts`: los mapas.
- `src/game.ts`: las reglas, sin React ni three.js.
- `src/heroes.ts` y `src/riddles.ts`: personajes y acertijos.
- `src/i18n.ts`: textos en español e inglés.
- `src/Dungeon.tsx` y `src/Creatures.tsx`: la escena 3D, los enemigos y las armas.
- `src/arms.ts` y `src/models.ts`: la mano y las armas, modeladas en Blender ([`models/weapons.blend`](models/weapons.blend)) y convertidas a código con `scripts/export-models.py`. [De Blender al juego](docs/models.es.md) explica cómo.
- `src/textures.ts`: texturas de piedra y madera dibujadas por código.
- `src/mist.ts` y `src/slash.ts`: los shaders del portal de los guardianes, que se deshace en bruma, del orbe del mago y de la estela del tajo.
- `src/App.tsx`, `src/Title.tsx`, `src/Scroll.tsx` y `src/Minimap.tsx`: la interfaz.

## Calidad y seguridad

En cada push a `main`, en cada pull request y una vez por semana:

- `quality.yml`: lint con [oxlint](https://oxc.rs), tipos, tests, compilación y `npm audit` de las dependencias.
- `codeql.yml`: análisis de seguridad con CodeQL, del código y de los propios workflows.

## Publicarlo

El workflow de `.github/workflows/deploy.yml` publica en GitHub Pages con cada push a `main`, pero solo si antes pasan todas las comprobaciones de `quality.yml`. Actívalo en *Settings → Pages → Source: GitHub Actions*.

## Licencia

[MIT](LICENSE)
