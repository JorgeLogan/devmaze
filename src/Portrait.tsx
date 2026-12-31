import type { ReactNode } from 'react'
import type { HeroId } from './heroes'

const SKIN = '#d9a77c'
const STEEL = '#b9c2cc'

const face = (
  <>
    <circle cx="50" cy="42" r="17" fill={SKIN} />
    <circle cx="44" cy="42" r="2" fill="#1b1510" />
    <circle cx="56" cy="42" r="2" fill="#1b1510" />
  </>
)
const shoulders = (color: string) => <path d="M16 100c0-26 14-38 34-38s34 12 34 38z" fill={color} />

const PORTRAITS: Record<HeroId, ReactNode> = {
  warrior: (
    <>
      <path d="M80 12l5 7v45H75V19z" fill={STEEL} />
      <path d="M69 64h22v5H69zM77 69h6v16h-6z" fill="#d6a640" />
      {shoulders('#8c2f24')}
      {face}
      <path d="M31 42a19 19 0 0 1 38 0h-6l-3-7H40l-3 7z" fill={STEEL} />
      <path d="M31 33c-11-1-14-9-12-18 3 7 8 9 15 9zM69 33c11-1 14-9 12-18-3 7-8 9-15 9z" fill="#efe3c4" />
      <path d="M38 48c2 15 22 15 24 0-6 4-18 4-24 0z" fill="#8a4a1f" />
    </>
  ),
  archer: (
    <>
      <path d="M78 12c17 22 17 52 0 74" fill="none" stroke="#9a6431" strokeWidth="4" />
      <path d="M78 12v74" stroke="#efe3c4" />
      {shoulders('#3f6b35')}
      <path d="M50 14c-20 0-25 18-23 36 4 10 42 10 46 0 2-18-3-36-23-36z" fill="#2f5228" />
      {face}
      <path d="M33 38c4-14 30-14 34 0-10-6-24-6-34 0z" fill="#b5702e" />
    </>
  ),
  mage: (
    <>
      <path d="M82 28v72" stroke="#7a4a22" strokeWidth="4" />
      <circle cx="82" cy="22" r="8" fill="#8fdcff" />
      {shoulders('#3a4fa0')}
      {face}
      <path d="M36 47c0 34 8 40 14 44 6-4 14-10 14-44-7 6-21 6-28 0z" fill="#e8e4da" />
      <path d="M26 35l22-33 26 33c-14-6-34-6-48 0z" fill="#2c3d85" />
      <path d="M22 37c16-9 40-9 56 0-16-4-40-4-56 0z" fill="#d6a640" />
    </>
  ),
  thief: (
    <>
      <path d="M81 38l4 6v24h-8V44z" fill={STEEL} />
      <path d="M73 68h16v4H73zM78 72h6v12h-6z" fill="#7a4a22" />
      {shoulders('#2d2a33')}
      <path d="M50 12c-22 0-26 20-23 40 5 11 41 11 46 0 3-20-1-40-23-40z" fill="#3d3947" />
      {face}
      <path d="M33 46c10 4 24 4 34 0 0 9-6 15-17 15s-17-6-17-15z" fill="#7b2740" />
    </>
  ),
}

export function Portrait({ hero }: { hero: HeroId }) {
  return (
    <svg className="portrait" viewBox="0 0 100 100" aria-hidden="true">
      {PORTRAITS[hero]}
    </svg>
  )
}
