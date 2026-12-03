import { useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { Experience } from './scene/Experience.tsx'
import { useGame } from './game/store.ts'
import { unlockAudio, stopVoice } from './game/audio.ts'
import { LINES } from './game/voiceLines.ts'
import { player } from './game/player.ts'
import { cellCenter, startCell } from './game/layout.ts'
import './App.css'

if (import.meta.env.DEV) Object.assign(window, { __game: useGame, __player: player })

function begin() {
  const [x, z] = cellCenter(startCell[0], startCell[1])
  player.x = x + 1
  player.z = z
  player.yaw = -Math.PI / 2
  player.pitch = 0
  stopVoice()
  void unlockAudio(LINES.map((l) => l.id))
  useGame.getState().start()
  document.querySelector('canvas')?.requestPointerLock?.()
}

function Hearts() {
  const lives = useGame((s) => s.lives)
  return (
    <div className="hearts" aria-label={`${lives} lives left`}>
      {[0, 1].map((i) => (
        <span key={i} className={i < lives ? 'heart on' : 'heart off'}>♥</span>
      ))}
    </div>
  )
}

function CoffeeBoostBar() {
  const boostUntil = useGame((s) => s.boostUntil)
  const [rem, setRem] = useState(0)

  useEffect(() => {
    if (boostUntil <= performance.now()) {
      setRem(0)
      return
    }
    const id = window.setInterval(() => {
      const left = Math.max(0, boostUntil - performance.now())
      setRem(left)
      if (left <= 0) window.clearInterval(id)
    }, 100)
    setRem(Math.max(0, boostUntil - performance.now()))
    return () => window.clearInterval(id)
  }, [boostUntil])

  if (rem <= 0) return null
  const pct = Math.min(100, (rem / 9000) * 100)
  return (
    <div className="boost-bar-wrap">
      <div className="boost-meta">
        <span>Espresso</span>
        <span>{(rem / 1000).toFixed(1)}s</span>
      </div>
      <div className="boost-track">
        <div className="boost-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Toast() {
  const t = useGame((s) => s.toast)
  if (!t) return null
  return <div className={t.startsWith('TRAP!') ? 'toast danger' : 'toast'}>{t}</div>
}

function Hint() {
  const hint = useGame((s) => s.hint)
  const talk = useGame((s) => s.talk)
  return (
    <>
      <div className={hint ? 'reticle active' : 'reticle'} />
      {talk && <div className="talk">{talk}</div>}
      <div className={hint ? 'hint act' : 'hint'}>
        {hint || 'WASD · Mouse · F · Shift'}
      </div>
    </>
  )
}

function Hud() {
  const doorIdx = useGame((s) => s.doorIdx)
  const phase = useGame((s) => s.phase)
  const zoneName = useGame((s) => s.zoneName)
  const muted = useGame((s) => s.muted)
  const toggleMute = useGame((s) => s.toggleMute)

  if (phase === 'title' || phase === 'gameover' || phase === 'victory') return null
  return (
    <>
      <div className="hud">
        <div className="hud-left">
          <Hearts />
          <span className="hud-sep" aria-hidden="true">·</span>
          <span className="zone-label">{zoneName}</span>
        </div>
        <div className="epam-mark">
          <img src="/mascot-logo.webp" alt="" className="hud-mascot" />
          <span>&lt;</span>epam<span>&gt;</span>
        </div>
        <div className="hud-right">
          <div className="door-count"><b>{String(Math.min(doorIdx + 1, 10)).padStart(2, '0')}</b> / 10</div>
          <button
            type="button"
            className="mute-btn"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </div>
      <CoffeeBoostBar />
      {phase === 'exploring' && <Hint />}
    </>
  )
}

function Question() {
  const { phase, question, picked, correct, lives, doorIdx } = useGame()
  const answer = useGame((s) => s.answer)
  const next = useGame((s) => s.next)
  const repeat = useGame((s) => s.repeat)
  if (!question || (phase !== 'question' && phase !== 'feedback')) return null
  return (
    <div className="qpanel" role="dialog" aria-label="Question">
      <div className="qmeta">
        Gate {String(doorIdx + 1).padStart(2, '0')} · {question.topic}
      </div>
      <div className="qtext">{question.question}</div>
      <div className="options">
        {question.options.map((o, i) => {
          let cls = 'opt'
          if (phase === 'feedback') {
            if (i === question.correct) cls += ' right'
            else if (i === picked) cls += ' wrong'
          }
          return (
            <button key={i} className={cls} disabled={phase === 'feedback'} onClick={() => answer(i)}>
              <span className="key">{i + 1}</span>
              {o}
            </button>
          )
        })}
      </div>
      {phase === 'question' && (
        <div className="qactions">
          <button className="link" onClick={repeat}>Repeat (R)</button>
        </div>
      )}
      {phase === 'feedback' && (
        <div className={`feedback ${correct ? 'good' : 'bad'}`}>
          <div>
            <b>{correct ? 'Granted!' : lives > 0 ? `${lives} left.` : 'Ejection!'}</b> {question.explanation}
          </div>
          {(correct || lives > 0) && (
            <button className="primary" onClick={next}>
              {correct ? 'Open ⏎' : 'Retry ⏎'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Subtitles() {
  const phase = useGame((s) => s.phase)
  const sub = useGame((s) => s.subtitle)
  if (phase !== 'ejecting' || !sub) return null
  return <div className="subtitle">“{sub}”</div>
}

function Title() {
  const phase = useGame((s) => s.phase)
  if (phase !== 'title') return null
  return (
    <div className="title-dock">
      <img src="/mascot-logo.webp" alt="EPAM Inside" className="title-mascot" />
      <div className="title-dock-text">
        <h1><span>&lt;</span>epam<span>&gt;</span> Inside</h1>
        <div className="title-dock-sub">10 Gates · 2 Lives</div>
      </div>
      <button className="primary big" onClick={begin}>Enter</button>
    </div>
  )
}

function End() {
  const phase = useGame((s) => s.phase)
  const score = useGame((s) => s.score)
  const badges = useGame((s) => s.badges)
  const deathReason = useGame((s) => s.deathReason)

  if (phase === 'gameover') {
    return (
      <div className="overlay over fade">
        <div className="end-card">
          <div className="mascot-pose dizzy" aria-hidden="true" />
          <div className="meta-line">{deathReason || 'Escorted out the window'}</div>
          <h1>E PAM POMPED</h1>
          <p>{score} / 10 gates cleared.</p>
          {badges.length > 0 && <div className="badge-list">{badges.join(' · ')}</div>}
          <button className="primary big" onClick={begin}>Try Again</button>
        </div>
      </div>
    )
  }

  if (phase === 'victory') {
    return (
      <div className="winpanel fade">
        <div className="mascot-pose win" aria-hidden="true" />
        <div>
          <h1>Welcome to <span>&lt;</span>epam<span>&gt;</span>!</h1>
          <p>10 / 10 gates · UPSA: Allocated</p>
          {badges.length > 0 && <div className="badge-list">{badges.join(' · ')}</div>}
          <button className="primary" onClick={begin}>Play Again</button>
        </div>
      </div>
    )
  }
  return null
}

export default function App() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState()
      if (s.phase === 'question') {
        const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code)
        const j = ['KeyA', 'KeyB', 'KeyC', 'KeyD'].indexOf(e.code)
        if (i >= 0) s.answer(i)
        else if (j >= 0) s.answer(j)
        else if (e.code === 'KeyR') s.repeat()
      } else if (s.phase === 'feedback' && (e.code === 'Enter' || e.code === 'Space') && (s.correct || s.lives > 0)) {
        e.preventDefault()
        s.next()
        if (document.pointerLockElement == null) document.querySelector('canvas')?.requestPointerLock?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <Experience />
      <Hud />
      <Toast />
      <Question />
      <Subtitles />
      <Title />
      <End />
    </>
  )
}
