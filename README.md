# Dev Maze

**English** · [Español](README.es.md)

### [▶ Play now](https://jorgelogan.github.io/devmaze/)

[![CodeQL](https://github.com/JorgeLogan/devmaze/actions/workflows/codeql.yml/badge.svg)](https://github.com/JorgeLogan/devmaze/actions/workflows/codeql.yml)
[![Quality and deploy](https://github.com/JorgeLogan/devmaze/actions/workflows/deploy.yml/badge.svg)](https://github.com/JorgeLogan/devmaze/actions/workflows/deploy.yml)

A first-person dungeon crawler for mobile, generated from a 2D array. Built with React, three.js and [React Three Fiber](https://github.com/pmndrs/react-three-fiber).

<p>
  <img src="docs/en/heroes.jpg" width="200" alt="Hero selection: warrior, archer, mage and thief" />
  <img src="docs/en/skeleton.jpg" width="200" alt="The archer aims at a skeleton at the end of the corridor" />
  <img src="docs/en/riddle.jpg" width="200" alt="A guardian asks a riddle on a parchment" />
  <img src="docs/en/crack.jpg" width="200" alt="A crack glows in the wall" />
</p>

## How to play

Choose a language (Spanish or English) and a hero, find the chests, collect keys, open the doors and reach the blue portal. Each key opens any one door and is used up. The minimap fills in as you explore.

| Hero | Weapon | Life | Range | Special trait |
| --- | --- | --- | --- | --- |
| Warrior | Short sword | 3 | 1 | Takes more hits and dodges half of them |
| Archer | Bow, 3 arrows | 2 | 2 | Needs two arrows per enemy and picks them up where it falls |
| Mage | Staff | 1 | 3 | Has the longest reach |
| Thief | Dagger | 2 | 1 | Enemies don't strike when approached, and cracks glow |

- **Skeletons:** they don't move, but they take one life each time you take a step and end up next to them. The warrior dodges half of the blows.
- **Guardians:** they block the way with a barrier until you solve their riddle. Wrong answers cost no life: after the first you get a hint, and after the third, the answer.
- **Cracks:** some walls hide a book. Stand in front and tap the crack: the book tells a little of the story and explains the answer to one guardian's riddle.

The third level, *The Curse of Git*, only asks about Git. You don't need to know it beforehand: the books teach you.

| Action | Mobile | Keyboard |
| --- | --- | --- |
| Forward / back | ▲ ▼ | W S or ↑ ↓ |
| Sidestep | ◀ ▶ | A D |
| Turn | ↶ ↷ | Q E or ← → |
| Attack, open, talk or look | Action button | Space |

## Running it

You need Node 22.12 or later.

```sh
npm install
npm run dev
```

The development server only listens on `localhost`. Don't expose it to the network with `--host`: to try the game on a phone, use the version published on GitHub Pages.

`npm run lint` checks the code, `npm run typecheck` the types, `npm test` runs the tests and `npm run build` creates the final version in `dist/`.

## Building your own dungeon

Add a level to [`src/levels.ts`](src/levels.ts):

```ts
{
  name: { es: 'Mi mazmorra', en: 'My dungeon' },
  start: { x: 2, y: 1, dir: 1 }, // 0 north, 1 east, 2 south, 3 west
  map: [
    [1, 1, 4, 1, 1, 1],
    [1, 6, 0, 2, 5, 1],
    [1, 1, 1, 1, 1, 1],
  ],
}
```

| Value | Cell |
| --- | --- |
| 0 | Floor |
| 1 | Wall |
| 2 | Closed door |
| 3 | Open door |
| 4 | Wall with a torch |
| 5 | Exit |
| 6 | Chest with a key |
| 7 | Skeleton |
| 8 | Guardian with a riddle |
| 9 | Wall with a crack and a book |

The riddles and their books are in [`src/riddles.ts`](src/riddles.ts). With `theme: 'git'` the level only uses the Git ones; without a theme, it uses the general programming ones.

The first crack on the map solves the first guardian, the second crack the second guardian, and so on, reading from left to right and top to bottom.

The tests check every level: that its edges are closed, that all four heroes can win it, that each book can be found before its guardian, and that you can never get stuck without keys, whatever order you open the doors in.

## Structure

The code comments are in Spanish.

- `src/levels.ts`: the maps.
- `src/game.ts`: the rules, with no React or three.js.
- `src/heroes.ts` and `src/riddles.ts`: heroes and riddles.
- `src/i18n.ts`: the texts in Spanish and English.
- `src/Dungeon.tsx` and `src/Creatures.tsx`: the 3D scene, the enemies and the weapons.
- `src/arms.ts` and `src/models.ts`: the hand and the weapons, modelled in Blender ([`models/weapons.blend`](models/weapons.blend)) and turned into code with `scripts/export-models.py`. [From Blender to the game](docs/models.md) explains how.
- `src/textures.ts`: stone and wood textures drawn in code.
- `src/mist.ts` and `src/slash.ts`: the shaders for the guardians' portal, which dissolves into mist, the mage's orb and the trail of the slash.
- `src/App.tsx`, `src/Title.tsx`, `src/Scroll.tsx` and `src/Minimap.tsx`: the interface.

## Quality and security

On every push to `main`, on every pull request and once a week:

- `quality.yml`: linting with [oxlint](https://oxc.rs), types, tests, build and `npm audit` of the dependencies.
- `codeql.yml`: security analysis with CodeQL, covering the code and the workflows themselves.

## Publishing it

The workflow in `.github/workflows/deploy.yml` publishes to GitHub Pages on every push to `main`, but only if all the checks in `quality.yml` pass first. Turn it on in *Settings → Pages → Source: GitHub Actions*.

## License

[MIT](LICENSE)
