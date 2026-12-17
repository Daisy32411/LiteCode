// Only the trusted catalog supplies names and types for the generated harness.
import { readFileSync } from 'node:fs'

const cppTemplate = readFileSync(new URL('./Main.cpp.in', import.meta.url), 'utf8')
const goTemplate = readFileSync(new URL('./Main.go.in', import.meta.url), 'utf8')

function nativeType(type, go) {
  if (type.endsWith('[]')) {
    const inner = nativeType(type.slice(0, -2), go)
    return go ? '[]' + inner : 'vector<' + inner + '>'
  }
  const names = { int: 'int', String: 'string', boolean: 'bool',
    double: go ? 'float64' : 'double', long: go ? 'int64' : 'long long' }
  if (!Object.hasOwn(names, type)) throw new Error('Unsupported type ' + type)
  return names[type]
}

export function nativeMain(problem, language) {
  const go = language === 'go'
  const { parameters, method, returnType, resultArgumentIndex } = problem
  const declarations = parameters.map(({ type }, i) => {
    const name = nativeType(type, go)
    return go ? 'var arg' + i + ' ' + name
      : name + ' arg' + i + '; readArg(args[' + i + '], arg' + i + ');'
  })
  const args = parameters.map((_, i) => 'arg' + i)
  const call = (go ? '' : 'Solution().') + method + '(' + args.join(', ') + ')'
  const result = resultArgumentIndex === undefined ? call : args[resultArgumentIndex]
  const prefix = resultArgumentIndex === undefined ? '' : call + (go ? '\n' : '; ')
  const type = nativeType(returnType === 'void' ? parameters[resultArgumentIndex].type : returnType, go)
  const assignment = go ? 'var answer ' + type + ' = ' : type + ' answer = '
  return (go ? goTemplate : cppTemplate)
    .replace('@DECLARATIONS@', declarations.join('\n        '))
    .replace('@POINTERS@', args.map(name => '&' + name).join(', '))
    .replace('@CALL@', prefix + assignment + result)
    .replace('@EMPTY@', type.startsWith('[]') ? 'if answer == nil { answer = ' + type + '{} }' : '')
    .replace('@TYPE@', returnType)
}
