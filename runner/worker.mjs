import { nativeMain } from './native.mjs'
// HTTP-исполнитель решений. Передаёт тесты в контейнер и сверяет ответы с эталоном.

import { spawn, execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'

const scriptPath = fileURLToPath(new URL('./run-java.sh', import.meta.url))
const problems = JSON.parse(readFileSync(new URL('./problems.json', import.meta.url), 'utf8'))
const port = Number(process.env.LITECODE_RUNNER_PORT ?? 8081)
// For local Docker Engine, Makefile starts the worker on the Docker bridge IP.
const host = process.env.LITECODE_RUNNER_HOST ?? '127.0.0.1'
const maxBodyBytes = 1_500_000
const maxResultBytes = 4 * 1024 * 1024
const maxLogBytes = 64 * 1024
const compileTimeoutMs = 20_000
const defaultCaseTimeoutMs = 10_000
const submissionTimeoutMs = 100_000
const runners = {
  java: { timeFactor: 1, name: 'Java', sourceFile: 'Solution.java', encode: encodeInput },
  python: { timeFactor: 2, name: 'Python', sourceFile: 'Solution.py', encode: encodeJsonInput },
  javascript: { timeFactor: 1, name: 'JavaScript', sourceFile: 'Solution.js', encode: encodeJsonInput },
  typescript: { timeFactor: 1, name: 'TypeScript', sourceFile: 'Solution.ts', encode: encodeJsonInput },
  cpp: { timeFactor: 0.6, name: 'C++', sourceFile: 'Solution.cpp', encode: encodeJsonInput },
  go: { timeFactor: 0.8, name: 'Go', sourceFile: 'Solution.go', encode: encodeJsonInput },
}
let running = false

// The per-test clock includes input transfer and result encoding.
function caseLimitMs(problem, language) {
  const override = problem.timeLimitMsByLanguage?.[language]
  if (override !== undefined) return override
  const baseMs = problem.timeLimitMs ?? defaultCaseTimeoutMs
  return Math.max(1000, Math.ceil(baseMs * runners[language].timeFactor))
}

for (const [id, problem] of Object.entries(problems)) {
  const limit = problem.timeLimitMs ?? defaultCaseTimeoutMs
  if (!Number.isSafeInteger(limit) || limit <= 0 || limit > submissionTimeoutMs) {
    throw new Error('Invalid timeLimitMs for problem ' + id)
  }
  const overrides = problem.timeLimitMsByLanguage ?? {}
  if (typeof overrides !== 'object' || Array.isArray(overrides) ||
      Object.keys(overrides).some(language => !Object.hasOwn(runners, language))) {
    throw new Error('Invalid timeLimitMsByLanguage for problem ' + id)
  }
  for (const language of Object.keys(runners)) {
    const ms = caseLimitMs(problem, language)
    if (!Number.isSafeInteger(ms) || ms <= 0 || ms > submissionTimeoutMs) {
      throw new Error('Invalid time limit for problem ' + id + ' and ' + language)
    }
  }
}

class RunError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// Ошибка количества или типа аргументов задачи.
class ArgumentError extends Error {}

function isJavaInt(value) {
  return Number.isInteger(value) && value >= -2_147_483_648 && value <= 2_147_483_647
}

// Разбираем HTTP-запрос. Новый API принимает ID задачи и исходный код.
// Старый формат Two Sum пока поддерживаем для существующего Spring-клиента.
async function readSubmission(request) {
  const chunks = []
  let bytes = 0

  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length
    if (bytes > maxBodyBytes) {
      throw new RunError(413, 'Request body is too large')
    }
    chunks.push(chunk)
  }

  let submission
  try {
    submission = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new RunError(400, 'Request body must be valid JSON')
  }

  if (submission === null || typeof submission !== 'object' || Array.isArray(submission)) {
    throw new RunError(400, 'Expected a JSON object')
  }

  const { source, problemId, nums, target, args, mode = 'SAMPLE', language = 'java' } = submission
  if (typeof language !== 'string' || !Object.hasOwn(runners, language)) {
    throw new RunError(400, 'Unsupported language')
  }
  if (mode !== 'SAMPLE' && mode !== 'ALL_TESTS' && mode !== 'CUSTOM') {
    throw new RunError(400, 'Unsupported run mode')
  }
  if (typeof source !== 'string' || source.trim() === '') {
    throw new RunError(400, 'Solution source is required')
  }

  if (Object.hasOwn(submission, 'problemId')) {
    const id = typeof problemId === 'number' && Number.isSafeInteger(problemId)
      ? String(problemId)
      : typeof problemId === 'string' ? problemId : ''

    if (!/^[1-9][0-9]*$/.test(id)) {
      throw new RunError(400, 'Invalid problem ID')
    }
    if (!Object.hasOwn(problems, id)) {
      throw new RunError(404, 'Problem not found')
    }

    const problem = problems[id]
    return { source, problem, problemId: id, mode, args, language, legacy: false }
  }

  if (mode === 'CUSTOM') throw new RunError(400, 'Custom tests require a problem ID')
  if (language !== 'java') throw new RunError(400, runners[language].name + ' runs require a problem ID')

  if (!Array.isArray(nums) || nums.length < 2 || nums.length > 100_000 ||
      !nums.every(isJavaInt) || !isJavaInt(target)) {
    throw new RunError(400, 'Expected a problem ID or valid Two Sum arguments')
  }

  return { source, problem: problems['1'], problemId: '1', mode: 'SAMPLE', args: [nums, target], language, legacy: true }
}

