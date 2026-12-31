import { cellKey, type GameState } from './game'
import { CHEST, CRACK, DOOR_CLOSED, DOOR_OPEN, ENEMY, EXIT, FLOOR, GUARDIAN, TORCH, WALL } from './levels'

const COLORS: Record<number, string> = {
  [FLOOR]: '#b39b72',
  [WALL]: '#43382c',
  [DOOR_CLOSED]: '#b3402e',
  [DOOR_OPEN]: '#6fa35a',
  [TORCH]: '#ff9a3c',
  [EXIT]: '#4fb8ff',
  [CHEST]: '#ffd866',
  [ENEMY]: '#ff4fa0',
  [GUARDIAN]: '#a45cff',
  // Parece una pared: descubrirla es cosa del jugador.
  [CRACK]: '#43382c',
}

function colorOf(game: GameState, key: string, cell: number) {
  if (game.openedChests.has(key)) return '#7d6a3a'
  if (cell === CRACK && (game.foundBooks.has(key) || game.hero === 'thief')) return '#2fd6c4'
  return COLORS[cell]
}

export function Minimap({ game, label }: { game: GameState; label: string }) {
  const { map, explored, x: px, y: py, turns } = game
  return (
    <svg className="minimap" viewBox={`0 0 ${map[0].length} ${map.length}`} role="img" aria-label={label}>
      {map.flatMap((row, y) =>
        row.map((cell, x) => {
          const key = cellKey(x, y)
          if (!explored.has(key)) return null
          return <rect key={key} x={x} y={y} width={1.02} height={1.02} fill={colorOf(game, key, cell)} />
        }),
      )}
      <path
        d="M0 -0.45 L0.36 0.4 L0 0.18 L-0.36 0.4 Z"
        fill="#fff"
        stroke="#000"
        strokeWidth={0.1}
        transform={`translate(${px + 0.5} ${py + 0.5}) rotate(${turns * 90})`}
      />
    </svg>
  )
}
