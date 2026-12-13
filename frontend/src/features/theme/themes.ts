export const THEMES = {
  gray: 'Graphite',
  blue: 'Blue',
  red: 'Red',
  light: 'Light',
  black: 'Black',
} as const

export type Theme = keyof typeof THEMES

const STORAGE_KEY = 'litecode.theme'

export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && Object.hasOwn(THEMES, saved)) return saved as Theme
  } catch {
    // В браузере с отключённым хранилищем используется базовая тема.
  }
  return 'gray'
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  const background = getComputedStyle(root).getPropertyValue('--bg').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Тема всё равно применится к текущей странице.
  }
}