// Кодируем одно значение по протоколу JavaMain.
// Для массивов первой строкой идёт размер, для строк — Base64.
function encodeArgument(type, value, lines) {
  switch (type) {
    case 'int':
      if (!isJavaInt(value)) throw new ArgumentError('Expected a 32-bit integer')
      lines.push(String(value))
      break
    case 'String':
      if (typeof value !== 'string') throw new ArgumentError('Expected a string')
      lines.push(Buffer.from(value, 'utf8').toString('base64'))
      break
    case 'int[]':
    case 'String[]':
    case 'int[][]': {
      if (!Array.isArray(value)) throw new ArgumentError('Expected an array')
      const elementType = type.slice(0, -2)
      lines.push(String(value.length))
      for (const element of value) {
        encodeArgument(elementType, element, lines)
      }
      break
    }
    default:
      throw new Error('Unsupported parameter type: ' + type)
  }
}

export function encodeInput(problem, args) {
  const types = problem.parameters.map(parameter => parameter.type)
  const resultIndex = problem.resultArgumentIndex ?? -1

  if (args.length !== types.length) {
    throw new ArgumentError(`Expected ${types.length} arguments, got ${args.length}`)
  }
  if (!Number.isInteger(resultIndex) || resultIndex < -1 || resultIndex >= types.length) {
    throw new Error('Invalid result argument index: ' + resultIndex)
  }

  const lines = [problem.method, String(types.length), ...types, String(resultIndex)]

  for (let i = 0; i < types.length; i++) {
    try {
      encodeArgument(types[i], args[i], lines)
    } catch (error) {
      if (!(error instanceof ArgumentError)) throw error
      throw new ArgumentError(`Argument ${i + 1} (${problem.parameters[i].name}, ${types[i]}): ${error.message}`)
    }
  }

  // Даже пустая строка Base64 должна завершаться переводом строки.
  return lines.join('\n') + '\n'
}

// Проверяет пользовательские аргументы до компиляции и готовит ввод для раннера.
function encodeCustomInput(problem, args, language) {
  if (!Array.isArray(args)) throw new RunError(400, 'Custom test args must be an array')
  try {
    const javaInput = encodeInput(problem, args)
    return language === 'java' ? javaInput : encodeJsonInput(problem, args)
  } catch (error) {
    if (!(error instanceof ArgumentError)) throw error
    throw new RunError(400, error.message)
  }
}

