/**
 * Theme store — manages Catppuccin flavor (latte/mocha/mocha-oled)
 * Also syncs tldraw's color scheme to match.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeFlavor = 'latte' | 'mocha' | 'mocha-oled'

interface ThemeState {
  flavor: ThemeFlavor
  setFlavor: (flavor: ThemeFlavor) => void
  cycleFlavor: () => void
}

const FLAVOR_ORDER: ThemeFlavor[] = ['latte', 'mocha', 'mocha-oled']

export function isDarkFlavor(flavor: ThemeFlavor): boolean {
  return flavor !== 'latte'
}

function applyFlavorToDOM(flavor: ThemeFlavor) {
  const root = document.documentElement
  root.classList.remove('dark', 'dark-oled')
  if (flavor === 'mocha') {
    root.classList.add('dark')
  } else if (flavor === 'mocha-oled') {
    root.classList.add('dark', 'dark-oled')
  }
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      flavor: 'latte' as ThemeFlavor,
      setFlavor: (flavor: ThemeFlavor) => {
        applyFlavorToDOM(flavor)
        set({ flavor })
      },
      cycleFlavor: () => {
        const current = get().flavor
        const idx = FLAVOR_ORDER.indexOf(current)
        const next = FLAVOR_ORDER[(idx + 1) % FLAVOR_ORDER.length]
        applyFlavorToDOM(next)
        set({ flavor: next })
      },
    }),
    {
      name: 'notivex-theme',
      onRehydrateStorage: () => (state) => {
        if (state) applyFlavorToDOM(state.flavor)
      },
    }
  )
)
