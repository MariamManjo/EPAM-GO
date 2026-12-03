import { create } from 'zustand'
import { QUESTIONS, SPARES, type QuizQuestion } from './questions.ts'
import { DOOR_ORDER } from './layout.ts'
import { BOUNCER_LINE, VICTORY_LINE, OK_LINES, WRONG_LINES, formatForSpeech } from './voiceLines.ts'
import { buzz, ding, doorOpen, espressoSfx, kudosSfx, pongSfx, setAudioMuted, speak, stopVoice, flicker } from './audio.ts'

export type Phase = 'title' | 'exploring' | 'question' | 'feedback' | 'ejecting' | 'gameover' | 'victory'

interface Game {
  phase: Phase
  lives: number
  doorIdx: number
  question: QuizQuestion | null
  picked: number | null
  correct: boolean | null
  openDoors: string[]
  brokenWindow: string | null
  subtitle: string
  spareIdx: number
  score: number
  trapsHit: string[]
  toast: string
  tv: number
  hint: string
  talk: string
  zoneName: string
  boostUntil: number
  muted: boolean
  badges: string[]
  deathReason: string
  start: () => void
  openQuestion: () => void
  answer: (opt: number) => void
  next: () => void
  repeat: () => void
  setSubtitle: (s: string) => void
  finishEject: () => void
  win: () => void
  setBroken: (k: string) => void
  setHint: (h: string) => void
  setZoneName: (z: string) => void
  toggleMute: () => void
  interact: (id: string) => void
  trap: (key: string) => void
}

const fresh = {
  phase: 'exploring' as Phase,
  lives: 2,
  doorIdx: 0,
  question: null,
  picked: null,
  correct: null,
  openDoors: [] as string[],
  brokenWindow: null,
  subtitle: '',
  spareIdx: 0,
  score: 0,
  trapsHit: [] as string[],
  toast: '',
  tv: 1,
  hint: '',
  talk: '',
  zoneName: 'Reception',
  boostUntil: 0,
  badges: [] as string[],
  deathReason: '',
}

const TALK = [
  '“Logged 39.9h in Time. HR is coming.”',
  '“UPSA says I’m on Bench.”',
  '“Shh… you’re on mute.”',
  '“Works on my machine. Ship it.”',
  '“Git blame says it was you.”',
  '“Never deploy Friday 17:55.”',
  '“Telescope: 99 self-kudos.”',
  '“Someone lost Room 404 again.”',
]

const FRIDGE_FINDS = [
  '🧊 “DO NOT EAT — Boss Lunch”',
  '🧊 “Yogurt from Q3 2024”',
  '🧊 “Prod Backup Sandwich”',
]

const WATERCOOLER_GOSSIP = [
  '💧 “Don’t fail twice near a window.”',
  '💧 “Coffee gives +40% sprint speed.”',
  '💧 “Gate 10 unlocks infinite espresso.”',
]

const TRAP_MESSAGES: Record<string, string> = {
  '17,8': 'TRAP! Deployed Friday 17:55!',
  '25,2': 'TRAP! Forgot Time Sheet!',
  '15,16': 'TRAP! Replied All to 65k people!',
}

const TV_CHANNELS = [
  '📺 TV: Standby',
  '📺 TV: <epam> Screensaver',
  '📺 TV: Chill Zone',
  '📺 TV: Code Rain',
  '📺 TV: All-Hands (“On mute!”)',
  '📺 TV: Telescope Feed',
]

let toastTimer: number | undefined
let talkTimer: number | undefined

const say = (q: QuizQuestion) => void speak(q.id, formatForSpeech(`${q.question} A, ${q.options[0]}. B, ${q.options[1]}. C, ${q.options[2]}. D, ${q.options[3]}.`))

