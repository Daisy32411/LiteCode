// Executes the submitted Solution class and writes one result per test.
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { createContext, Script } from 'node:vm'

function normalizeAnswer(value, type) {
  if (type.endsWith('[]')) {
    if (!Array.isArray(value)) throw new TypeError('Expected an array result')
    return Array.from(value, item => normalizeAnswer(item, type.slice(0, -2)))
  }

  if (type === 'long') {
    if (typeof value !== 'bigint' && !Number.isSafeInteger(value)) {
      throw new TypeError('Expected a safe integer or bigint result')
    }
    const number = BigInt(value)
    if (number < -(1n << 63n) || number >= (1n << 63n)) {
      throw new TypeError('Expected a signed 64-bit integer result')
    }
    return number.toString()
  }
  if (type === 'int' && Number.isInteger(value) &&
      value >= -2_147_483_648 && value <= 2_147_483_647) return value
  if (type === 'double' && Number.isFinite(value)) return value
  if (type === 'String' && typeof value === 'string') return value
  if (type === 'boolean' && typeof value === 'boolean') return value
  throw new TypeError('Invalid result for ' + type)
}

// Compile before announcing readiness. Top-level code runs under the first test's limit.
const sourcePath = process.argv[2]
const compiled = new Script(readFileSync(sourcePath, 'utf8'), { filename: sourcePath })
const context = createContext(Object.create(null))
const parseCase = new Script('JSON.parse').runInContext(context)
const getSolution = new Script('Solution')
let Solution

process.stdout.write('__LITECODE_READY__\n')
const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })

for await (const line of lines) {
  const { args, method, resultArgumentIndex, resultType, returnType } = parseCase(line)
  if (Solution === undefined) {
    compiled.runInContext(context)
    Solution = getSolution.runInContext(context)
    if (typeof Solution !== 'function') throw new TypeError('Expected a Solution class')
  }

  const instance = new Solution()
  const started = performance.now()
  let answer = instance[method](...args)
  const runtimeMs = performance.now() - started

  if (resultArgumentIndex !== null) {
    if (answer !== undefined) throw new TypeError('An in-place solution must return undefined')
    answer = args[resultArgumentIndex]
  }

  const result = {
    answer: normalizeAnswer(answer, resultType),
    runtimeMs,
    returnType,
    memoryKb: process.resourceUsage().maxRSS || null,
  }
  process.stdout.write(JSON.stringify(result) + '\n')
}