// Sends arguments and the result shape without sending the expected answer.
function encodeJsonInput(problem, args) {
  const index = problem.resultArgumentIndex ?? null
  return JSON.stringify({
    method: problem.method,
    args,
    resultArgumentIndex: index,
    resultType: index === null ? problem.returnType : problem.parameters[index].type,
    returnType: problem.returnType,
  }) + '\n'
}

// Runs the trusted solution with its own memory and time bounds.
async function customExpected(method, args) {
  const reference = new Worker(new URL('./reference.mjs', import.meta.url), {
    workerData: { method, args },
    resourceLimits: { maxOldGenerationSizeMb: 128 },
  })
  let timeout
  try {
    return await new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(new RunError(503, 'The custom test reference timed out')), 10_000)
      reference.once('message', result => {
        if ('error' in result) reject(new RunError(400, result.error))
        else resolve(result.expected)
      })
      reference.once('error', reject)
      reference.once('exit', code => reject(new Error('Reference worker exited before replying: ' + code)))
    })
  } finally {
    clearTimeout(timeout)
    await reference.terminate()
  }
}

// Одна сессия = один контейнер, одна компиляция, много последовательных тестов.
class JudgeError extends Error {
  constructor(verdict, message, diagnostic = '') {
    super(message)
    this.verdict = verdict
    this.diagnostic = diagnostic
  }
}

function delay(ms) {
  return new Promise(done => setTimeout(done, ms))
}

