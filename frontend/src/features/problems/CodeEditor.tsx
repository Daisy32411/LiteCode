/// <reference types="vite/client" />

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { editor } from 'monaco-editor/editor/editor.api.js'
import Worker from 'monaco-editor/editor/editor.worker.js?worker'
import 'monaco-editor/editor/browser/coreCommands.js'
import 'monaco-editor/editor/contrib/find/browser/findController.js'
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js'
import 'monaco-editor/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js'
import 'monaco-editor/languages/definitions/cpp/register.js'
import 'monaco-editor/languages/definitions/go/register.js'
import 'monaco-editor/languages/definitions/java/register.js'
import 'monaco-editor/languages/definitions/javascript/register.js'
import 'monaco-editor/languages/definitions/python/register.js'
import 'monaco-editor/languages/definitions/typescript/register.js'
import type { Language } from './editorSettings'
import { cppStarter, goStarter, typescriptStarter, javaStarter, javascriptStarter, pythonStarter } from './javaStarter'

globalThis.MonacoEnvironment = { getWorker: () => new Worker() }

const starters: Partial<Record<Language, (id: string) => string>> = {
  java: javaStarter,
  python: pythonStarter,
  javascript: javascriptStarter,
  typescript: typescriptStarter,
  cpp: cppStarter,
  go: goStarter,
}

export type CodeEditorHandle = { resetToStarter: () => void }

type Props = {
  ref?: Ref<CodeEditorHandle>
  id: string
  language: Language
  light: boolean
  initialDraft?: string
  onSourceChange: (language: Language, source: string) => void
}

export default function CodeEditor({ ref, id, language, light, initialDraft, onSourceChange }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const activeEditor = useRef<editor.IStandaloneCodeEditor | null>(null)
  const mountedDraft = useRef(initialDraft)
  const [saveFailed, setSaveFailed] = useState(false)
  const [position, setPosition] = useState({ lineNumber: 1, column: 1 })
  const initialSource = starters[language]?.(id) ?? ''

  useImperativeHandle(ref, () => ({
    // Replace the current draft as a single undoable edit.
    resetToStarter() {
      const instance = activeEditor.current
      const model = instance?.getModel()
      if (!instance || !model || model.getValue() === initialSource) return

      instance.pushUndoStop()
      instance.executeEdits('reset-to-starter', [{ range: model.getFullModelRange(), text: initialSource }])
      instance.pushUndoStop()
      instance.setPosition({ lineNumber: 1, column: 1 })
      instance.revealLine(1)
      instance.focus()
    },
  }), [initialSource])

  useEffect(() => {
    if (!container.current) return
    const baseKey = 'litecode.problem-draft.' + id
    const storageKey = baseKey + '.' + language
    let value = mountedDraft.current ?? initialSource
    try {
      value = mountedDraft.current ?? localStorage.getItem(storageKey)
        ?? (language === 'java' ? localStorage.getItem(baseKey) : null)
        ?? initialSource
    } catch {
      setSaveFailed(true)
    }

    const model = editor.createModel(value, language)
    const instance = editor.create(container.current, {
      model,
      ariaLabel: 'Solution code',
      automaticLayout: true,
      minimap: { enabled: false },
      lineNumbersMinChars: 3,
      fontSize: 14,
      lineHeight: 23,
      padding: { top: 14, bottom: 14 },
      scrollBeyondLastLine: false,
      stickyScroll: { enabled: false },
      tabSize: 4,
      wordWrap: 'off',
    })
    activeEditor.current = instance
    onSourceChange(language, model.getValue())
    const change = model.onDidChangeContent(() => {
      const updatedSource = model.getValue()
      onSourceChange(language, updatedSource)
      try {
        localStorage.setItem(storageKey, updatedSource)
        setSaveFailed(false)
      } catch {
        setSaveFailed(true)
      }
    })
    const cursor = instance.onDidChangeCursorPosition(event => setPosition(event.position))

    return () => {
      activeEditor.current = null
      cursor.dispose()
      change.dispose()
      instance.dispose()
      model.dispose()
    }
  }, [id, language, initialSource, onSourceChange])

  useEffect(() => {
    const style = getComputedStyle(document.documentElement)
    const color = (name: string, fallback: string) => {
      const value = style.getPropertyValue(name).trim()
      return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
    }
    editor.defineTheme('litecode-workspace', {
      base: light ? 'vs' : 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': color('--field', light ? '#fcfdfc' : '#1a1b1e'),
        'editor.lineHighlightBackground': color('--surface', light ? '#eef0ef' : '#292b2f'),
        'editorLineNumber.activeForeground': color('--accent', light ? '#2e6649' : '#b7eccf'),
        'editorCursor.foreground': color('--accent', light ? '#2e6649' : '#b7eccf'),
        'editorLineNumber.foreground': light ? '#819087' : '#737982',
        'editorIndentGuide.background1': color('--border', light ? '#d8dddb' : '#34363b'),
      },
    })
    editor.setTheme('litecode-workspace')
  }, [light])

  return (
    <>
      <div className="challenge-monaco" ref={container} />
      <footer className="challenge-code-footer">
        <span role="status">{saveFailed ? 'Local saving unavailable' : 'Local draft'}</span>
        <span>Ln {position.lineNumber}, Col {position.column}</span>
      </footer>
    </>
  )
}
