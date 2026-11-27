// Tema claro/oscuro. La preferencia se guarda; "sistema" sigue al sistema operativo en vivo.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePreference = 'system' | 'light' | 'dark'
export type ThemeMode = 'light' | 'dark'

/** Clave de localStorage. index.html la lee antes de pintar para evitar un destello del tema equivocado. */
export const THEME_STORAGE_KEY = 'tablero-tema'

const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null

interface ThemeState {
  preference: ThemePreference
  systemDark: boolean
  setPreference: (p: ThemePreference) => void
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      preference: 'system',
      systemDark: media?.matches ?? false,
      setPreference: (preference) => set({ preference }),
    }),
    { name: THEME_STORAGE_KEY, version: 1, partialize: (s) => ({ preference: s.preference }) },
  ),
)

media?.addEventListener('change', (e) => useTheme.setState({ systemDark: e.matches }))

const resolve = (s: ThemeState): ThemeMode =>
  s.preference === 'system' ? (s.systemDark ? 'dark' : 'light') : s.preference

/** Tema efectivo (resuelve "sistema"). */
export const useThemeMode = () => useTheme(resolve)

// Aplica el tema al documento: el CSS cuelga de :root[data-theme].
function apply(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode
}
if (typeof document !== 'undefined') {
  apply(resolve(useTheme.getState()))
  useTheme.subscribe((s) => apply(resolve(s)))
}