class RunnerSession {
  constructor(solutionPath, containerName, language) {
    this.containerName = containerName
    this.ready = false
    this.finished = false
    this.failure = null
    this.waiter = null
    this.chunks = []
    this.bytes = 0
    this.logs = []
    this.logBytes = 0
    const runnerName = runners[language].name + ' runner'
    this.child = spawn('sh', [scriptPath, solutionPath, containerName, language], {
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    this.closed = new Promise(resolveClose => {
      this.child.once('close', (code, signal) => {
        this.finished = true
        const diagnostic = this.diagnostic()
        if (!this.failure) {
          if ([125, 126, 127].includes(code)) {
            this.fail(new RunError(503, runnerName + ' is unavailable'), false)
          } else if (!this.ready) {
            this.fail(new JudgeError('COMPILE_ERROR',
              code === 124 ? 'Compilation time limit exceeded' : 'Solution failed to compile',
              diagnostic), false)
          } else {
            const timedOut = code === 124
            this.fail(new JudgeError(timedOut ? 'TIME_LIMIT_EXCEEDED' : 'RUNTIME_ERROR',
              timedOut ? 'Execution time limit exceeded' : runnerName + ' exited unexpectedly',
              diagnostic), false)
          }
        }
        resolveClose({ code, signal })
      })
    })
    this.child.once('error', () => this.fail(new RunError(503, runnerName + ' is unavailable')))
    this.child.stdin.on('error', error => {
      if (error.code !== 'EPIPE' && error.code !== 'ERR_STREAM_DESTROYED') {
        this.fail(new RunError(503, 'Failed to send input to ' + runnerName))
      }
    })
    this.child.stdout.on('data', chunk => this.receive(chunk))
    this.child.stderr.on('data', chunk => {
      const remaining = Math.max(0, maxLogBytes - this.logBytes)
      if (remaining) this.logs.push(chunk.subarray(0, remaining))
      this.logBytes += chunk.length
      if (this.logBytes > maxLogBytes) {
        this.fail(new JudgeError('OUTPUT_LIMIT_EXCEEDED', 'Execution output limit exceeded', this.diagnostic()))
      }
    })
  }

  diagnostic() {
    return Buffer.concat(this.logs).toString('utf8').trim().slice(0, 8192)
  }

  resetLogs() {
    this.logs = []
    this.logBytes = 0
  }

  fail(error, kill = true) {
    if (this.failure) return
    this.failure = error
    if (this.waiter) {
      const { reject, timer } = this.waiter
      this.waiter = null
      clearTimeout(timer)
      reject(error)
    }
    if (kill && !this.finished) {
      this.child.kill('SIGKILL')
    }
  }

  // Собираем ровно одну строку результата из произвольных чанков stdout.
  receive(chunk) {
    if (this.failure) return
    let start = 0
    while (start < chunk.length) {
      const newline = chunk.indexOf(10, start)
      const end = newline === -1 ? chunk.length : newline
      const part = chunk.subarray(start, end)
      this.bytes += part.length
      if (this.bytes > maxResultBytes) {
        this.fail(new JudgeError('OUTPUT_LIMIT_EXCEEDED', 'Execution output limit exceeded'))
        return
      }
      this.chunks.push(part)
      if (newline === -1) return

      const line = Buffer.concat(this.chunks, this.bytes).toString('utf8').replace(/\r$/, '')
      this.chunks = []
      this.bytes = 0
      if (!this.waiter) {
        this.fail(new JudgeError('RUNTIME_ERROR', 'Unexpected runner output'))
        return
      }
      const { resolve, timer } = this.waiter
      this.waiter = null
      clearTimeout(timer)
      resolve(line)
      start = newline + 1
    }
  }

  nextLine(timeout, timeoutError) {
    if (this.failure) return Promise.reject(this.failure)
    if (this.waiter) return Promise.reject(new Error('Concurrent runner reads'))
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.fail(timeoutError), timeout)
      this.waiter = { resolve, reject, timer }
    })
  }

  async start() {
    const line = await this.nextLine(compileTimeoutMs,
      new JudgeError('COMPILE_ERROR', 'Compilation time limit exceeded'))
    if (line !== '__LITECODE_READY__') {
      throw new JudgeError('COMPILE_ERROR', 'Invalid compiler response')
    }
    this.ready = true
    this.resetLogs()
  }

  async runCase(problem, input, timeout, timeoutMessage) {
    this.resetLogs()
    const response = this.nextLine(timeout,
      new JudgeError('TIME_LIMIT_EXCEEDED', timeoutMessage))
    // Следующий тест отправляем только после результата предыдущего.
    if (!this.failure) this.child.stdin.write(input, 'utf8')
    const line = await response
    return parseResult(line, problem)
  }

  async dispose() {
    if (!this.finished && !this.failure) {
      this.child.stdin.end()
      await Promise.race([this.closed, delay(500)])
    }
    if (!this.finished) this.child.kill('SIGKILL')
    // Удаляем именно контейнер данной попытки, даже если docker CLI оборвался.
    await new Promise(done => {
      execFile('docker', ['rm', '-f', this.containerName], { timeout: 5000 }, () => done())
    })
    await Promise.race([this.closed, delay(500)])
  }
}

function parseResult(line, problem) {
  let result
  try {
    result = JSON.parse(line)
  } catch {
    throw new JudgeError('RUNTIME_ERROR', 'Solution did not produce a valid JSON result')
  }
  if (!result || typeof result !== 'object' || Array.isArray(result) ||
      !Object.hasOwn(result, 'answer') ||
      typeof result.runtimeMs !== 'number' || !Number.isFinite(result.runtimeMs) ||
      result.runtimeMs < 0 || typeof result.returnType !== 'string') {
    throw new JudgeError('RUNTIME_ERROR', 'Invalid runner result')
  }
  const declared = result.returnType.replace(/^java\.lang\./, '')
  if (declared !== problem.returnType) {
    throw new JudgeError('RUNTIME_ERROR',
      'Expected return type ' + problem.returnType + ', got ' + declared)
  }
  const memoryKb = result.memoryKb ?? null
  if (memoryKb !== null && (!Number.isSafeInteger(memoryKb) || memoryKb <= 0)) {
    throw new JudgeError('RUNTIME_ERROR', 'Invalid memory measurement')
  }
  return { answer: result.answer, runtimeMs: result.runtimeMs, memoryKb }
}

