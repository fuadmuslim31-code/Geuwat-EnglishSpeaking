'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const ACTIVE_SKILL_STORAGE_KEY = 'skill_active_selection_v1'
const NAV_ACCENT_STORAGE_KEY = 'geuwat:nav-accent-rgb'

const SKILL_TYPE_BY_PATH_PREFIX: Array<{ prefix: string; skillType: string }> = [
  { prefix: '/skill/pronunciation', skillType: 'P' },
  { prefix: '/skill/vocabulary', skillType: 'V' },
  { prefix: '/skill/grammar', skillType: 'G' },
  { prefix: '/skill/speaking', skillType: 'S' },
]

const DEFAULT_PAGE_BG = '#ffffff'
const DASHBOARD_PAGE_BG = '#ffffff'
const DASHBOARD_PATH = '/dashboard'
const SKILL_MENU_BG = '#ffffff'
const SKILL_GAME_LINKS_PATH = '/skill/game-links'

const PRONUN_PAGE_BG_DEFAULT = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_ALPHABET = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_STRESSING = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_INTONATION = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_FINAL_SOUND = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_AMERICAN_T = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_TEXT = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_READING_TEXT = DEFAULT_PAGE_BG
const PRONUN_PAGE_BG_PORTAL = DEFAULT_PAGE_BG

function resolvePronunBgFromPathname(pathname: string) {
  if (pathname.startsWith('/skill/pronunciation/phoneticSymbols')) return PRONUN_PAGE_BG_PORTAL
  if (pathname.startsWith('/skill/pronunciation/alphabet')) return PRONUN_PAGE_BG_ALPHABET
  if (pathname.startsWith('/skill/pronunciation/stressing')) return PRONUN_PAGE_BG_STRESSING
  if (pathname.startsWith('/skill/pronunciation/intonation')) return PRONUN_PAGE_BG_INTONATION
  if (pathname.startsWith('/skill/pronunciation/final-sound-new')) return PRONUN_PAGE_BG_FINAL_SOUND
  if (pathname.startsWith('/skill/pronunciation/american-t')) return PRONUN_PAGE_BG_AMERICAN_T
  if (pathname.startsWith('/skill/pronunciation/text')) return PRONUN_PAGE_BG_TEXT
  if (pathname.startsWith('/skill/pronunciation/reading-text')) return PRONUN_PAGE_BG_READING_TEXT
  return PRONUN_PAGE_BG_DEFAULT
}
const VOCAB_PAGE_BG = DEFAULT_PAGE_BG
const GRAMMAR_PAGE_BG = DEFAULT_PAGE_BG
const SPEAKING_PAGE_BG = DEFAULT_PAGE_BG

const ACCENT_HEX_BY_SKILL_TYPE: Record<string, string> = {
  P: '#67e8f9', // cyan 300
  V: '#67e8f9', // cyan 300
  G: '#67e8f9', // cyan 300
  S: '#67e8f9', // cyan 300
  default: '#67e8f9', // cyan 300
}

function hexToRgbTuple(hex: string): string | null {
  const normalized = hex.trim().replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null
  const r = parseInt(normalized.slice(0, 2), 16)
  const g = parseInt(normalized.slice(2, 4), 16)
  const b = parseInt(normalized.slice(4, 6), 16)
  return `${r},${g},${b}`
}

function resolveSkillTypeFromPathname(pathname: string): string | null {
  for (const entry of SKILL_TYPE_BY_PATH_PREFIX) {
    if (pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`)) {
      return entry.skillType
    }
  }
  return null
}

function applyNavAccent(rgbTuple: string) {
  try {
    document.documentElement.style.setProperty('--geuwat-nav-accent-rgb', rgbTuple)
  } catch {
    // ignore
  }

  try {
    window.localStorage.setItem(NAV_ACCENT_STORAGE_KEY, rgbTuple)
  } catch {
    // ignore
  }
}

function applyPageSurface(bg: string, fg?: string) {
  try {
    document.documentElement.style.setProperty('--app-page-bg', bg)
    if (fg) document.documentElement.style.setProperty('--app-page-fg', fg)
  } catch {
    // ignore
  }
}

function buildSkillBackground() {
  return SKILL_MENU_BG
}

export default function SkillThemeSync() {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof window === 'undefined' || !pathname) return

    if (pathname === DASHBOARD_PATH || pathname.startsWith(`${DASHBOARD_PATH}/`)) {
      const rgbTuple = hexToRgbTuple(ACCENT_HEX_BY_SKILL_TYPE.default)!
      applyNavAccent(rgbTuple)
      applyPageSurface(DASHBOARD_PAGE_BG)
      return
    }

    if (pathname === SKILL_GAME_LINKS_PATH || pathname === `${SKILL_GAME_LINKS_PATH}/`) {
      const rgbTuple = hexToRgbTuple(ACCENT_HEX_BY_SKILL_TYPE.default)!
      applyNavAccent(rgbTuple)
      applyPageSurface(buildSkillBackground())
      return
    }

    const skillTypeFromPath = resolveSkillTypeFromPathname(pathname)
    const skillTypeFromStorage = (() => {
      try {
        return window.localStorage.getItem(ACTIVE_SKILL_STORAGE_KEY)
      } catch {
        return null
      }
    })()

    const skillType = skillTypeFromPath ?? skillTypeFromStorage ?? 'default'
    const hex = ACCENT_HEX_BY_SKILL_TYPE[skillType] ?? ACCENT_HEX_BY_SKILL_TYPE.default
    const rgbTuple = hexToRgbTuple(hex) ?? hexToRgbTuple(ACCENT_HEX_BY_SKILL_TYPE.default)!

    applyNavAccent(rgbTuple)

    if (pathname === '/skill' || pathname === '/skill/') {
      applyPageSurface(SKILL_MENU_BG)
      return
    }

    if (pathname === '/skill/pronunciation' || pathname.startsWith('/skill/pronunciation/')) {
      applyPageSurface(resolvePronunBgFromPathname(pathname))
      return
    }

    if (pathname === '/skill/vocabulary' || pathname.startsWith('/skill/vocabulary/')) {
      applyPageSurface(VOCAB_PAGE_BG)
      return
    }

    if (pathname === '/skill/grammar' || pathname.startsWith('/skill/grammar/')) {
      applyPageSurface(GRAMMAR_PAGE_BG)
      return
    }

    if (pathname === '/skill/speaking' || pathname.startsWith('/skill/speaking/')) {
      applyPageSurface(SPEAKING_PAGE_BG)
      return
    }

    if (pathname.startsWith('/skill/')) {
      applyPageSurface(buildSkillBackground())
      return
    }

    applyPageSurface(DEFAULT_PAGE_BG)
  }, [pathname])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const stored = window.localStorage.getItem(NAV_ACCENT_STORAGE_KEY)
      if (stored) {
        document.documentElement.style.setProperty('--geuwat-nav-accent-rgb', stored)
      }
    } catch {
      // ignore
    }
  }, [])

  return null
}
