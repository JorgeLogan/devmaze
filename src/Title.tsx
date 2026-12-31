import { useState } from 'react'
import { HERO_IDS, HEROES, type HeroId } from './heroes'
import { TEXTS, type Lang } from './i18n'
import { Portrait } from './Portrait'

const LANGS: [Lang, string][] = [
  ['es', 'Español'],
  ['en', 'English'],
]

interface TitleProps {
  lang: Lang
  onLang: (lang: Lang) => void
  onPlay: (hero: HeroId) => void
}

export function Title({ lang, onLang, onPlay }: TitleProps) {
  const [hero, setHero] = useState<HeroId>('warrior')
  const t = TEXTS[lang]

  return (
    <section className="title">
      <fieldset className="langs">
        <legend className="sr-only">{t.language}</legend>
        {LANGS.map(([id, name]) => (
          <label key={id} lang={id}>
            <input type="radio" name="lang" checked={lang === id} onChange={() => onLang(id)} />
            {name}
          </label>
        ))}
      </fieldset>

      <h1>Dev Maze</h1>

      <fieldset className="heroes">
        <legend>{t.chooseHero}</legend>
        {HERO_IDS.map((id) => {
          const { life, range, arrows } = HEROES[id]
          return (
            <label key={id}>
              <input type="radio" name="hero" checked={hero === id} onChange={() => setHero(id)} />
              <Portrait hero={id} />
              <strong>{t.heroes[id].name}</strong>
              <span>
                {t.heroes[id].weapon}
                {arrows !== null && ` · ${arrows} ${t.arrows.toLowerCase()}`}
              </span>
              <span>
                {t.life} {life} · {t.range} {range}
              </span>
            </label>
          )
        })}
      </fieldset>

      <p className="trait">{t.heroes[hero].trait}</p>
      <button className="primary" onClick={() => onPlay(hero)}>
        {t.play}
      </button>
    </section>
  )
}