function exactMatch(expected, actual) {
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && expected.length === actual.length &&
      expected.every((value, index) => exactMatch(value, actual[index]))
  }
  return expected === actual
}

function normalizeGroups(value, type, sortInside) {
  if (!Array.isArray(value)) return null
  const groups = []
  for (const row of value) {
    if (!Array.isArray(row) ||
        !row.every(x => type === 'int' ? isJavaInt(x) : typeof x === 'string')) return null
    const sorted = [...row]
    if (sortInside) sorted.sort()
    groups.push(JSON.stringify(sorted))
  }
  return groups.sort()
}

export function matchesExpected(problem, expected, actual) {
  if (problem.returnType === 'long') {
    return typeof actual === 'string' && /^-?(0|[1-9][0-9]*)$/.test(actual) &&
      String(expected) === actual
  }
  switch (problem.comparison) {
    case 'exact': return exactMatch(expected, actual)
    case 'unorderedRows':
    case 'unorderedGroups': {
      // Three Sum requires values sorted INSIDE each triple; only row order is arbitrary.
      const isGroups = problem.comparison === 'unorderedGroups'
      const type = isGroups ? 'String' : 'int'
      const left = normalizeGroups(expected, type, isGroups)
      const right = normalizeGroups(actual, type, isGroups)
      return left !== null && right !== null && exactMatch(left, right)
    }
    default: throw new Error('Unsupported comparison: ' + problem.comparison)
  }
}

function loadCases(problemId, problem, mode, inputArgs, expected) {
  if (mode === 'CUSTOM') {
    return [{ id: 1, name: 'Custom test', args: inputArgs, expected }]
  }
  if (mode === 'SAMPLE') {
    return [{
      id: 1, name: 'Public example',
      args: inputArgs ?? problem.sample.args,
      expected: problem.returnType === 'long'
        ? String(problem.sample.expected) : problem.sample.expected,
    }]
  }
  // Читаем только один файл набора, а не весь каталог в память.
  const suite = JSON.parse(readFileSync(new URL('./tests/' + problemId + '.json', import.meta.url), 'utf8'))
  if (suite.problemId !== Number(problemId) || suite.method !== problem.method ||
      suite.returnType !== problem.returnType || suite.comparison !== problem.comparison ||
      !Array.isArray(suite.tests) || suite.tests.length === 0 ||
      suite.tests.some((test, i) => test.id !== i + 1 || !Array.isArray(test.args) ||
        !Object.hasOwn(test, 'expected'))) {
    throw new Error('Invalid test suite for problem ' + problemId)
  }
  return suite.tests
}

function failedCase(test, actual, message, diagnostic) {
  if (!test) return null
  return {
    id: test.id,
    name: test.name,
    args: test.args,
    expected: test.expected,
    actual: actual === undefined ? null : actual,
    hasActual: actual !== undefined,
    message,
    diagnostic: diagnostic || null,
  }
}

