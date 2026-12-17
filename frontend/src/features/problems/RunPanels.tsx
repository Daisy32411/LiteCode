// Input and output panels for the public example and a custom run.
import { CheckCircle2, CircleAlert, LoaderCircle, Play, Terminal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { ProblemDetails, RunResult } from './api'
import { javaParameters, pythonType } from './javaStarter'
import type { Language } from './editorSettings'
import { formatRuntime } from './SubmissionPanels'

export type RunState =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'complete'; result: RunResult }
  | { kind: 'error'; message: string }

const examples: Readonly<Record<string, string>> = {
  int: '42',
  'int[]': '[1, 2, 3]',
  'int[][]': '[[1, 0], [0, 1]]',
  String: 'Type a string',
  'String[]': '["a", "b"]',
}

// Checks the JSON value against the Java parameter type.
function matchesParameter(value: unknown, type: string): boolean {
  if (type.endsWith('[]')) {
    return Array.isArray(value) && value.every(element => matchesParameter(element, type.slice(0, -2)))
  }
  if (type === 'String') return typeof value === 'string'
  return type === 'int' && typeof value === 'number' && Number.isInteger(value) &&
    value >= -2_147_483_648 && value <= 2_147_483_647
}

// Shows editable arguments and the output returned by a custom run.
export function CustomTestPanel({ id, language, values, onChange, canRun, onRun, state, supportsRun }: {
  id: string
  language: Language
  values: Readonly<Record<string, string>>
  onChange: (name: string, value: string) => void
  canRun: boolean
  onRun: (args: unknown[]) => void
  state: RunState
  supportsRun: boolean
}) {
  const [invalidName, setInvalidName] = useState<string | null>(null)
  const parameters = javaParameters(id)
  const running = state.kind === 'running'

  // Preserves raw strings and parses the other fields in parameter order.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canRun) return

    const args: unknown[] = []
    for (const { name, type } of parameters) {
      const input = values[name] ?? ''
      let value: unknown = input
      if (type !== 'String') {
        try { value = JSON.parse(input) } catch { value = undefined }
      }
      if (!matchesParameter(value, type)) {
        setInvalidName(name)
        const field = event.currentTarget.elements.namedItem(name)
        if (field instanceof HTMLElement) field.focus()
        return
      }
      args.push(value)
    }
    setInvalidName(null)
    onRun(args)
  }

  return <div className="test-pane">
    {!supportsRun ? <p className="challenge-hint">Custom tests are unavailable for this selection.</p> : <>
      <form className="custom-form" onSubmit={submit}>
        {parameters.map(({ name, type }) => {
          const invalid = name === invalidName
          const label = language === 'python' ? pythonType(type) : type
          return <div className="custom-field" key={name}>
            <label htmlFor={'custom-' + name}><code>{name}</code><span>{label}</span></label>
            <textarea id={'custom-' + name} name={name} value={values[name] ?? ''} rows={type.endsWith('[]') ? 2 : 1}
              placeholder={examples[type]} spellCheck={false} disabled={running}
              aria-invalid={invalid} aria-describedby={invalid ? 'custom-argument-error' : undefined}
              onChange={event => { setInvalidName(null); onChange(name, event.target.value) }} />
            {invalid && <p id="custom-argument-error" role="alert">Enter a valid {label}, for example <code>{examples[type]}</code>.</p>}
          </div>
        })}
        <button className="work-run-button" type="submit" disabled={!canRun}>
          {running ? <LoaderCircle size={16} className="loading-icon" aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          <span>{running ? 'Running' : 'Run custom test'}</span>
        </button>
      </form>
      {state.kind !== 'idle' && <div className="custom-output"><RunFeedback state={state} /></div>}
    </>}
  </div>
}

// Shows the supplied public input and expected output.
export function Example({ example }: { example: NonNullable<ProblemDetails['example']> }) {
  return <dl className="challenge-example">
    <dt>Input</dt><dd><code>{example.input}</code></dd>
    <dt>Expected output</dt><dd><code>{example.output}</code></dd>
  </dl>
}

// Shows run progress, an error, or the returned output.
function RunFeedback({ state, example, sample = false }: {
  state: Exclude<RunState, { kind: 'idle' }>
  example?: ProblemDetails['example']
  sample?: boolean
}) {
  if (state.kind === 'running') return <div className="judge-empty compact" role="status">
    <LoaderCircle size={25} className="loading-icon" aria-hidden="true" /><b>{sample ? 'Running your sample…' : 'Running your code…'}</b>
  </div>
  if (state.kind === 'error') return <div className="judge-notice error" role="alert"><CircleAlert size={18} /><div>{state.message}</div></div>

  const output = state.result.answer
  const custom = state.result.status === 'COMPLETED' && typeof output === 'object' && output !== null &&
    'passed' in output && typeof output.passed === 'boolean' && 'actual' in output && 'expected' in output ? output : null
  const failed = state.result.status === 'WRONG_ANSWER' || custom?.passed === false
  const label = { PASSED: 'Sample passed', WRONG_ANSWER: 'Wrong answer', COMPLETED: 'Completed' }[state.result.status]
  return <>
    <div className={'sample-result ' + (failed ? 'failure' : 'success')} role="status">
      {failed ? <CircleAlert size={20} /> : <CheckCircle2 size={20} />}
      <div><strong>{custom ? (custom.passed ? 'Custom test passed' : 'Wrong answer') : label}</strong><span>{formatRuntime(state.result.runtimeMs)}</span></div>
    </div>
    {example && <Example example={example} />}
    {'answer' in state.result && <RunOutput label="Your output" value={custom ? custom.actual : output} />}
    {custom && <RunOutput label="Expected output" value={custom.expected} />}
  </>
}

// Renders an output as JSON, limited to a readable preview.
function RunOutput({ label, value }: { label: string; value: unknown }) {
  return <div className="test-value">
    <div className="test-value-heading"><span>{label}</span></div>
    <pre>{(JSON.stringify(value, null, 2) ?? 'null').slice(0, 10000)}</pre>
  </div>
}

// Shows the sample run in its dock tab.
export function RunPanel({ state, supportsRun, example }: { state: RunState; supportsRun: boolean; example?: ProblemDetails['example'] }) {
  return <div className="test-pane">
    <header className="test-pane-heading"><Terminal size={17} /><h3>Sample result</h3></header>
    {state.kind === 'idle'
      ? <div className="judge-empty compact"><Terminal size={24} /><b>{supportsRun ? 'Run your code to see the result' : 'Execution unavailable'}</b></div>
      : <RunFeedback state={state} example={example} sample />}
  </div>
}
