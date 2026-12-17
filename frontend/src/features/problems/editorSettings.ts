export const languages = {
  java: 'Java',
  python: 'Python',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  cpp: 'C++',
  go: 'Go',
} as const

export type Language = keyof typeof languages

export const runtimeLabels: Partial<Record<Language, string>> = {
  java: 'Java 21 · Solution.java',
  python: 'Python 3.12 · Solution.py',
  javascript: 'Node.js 22 · Solution.js',
  typescript: 'TypeScript 5.9 · Solution.ts',
  cpp: 'C++20 · Solution.cpp',
  go: 'Go 1.24 · Solution.go',
}

export function readLanguage(): Language {
  try {
    const saved = localStorage.getItem('litecode.editor-language')
    if (saved && Object.hasOwn(languages, saved)) return saved as Language
  } catch {
    // The editor can work without local storage.
  }
  return 'java'
}
