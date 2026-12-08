import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export const THEMES = ['chart', 'receipt', 'ledger'] as const
export type Theme = (typeof THEMES)[number]
export const DEFAULT_THEME: Theme = 'ledger'

export interface Prefs {
  theme: Theme
  /** Interface motion on/off. Defaults to the OS reduced-motion setting, then the user's choice. */
  motion: boolean
}

const KEY = 'tickwrit:prefs:v1'

const isTheme = (v: unknown): v is Theme => typeof v === 'string' && (THEMES as readonly string[]).includes(v)

function osReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function readStored(): Partial<Prefs> {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return {}
    const v = JSON.parse(raw) as Record<string, unknown>
    return {
      theme: isTheme(v.theme) ? v.theme : undefined,
      motion: typeof v.motion === 'boolean' ? v.motion : undefined,
    }
  } catch {
    return {}
  }
}

/** URL `th=` wins over localStorage, which wins over the default. */
export function initialPrefs(search: string): Prefs {
  const stored = readStored()
  const fromUrl = new URLSearchParams(search).get('th')
  return {
    theme: isTheme(fromUrl) ? fromUrl : (stored.theme ?? DEFAULT_THEME),
    motion: stored.motion ?? !osReducedMotion(),
  }
}

export function usePrefsState() {
  const [prefs, setPrefs] = useState<Prefs>(() =>
    typeof window === 'undefined' ? { theme: DEFAULT_THEME, motion: true } : initialPrefs(window.location.search),
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(prefs))
    } catch {
      /* storage unavailable: keep going */
    }
    const root = document.documentElement
    root.classList.toggle('motion-off', !prefs.motion)
    root.dataset.theme = prefs.theme
    const url = new URL(window.location.href)
    if (url.searchParams.get('th') !== prefs.theme) {
      url.searchParams.set('th', prefs.theme)
      window.history.replaceState(null, '', url)
    }
  }, [prefs])

  const setTheme = useCallback((theme: Theme) => setPrefs((p) => ({ ...p, theme })), [])
  const setMotion = useCallback((motion: boolean) => setPrefs((p) => ({ ...p, motion })), [])
  return { prefs, setTheme, setMotion }
}

export const PrefsContext = createContext<Prefs>({ theme: DEFAULT_THEME, motion: true })
export const usePrefs = () => useContext(PrefsContext)

/** The design's glide easing. */
export const GLIDE = [0.22, 1, 0.36, 1] as const

/** A Motion transition of `duration` seconds on the glide curve, or instant when motion is off. */
export function useGlide() {
  const { motion } = usePrefs()
  return useCallback(
    (duration: number, delay = 0) => (motion ? { duration, delay, ease: GLIDE } : { duration: 0 }),
    [motion],
  )
}