export const useGame = create<Game>((set, get) => ({
  ...fresh,
  phase: 'title',
  muted: false,
  start: () => set((s) => ({ ...fresh, muted: s.muted })),
  toggleMute: () => {
    const next = !get().muted
    setAudioMuted(next)
    set({ muted: next })
  },
  openQuestion: () => {
    const q = QUESTIONS[get().doorIdx]
    set({ phase: 'question', question: q, picked: null, correct: null })
    document.exitPointerLock?.()
    say(q)
  },
  repeat: () => { const q = get().question; if (q) say(q) },
  answer: (opt) => {
    const s = get()
    if (s.phase !== 'question' || !s.question) return
    const ok = opt === s.question.correct
    stopVoice()
    if (ok) {
      ding()
      const line = OK_LINES[Math.floor(Math.random() * OK_LINES.length)]
      void speak(line.id, line.text)
      set({ phase: 'feedback', picked: opt, correct: true, score: s.score + 1 })
      return
    }
    buzz()
    const lives = s.lives - 1
    if (lives > 0) {
      const line = WRONG_LINES[0]
      void speak(line.id, line.text)
      set({ phase: 'feedback', picked: opt, correct: false, lives })
    } else {
      flicker()
      const reason = `Failed Gate ${s.doorIdx + 1}`
      set({ phase: 'feedback', picked: opt, correct: false, lives: 0, deathReason: reason })
      setTimeout(() => {
        if (get().phase === 'feedback' && get().lives === 0) get().next()
      }, 2600)
    }
  },
  next: () => {
    const s = get()
    if (s.phase !== 'feedback') return
    if (s.lives === 0) {
      stopVoice()
      void speak('bouncer', BOUNCER_LINE)
      set({ phase: 'ejecting', subtitle: BOUNCER_LINE })
      document.exitPointerLock?.()
      return
    }
    if (s.correct) {
      const door = DOOR_ORDER[s.doorIdx]
      doorOpen()
      const nextIdx = s.doorIdx + 1
      const badges = [...s.badges]
      if (nextIdx === 5 && !badges.includes('Halfway Hero')) badges.push('Halfway Hero')
      set({ openDoors: [...s.openDoors, door], doorIdx: nextIdx, phase: 'exploring', question: null, badges })
    } else {
      const q = SPARES[s.spareIdx % SPARES.length]
      set({ phase: 'question', question: q, picked: null, correct: null, spareIdx: s.spareIdx + 1 })
      say(q)
    }
  },
  trap: (key) => {
    const s = get()
    if (s.phase !== 'exploring' || s.trapsHit.includes(key)) return
    buzz()
    const lives = s.lives - 1
    const msg = TRAP_MESSAGES[key] ?? 'TRAP! -1 Life'
    clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => set({ toast: '' }), 2400)
    if (lives > 0) {
      void speak(WRONG_LINES[1].id, WRONG_LINES[1].text)
      set({ lives, trapsHit: [...s.trapsHit, key], toast: msg })
    } else {
      flicker()
      stopVoice()
      void speak('bouncer', BOUNCER_LINE)
      document.exitPointerLock?.()
      set({
        lives: 0,
        trapsHit: [...s.trapsHit, key],
        toast: msg,
        deathReason: msg.replace('TRAP! ', ''),
        phase: 'ejecting',
        subtitle: BOUNCER_LINE,
      })
    }
  },
  setHint: (hint) => { if (get().hint !== hint) set({ hint }) },
  setZoneName: (zoneName) => { if (get().zoneName !== zoneName) set({ zoneName }) },
  interact: (id) => {
    const s = get()
    if (s.phase !== 'exploring') return
    const showToast = (msg: string) => {
      clearTimeout(toastTimer)
      set({ toast: msg })
      toastTimer = window.setTimeout(() => set({ toast: '' }), 2400)
    }
    const awardBadge = (badge: string) => {
      if (!s.badges.includes(badge)) set((st) => ({ badges: [...st.badges, badge] }))
    }

    if (id === 'tv') {
      const nextCh = (s.tv + 1) % 6
      set({ tv: nextCh })
      ding()
      showToast(TV_CHANNELS[nextCh])
      if (nextCh === 4) awardBadge('All-Hands Mute')
      return
    }
    if (id === 'coffee') {
      espressoSfx()
      set({ boostUntil: performance.now() + 9000 })
      awardBadge('Espresso Driven')
      showToast('☕ +40% Speed! (9s)')
      return
    }
    if (id === 'pingpong') {
      pongSfx()
      awardBadge('Ping-Pong Pro')
      showToast('🏓 14-0 Rally!')
      return
    }
    if (id === 'telescope') {
      kudosSfx()
      awardBadge('Telescope Star')
      showToast('⭐ 99 Kudos · UPSA: Ready')
      return
    }
    if (id === 'fridge') {
      ding()
      awardBadge('Fridge Detective')
      showToast(FRIDGE_FINDS[Math.floor(Math.random() * FRIDGE_FINDS.length)])
      return
    }
    if (id === 'watercooler') {
      ding()
      showToast(WATERCOOLER_GOSSIP[Math.floor(Math.random() * WATERCOOLER_GOSSIP.length)])
      return
    }
    if (id === 'whiteboard') {
      kudosSfx()
      awardBadge('Agile Survivor')
      showToast('📋 120 Points · 0 Done')
      return
    }

    const line = TALK[Math.floor(Math.random() * TALK.length)]
    clearTimeout(talkTimer)
    set({ talk: line })
    talkTimer = window.setTimeout(() => { if (get().talk === line) set({ talk: '' }) }, 2800)
  },
  setSubtitle: (subtitle) => set({ subtitle }),
  setBroken: (k) => set({ brokenWindow: k }),
  finishEject: () => set({ phase: 'gameover' }),
  win: () => {
    stopVoice()
    kudosSfx()
    set((s) => ({
      phase: 'victory',
      badges: s.badges.includes('EPAM Certified') ? s.badges : [...s.badges, 'EPAM Certified'],
    }))
    document.exitPointerLock?.()
    void speak('victory', VICTORY_LINE)
  },
}))
