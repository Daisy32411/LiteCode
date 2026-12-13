export const languages = {
  java: 'Java',
  python: 'Python',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  cpp: 'C++',
  go: 'Go',
} as const

export type Language = keyof typeof languages

export function readLanguage(): Language {
  try {
    const saved = localStorage.getItem('litecode.editor-language')
    if (saved && Object.hasOwn(languages, saved)) return saved as Language
  } catch {
    // The editor can work without local storage.
  }
  return 'java'
}
