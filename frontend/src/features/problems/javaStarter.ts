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
