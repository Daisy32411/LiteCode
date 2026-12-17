import type { Language } from './editorSettings'
// Java method signatures for the runner catalog. Existing local drafts take precedence.
const signatures: Readonly<Record<string, string>> = {
  '1': 'int[] twoSum(int[] nums, int target)',
  '2': 'boolean isValid(String s)',
  '3': 'boolean containsDuplicate(int[] nums)',
  '4': 'boolean canConstruct(String letters, String word)',
  '5': 'boolean isPalindrome(String s)',
  '6': 'int search(int[] nums, int target)',
  '7': 'int[] mergeSortedArrays(int[] a, int[] b)',
  '8': 'void moveZeroes(int[] nums)',
  '9': 'int maxProfit(int[] prices)',
  '10': 'int missingNumber(int[] nums)',
  '11': 'String longestCommonPrefix(String[] words)',
  '12': 'int climbStairs(int n)',
  '13': 'int lengthOfLongestSubstring(String s)',
  '14': 'int[][] threeSum(int[] nums)',
  '15': 'int[][] mergeIntervals(int[][] intervals)',
  '16': 'int[] productExceptSelf(int[] nums)',
  '17': 'long maxSubArray(int[] nums)',
  '18': 'int[] topKFrequent(int[] nums, int k)',
  '19': 'String[][] groupAnagrams(String[] words)',
  '20': 'int evalRPN(String[] tokens)',
  '21': 'int numIslands(int[][] grid)',
  '22': 'long uniquePathsWithObstacles(int[][] grid)',
  '23': 'int coinChange(int[] coins, int amount)',
  '24': 'boolean canFinish(int n, int[][] pairs)',
  '25': 'int lengthOfLIS(int[] nums)',
  '26': 'String minWindow(String source, String target)',
  '27': 'long trap(int[] heights)',
  '28': 'double findMedianSortedArrays(int[] a, int[] b)',
  '29': 'long largestRectangleArea(int[] heights)',
  '30': 'int minDistance(String source, String target)',
}

export function supportsJavaRun(id: string): boolean {
  return Object.hasOwn(signatures, id)
}

// Reads the ordered parameter names and types from the Java starter signature.
export function javaParameters(id: string): { type: string; name: string }[] {
  if (!supportsJavaRun(id)) return []
  const signature = signatures[id]
  return signature.slice(signature.indexOf('(') + 1, -1).split(', ').filter(Boolean).map(parameter => {
    const [type, name] = parameter.split(' ')
    return { type, name }
  })
}

export function javaStarter(id: string): string {
  if (!supportsJavaRun(id)) return ''
  return `public class Solution {
    public ${signatures[id]} {
        // Write your solution here.
        throw new UnsupportedOperationException("Not implemented");
    }
}
`
}

const pythonTypes: Readonly<Record<string, string>> = {
  int: 'int', long: 'int', String: 'str', boolean: 'bool', double: 'float', void: 'None',
}

export function pythonType(type: string): string {
  return type.endsWith('[]') ? 'list[' + pythonType(type.slice(0, -2)) + ']' : pythonTypes[type]
}

// Uses the method name and argument order of the shared problem catalog.
export function pythonStarter(id: string): string {
  if (!supportsJavaRun(id)) return ''
  const [type, method] = signatures[id].slice(0, signatures[id].indexOf('(')).split(' ')
  const args = ['self', ...javaParameters(id).map(parameter => parameter.name + ': ' + pythonType(parameter.type))]
  return `class Solution:
    def ${method}(${args.join(', ')}) -> ${pythonType(type)}:
        # Write your solution here.
        raise NotImplementedError
`
}

const javascriptTypes: Readonly<Record<string, string>> = {
  int: 'number', long: 'number | bigint', String: 'string', boolean: 'boolean', double: 'number', void: 'void',
}

export function javascriptType(type: string): string {
  return type.endsWith('[]') ? javascriptType(type.slice(0, -2)) + '[]' : javascriptTypes[type]
}

// Generates the method expected by the Node.js runner.
export function javascriptStarter(id: string): string {
  if (!supportsJavaRun(id)) return ''
  const [type, method] = signatures[id].slice(0, signatures[id].indexOf('(')).split(' ')
  const parameters = javaParameters(id)
  const docs = parameters.map(parameter => `   * @param {${javascriptType(parameter.type)}} ${parameter.name}`)
  return `class Solution {
  /**
${docs.join('\n')}
   * @returns {${javascriptType(type)}}
   */
  ${method}(${parameters.map(parameter => parameter.name).join(', ')}) {
    // Write your solution here.
    throw new Error('Not implemented');
  }
}
`
}

const cppTypes: Record<string, string> = {
  int: 'int', long: 'long long', String: 'string', boolean: 'bool', double: 'double', void: 'void',
}
const goTypes: Record<string, string> = {
  int: 'int', long: 'int64', String: 'string', boolean: 'bool', double: 'float64', void: '',
}

export function parameterType(type: string, language: Language): string {
  if (language === 'java') return type
  if (language === 'python') return pythonType(type)
  if (language === 'javascript' || language === 'typescript') return javascriptType(type)
  if (type.endsWith('[]')) {
    const inner = parameterType(type.slice(0, -2), language)
    return language === 'go' ? '[]' + inner : 'vector<' + inner + '>'
  }
  return language === 'go' ? goTypes[type] : cppTypes[type]
}

function signatureFor(id: string, language: Language) {
  const [type, method] = signatures[id].split('(')[0].split(' ')
  const args = javaParameters(id).map(({ type, name }) => {
    const localType = parameterType(type, language)
    if (language === 'go') return name + ' ' + localType
    if (language === 'cpp') return localType + (type.endsWith('[]') ? '& ' : ' ') + name
    return name + ': ' + localType
  })
  return { signature: method + '(' + args.join(', ') + ')', result: parameterType(type, language) }
}

export function typescriptStarter(id: string): string {
  if (!supportsJavaRun(id)) return ''
  const { signature, result } = signatureFor(id, 'typescript')
  return `class Solution {
  ${signature}: ${result} {
    throw new Error('Not implemented');
  }
}
`
}

export function cppStarter(id: string): string {
  if (!supportsJavaRun(id)) return ''
  const { signature, result } = signatureFor(id, 'cpp')
  return `class Solution {
public:
    ${result} ${signature} {
        throw logic_error("Not implemented");
    }
};
`
}

export function goStarter(id: string): string {
  if (!supportsJavaRun(id)) return ''
  const { signature, result } = signatureFor(id, 'go')
  return `package main

func ${signature}${result ? ' ' + result : ''} {
    panic("Not implemented")
}
`
}
