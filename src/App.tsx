import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { Dungeon } from './Dungeon'
import { availableAction, createGame, reducer, type Action } from './game'
import { HEROES, type HeroId } from './heroes'
import { initialLang, saveLang, TEXTS, type Lang } from './i18n'
import { LEVELS } from './levels'
import { Minimap } from './Minimap'
import { Portrait } from './Portrait'
import { RIDDLES } from './riddles'
import { Scroll } from './Scroll'
import { Title } from './Title'

/** Tiempo mínimo entre pasos: lo que tarda la cámara en acompañar. */
const STEP_MS = 260

const FORWARD: Action = { type: 'move', forward: 1, right: 0 }
const BACK: Action = { type: 'move', forward: -1, right: 0 }
const STRAFE_LEFT: Action = { type: 'move', forward: 0, right: -1 }
const STRAFE_RIGHT: Action = { type: 'move', forward: 0, right: 1 }
const TURN_LEFT: Action = { type: 'turn', by: -1 }
const TURN_RIGHT: Action = { type: 'turn', by: 1 }
const INTERACT: Action = { type: 'interact' }

const KEYBOARD: Record<string, Action> = {
  KeyW: FORWARD,
  ArrowUp: FORWARD,
  KeyS: BACK,
  ArrowDown: BACK,
  KeyA: STRAFE_LEFT,
  KeyD: STRAFE_RIGHT,
  KeyQ: TURN_LEFT,
  ArrowLeft: TURN_LEFT,
  KeyE: TURN_RIGHT,
  ArrowRight: TURN_RIGHT,
  Space: INTERACT,
}

interface PadButtonProps {
  label: string
  action: Action
  send: (action: Action) => void
  children: ReactNode
}