export async function runSubmission({ source, problem, problemId, mode, legacy, args, language = 'java' }) {
  const customInput = mode === 'CUSTOM' ? encodeCustomInput(problem, args, language) : null
  const { encode, sourceFile } = runners[language]
  const expected = mode === 'CUSTOM' ? await customExpected(problem.method, args) : undefined
  const cases = loadCases(problemId, problem, mode, legacy || mode === 'CUSTOM' ? args : undefined, expected)
  const timeLimitMs = caseLimitMs(problem, language)
  const directory = await mkdtemp(join(tmpdir(), 'litecode-run-'))
  let session
  let passedTests = 0
  let runtimeMs = 0
  let peakMemoryKb = null
  let currentTest = null

  try {
    const solutionPath = join(directory, sourceFile)
    await writeFile(solutionPath, source, 'utf8')
    await chmod(solutionPath, 0o644)
    if (language === 'go' || language === 'cpp') {
      const mainPath = join(directory, language === 'go' ? 'Main.go' : 'Main.cpp')
      await writeFile(mainPath, nativeMain(problem, language))
      await chmod(mainPath, 0o644)
      await chmod(directory, 0o711)
    }
    const containerName = 'litecode-submission-' + randomUUID()
    session = new RunnerSession(solutionPath, containerName, language)
    const deadline = performance.now() + submissionTimeoutMs
    await session.start()

    for (const test of cases) {
      currentTest = test
      const input = customInput ?? encode(problem, test.args)
      // The full submission budget includes compilation and time between tests.
      const remaining = deadline - performance.now()
      const submissionTimeout = 'Submission time limit exceeded'
      if (remaining <= 0) throw new JudgeError('TIME_LIMIT_EXCEEDED', submissionTimeout)
      const timeoutMessage = remaining <= timeLimitMs
        ? submissionTimeout
        : `Execution time limit exceeded (${timeLimitMs} ms per test)`
      const result = await session.runCase(problem, input, Math.ceil(Math.min(timeLimitMs, remaining)), timeoutMessage)

      if (mode === 'CUSTOM') {
        const answer = {
          actual: result.answer,
          expected: test.expected,
          passed: matchesExpected(problem, test.expected, result.answer),
        }
        return { ...result, status: 'COMPLETED', answer }
      }

      runtimeMs += result.runtimeMs
      // Keep the highest observed resident-memory value.
      if (result.memoryKb !== null) {
        peakMemoryKb = Math.max(peakMemoryKb ?? 0, result.memoryKb)
      }

      if (mode === 'SAMPLE') {
        if (legacy) return { answer: result.answer }
        return {
          ...result,
          status: matchesExpected(problem, test.expected, result.answer) ? 'PASSED' : 'WRONG_ANSWER',
        }
      }

      if (!matchesExpected(problem, test.expected, result.answer)) {
        return {
          status: 'WRONG_ANSWER', runtimeMs, memoryKb: peakMemoryKb, passedTests, totalTests: cases.length,
          failedTest: failedCase(test, result.answer, 'Wrong answer', ''),
          message: 'Wrong answer', diagnostic: null,
        }
      }
      passedTests++
    }

    return {
      status: 'PASSED', runtimeMs, memoryKb: peakMemoryKb, passedTests, totalTests: cases.length,
      failedTest: null, message: null, diagnostic: null,
    }
  } catch (error) {
    if (!(error instanceof JudgeError)) throw error
    if (mode === 'SAMPLE' || mode === 'CUSTOM') {
      throw new RunError(422, error.message)
    }
    return {
      status: error.verdict, runtimeMs, memoryKb: null, passedTests, totalTests: cases.length,
      failedTest: failedCase(currentTest, undefined, error.message, error.diagnostic),
      message: error.message, diagnostic: error.diagnostic || null,
    }
  } finally {
    if (session) await session.dispose()
    await rm(directory, { recursive: true, force: true })
  }
}
function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...headers,
  })
  response.end(JSON.stringify(body))
}

async function handleRun(request, response) {
  if (request.url !== '/run') {
    sendJson(response, 404, { error: 'Route not found' })
    return
  }

  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'Use POST for this route' }, { Allow: 'POST' })
    return
  }

  try {
    const submission = await readSubmission(request)

    // Spring uses this message to requeue a submission when the worker is busy.
    if (running) throw new RunError(503, 'Code runner is busy')

    running = true
    try {
      const result = await runSubmission(submission)
      sendJson(response, 200, result)
    } finally {
      running = false
    }
  } catch (error) {
    if (response.destroyed) return

    if (error instanceof RunError) {
      const headers = error.status === 413 ? { Connection: 'close' } : {}
      sendJson(response, error.status, { error: error.message }, headers)
      return
    }

    console.error('Runner request failed:', error.message)
    sendJson(response, 500, { error: 'Runner failed' })
  }
}

// При импорте для тестов сервер не запускается.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createServer(handleRun)
  server.listen(port, host, () => {
    console.log('LiteCode runner listening on http://' + host + ':' + server.address().port)
  })
}