/** Botón táctil: si se mantiene pulsado, repite. */
function PadButton({ label, action, send, children }: PadButtonProps) {
  const timer = useRef(0)
  const stop = () => window.clearInterval(timer.current)
  useEffect(() => () => window.clearInterval(timer.current), [])

  return (
    <button
      aria-label={label}
      onPointerDown={() => {
        stop()
        send(action)
        timer.current = window.setInterval(() => send(action), STEP_MS + 20)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      // detail === 0: activado con teclado o lector de pantalla, sin puntero.
      onClick={(e) => e.detail === 0 && send(action)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

interface RiddleProps {
  riddle: { index: number; fails: number }
  lang: Lang
  send: (action: Action) => void
}

function RiddleScroll({ riddle, lang, send }: RiddleProps) {
  const [text, setText] = useState('')
  const t = TEXTS[lang]
  const { question, hint, solution } = RIDDLES[riddle.index]

  return (
    <Scroll title={t.guardian} onClose={() => send({ type: 'close' })}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) return
          send({ type: 'answer', text })
          setText('')
        }}
      >
        <p>{question[lang]}</p>
        <input
          aria-label={t.answer}
          placeholder={t.answer}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={60}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          data-autofocus
        />
        <p className="hint" role="status">
          {riddle.fails > 0 && `${t.wrong} `}
          {riddle.fails >= 3
            ? `${t.pity} ${solution[lang]}`
            : riddle.fails > 0 && `${t.hint} ${hint[lang]}`}
        </p>
        <div className="buttons">
          <button type="button" onClick={() => send({ type: 'close' })}>
            {t.leave}
          </button>
          <button className="primary">{t.reply}</button>
        </div>
      </form>
    </Scroll>
  )
}

export function App() {
  const [lang, setLang] = useState(initialLang)
  const [phase, setPhase] = useState<'title' | 'story' | 'playing'>('title')
  // Cambia con cada partida o nivel, para montar la escena desde cero.
  const [run, setRun] = useState(0)
  const [game, dispatch] = useReducer(reducer, LEVELS[0], (level) => createGame(level))
  const lastStep = useRef(0)
  const t = TEXTS[lang]

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const send = useCallback((action: Action) => {
    if (action.type === 'move' || action.type === 'turn') {
      const now = performance.now()
      if (now - lastStep.current < STEP_MS) return
      lastStep.current = now
    }
    dispatch(action)
  }, [])

  useEffect(() => {
    if (phase !== 'playing') return
    const onKey = (e: KeyboardEvent) => {
      const action = KEYBOARD[e.code]
      if (!action || e.ctrlKey || e.metaKey || e.altKey) return
      // Dentro de un pergamino las teclas son para escribir.
      if (e.target instanceof Element && e.target.closest('dialog')) return
      // Espacio sobre un botón enfocado ya lo pulsa el navegador.
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return
      e.preventDefault()
      if (action.type === 'interact' && e.repeat) return
      send(action)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, send])

  const load = (index: number, hero: HeroId) => {
    dispatch({ type: 'load', level: LEVELS[index], index, hero, seed: Math.floor(Math.random() * 1000) })
    setRun((n) => n + 1)
  }

  const available = availableAction(game)
  const isLast = game.levelIndex === LEVELS.length - 1
  const ended = game.won || game.dead

  return (
    <main>
      <Canvas dpr={[1, 1.75]} camera={{ near: 0.05, far: 40 }}>
        {/* La key reinicia cámara, puertas, cofres y enemigos. */}
        <Dungeon key={run} game={game} playing={phase === 'playing'} onInteract={() => send(INTERACT)} />
      </Canvas>

      {phase === 'title' && (
        <Title
          lang={lang}
          onLang={(next) => {
            setLang(next)
            saveLang(next)
          }}
          onPlay={(hero) => {
            load(0, hero)
            setPhase('story')
          }}
        />
      )}

      {phase === 'story' && (
        <Scroll title={t.heroes[game.hero].name} onClose={() => setPhase('playing')}>
          <Portrait hero={game.hero} />
          <p>{t.heroes[game.hero].story}</p>
          <div className="buttons">
            <button className="primary" onClick={() => setPhase('playing')} data-autofocus>
              {t.enter}
            </button>
          </div>
        </Scroll>
      )}

      {phase === 'playing' && (
        <>
          {/* La key relanza el destello con cada golpe. */}
          {game.strike && !game.strike.dodged && <div key={`${run}-${game.strike.id}`} className="hurt" />}

          {/* Avisos flotantes. El mensaje de abajo ya lo cuenta para lectores de pantalla. */}
          {game.attack && (
            <div key={`hit-${run}-${game.attack.id}`} className="float hit" aria-hidden="true">
              {t.hit} <b>−{HEROES[game.hero].damage}</b>
            </div>
          )}
          {game.strike && (
            <div
              key={`strike-${run}-${game.strike.id}`}
              className={game.strike.dodged ? 'float dodge' : 'float damage'}
              aria-hidden="true"
            >
              {game.strike.dodged ? (
                t.dodge
              ) : (
                <>
                  {t.damage} <b>−1</b>
                </>
              )}
            </div>
          )}

          <header>
            <div className="hud">
              <div className="stats">
                <strong>{LEVELS[game.levelIndex].name[lang]}</strong>
                <span role="img" aria-label={`${t.life}: ${game.life}`}>
                  {'❤️'.repeat(game.life)}
                  {'🖤'.repeat(HEROES[game.hero].life - game.life)}
                </span>
                <span>
                  <span role="img" aria-label={t.keys}>🗝️</span> {game.keys}
                  {game.arrows !== null && (
                    <>
                      {' '}
                      <span role="img" aria-label={t.arrows}>🏹</span> {game.arrows}
                    </>
                  )}
                </span>
              </div>
              <button className="menu" aria-label={t.menu} onClick={() => setPhase('title')}>
                ☰
              </button>
            </div>
            <Minimap game={game} label={t.minimap} />
          </header>

          <p className="message" role="status">
            {game.message && t.messages[game.message]}
          </p>

          {!ended && (
            <footer>
              <div className="pad">
                <PadButton label={t.turnLeft} action={TURN_LEFT} send={send}>↶</PadButton>
                <PadButton label={t.forward} action={FORWARD} send={send}>▲</PadButton>
                <PadButton label={t.turnRight} action={TURN_RIGHT} send={send}>↷</PadButton>
                <PadButton label={t.strafeLeft} action={STRAFE_LEFT} send={send}>◀</PadButton>
                <PadButton label={t.back} action={BACK} send={send}>▼</PadButton>
                <PadButton label={t.strafeRight} action={STRAFE_RIGHT} send={send}>▶</PadButton>
              </div>
              <button className={`action ${available ?? ''}`} disabled={!available} onClick={() => send(INTERACT)}>
                {available ? t.actions[available] : t.action}
              </button>
            </footer>
          )}

          {game.riddle && <RiddleScroll riddle={game.riddle} lang={lang} send={send} />}

          {game.book !== null && (
            <Scroll title={t.book} onClose={() => send({ type: 'close' })}>
              <p>
                <em>{RIDDLES[game.book].book.lore[lang]}</em>
              </p>
              <p>{RIDDLES[game.book].book.lesson[lang]}</p>
              <div className="buttons">
                <button className="primary" onClick={() => send({ type: 'close' })} data-autofocus>
                  {t.closeBook}
                </button>
              </div>
            </Scroll>
          )}

          {ended && (
            <section className={game.dead ? 'ended dead' : 'ended'}>
              <h1>{game.dead ? t.dead : isLast ? t.escaped : t.levelDone}</h1>
              <p>{game.dead ? t.deadText : `${t.steps} ${game.steps}`}</p>
              <button
                className="primary"
                // Al terminar, el teclado queda listo en el único botón que hay.
                // oxlint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
                onClick={() => {
                  if (game.dead) load(game.levelIndex, game.hero)
                  else if (isLast) setPhase('title')
                  else load(game.levelIndex + 1, game.hero)
                }}
              >
                {game.dead ? t.retry : isLast ? t.playAgain : t.nextLevel}
              </button>
            </section>
          )}
        </>
      )}
    </main>
  )
}
