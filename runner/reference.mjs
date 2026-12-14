// Computes trusted answers for custom tests without loading user code.
import { isMainThread, parentPort, workerData } from 'node:worker_threads'

const billion = 1_000_000_000
const normalSize = 100_000
const intMin = -2_147_483_648
const intMax = 2_147_483_647
const lowerCase = /^[a-z]*$/
const letters = /^[A-Za-z]*$/
const printable = /^[\x20-\x7e]*$/

class InvalidTest extends Error {}

// Rejects an input that falls outside the problem statement.
function requireInput(condition, message) {
  if (!condition) throw new InvalidTest('Invalid test input. ' + message)
}

// Checks the inclusive limits for an integer.
function range(value, min, max, name) {
  requireInput(Number.isInteger(value) && value >= min && value <= max, `${name} must be between ${min} and ${max}.`)
}

// Checks the length limits for an array or a string.
function size(value, min, max, name) {
  requireInput(value.length >= min && value.length <= max, `${name} must have between ${min} and ${max} elements or characters.`)
}

// Checks the size and numeric bounds of an array.
function numbers(values, name, minSize = 0, maxSize = normalSize, min = -billion, max = billion) {
  size(values, minSize, maxSize, name)
  requireInput(values.every(value => value >= min && value <= max), `${name} values must be between ${min} and ${max}.`)
}

// Checks a string against its allowed characters and length.
function string(value, name, pattern, alphabet, min = 0, max = normalSize) {
  size(value, min, max, name)
  requireInput(pattern.exec(value)?.[0] === value, `${name} must contain only ${alphabet}.`)
}

// Checks sorted numeric input, optionally excluding duplicate values.
function sorted(values, name, distinct = false) {
  for (let i = 1; i < values.length; i++) {
    requireInput(distinct ? values[i - 1] < values[i] : values[i - 1] <= values[i],
      distinct ? `${name} must be strictly increasing.` : `${name} must be sorted in nondecreasing order.`)
  }
}

// Counts each integer or character without losing duplicates.
function frequencies(values) {
  const counts = new Map()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return counts
}

// 1. Finds the unique pair, rejecting zero or multiple solutions.
function twoSum(nums, target) {
  numbers(nums, 'nums', 2)
  range(target, -billion, billion, 'target')
  const seen = new Map()
  let pair
  for (let j = 0; j < nums.length; j++) {
    const previous = seen.get(target - nums[j])
    if (previous) {
      requireInput(pair === undefined && previous.count === 1, 'Exactly one pair must sum to target.')
      pair = [previous.index, j]
    }
    const existing = seen.get(nums[j])
    if (existing) existing.count++
    else seen.set(nums[j], { index: j, count: 1 })
  }
  requireInput(pair !== undefined, 'Exactly one pair must sum to target. This input has no such pair.')
  return pair
}

// 2. Checks bracket types and nesting.
function isValid(s) {
  string(s, 's', /^[()[\]{}]*$/, 'brackets (), [] and {}')
  const closes = { '(': ')', '[': ']', '{': '}' }
  const stack = []
  for (const char of s) {
    if (closes[char]) stack.push(closes[char])
    else if (stack.pop() !== char) return false
  }
  return stack.length === 0
}

// 3. Detects repeated values.
function containsDuplicate(nums) {
  numbers(nums, 'nums')
  return new Set(nums).size < nums.length
}

// 4. Uses each available letter at most as often as it occurs.
function canConstruct(letters, word) {
  string(letters, 'letters', lowerCase, 'lowercase English letters')
  string(word, 'word', lowerCase, 'lowercase English letters')
  const available = frequencies(letters)
  for (const char of word) {
    const remaining = available.get(char) ?? 0
    if (remaining === 0) return false
    available.set(char, remaining - 1)
  }
  return true
}

// 5. Compares the case-insensitive letters and digits.
function isPalindrome(s) {
  string(s, 's', printable, 'printable ASCII characters')
  const clean = s.replace(/[^A-Za-z0-9]/g, '').toLowerCase()
  for (let i = 0; i < clean.length / 2; i++) {
    if (clean[i] !== clean[clean.length - 1 - i]) return false
  }
  return true
}

// Finds the first position whose value is at least the target.
function lowerBound(values, target) {
  let left = 0
  let right = values.length
  while (left < right) {
    const middle = Math.floor((left + right) / 2)
    if (values[middle] < target) left = middle + 1
    else right = middle
  }
  return left
}

// 6. Finds the target index in a strictly increasing array.
function search(nums, target) {
  numbers(nums, 'nums')
  range(target, -billion, billion, 'target')
  sorted(nums, 'nums', true)
  const index = lowerBound(nums, target)
  return nums[index] === target ? index : -1
}

// 7. Merges both sorted arrays, including duplicate values.
function mergeSortedArrays(a, b) {
  numbers(a, 'a')
  numbers(b, 'b')
  requireInput(a.length + b.length <= normalSize, 'a and b may have at most 100,000 values in total.')
  sorted(a, 'a')
  sorted(b, 'b')
  const merged = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (j === b.length || (i < a.length && a[i] <= b[j])) merged.push(a[i++])
    else merged.push(b[j++])
  }
  return merged
}

// 8. Returns the array after moving zeros to the end.
function moveZeroes(nums) {
  numbers(nums, 'nums')
  const output = nums.filter(value => value !== 0)
  while (output.length < nums.length) output.push(0)
  return output
}

// 9. Tracks the lowest purchase price before each sale.
function maxProfit(prices) {
  numbers(prices, 'prices', 1, normalSize, 0)
  let minimum = prices[0]
  let profit = 0
  for (const price of prices) {
    profit = Math.max(profit, price - minimum)
    minimum = Math.min(minimum, price)
  }
  return profit
}

// 10. Subtracts the distinct values from the sum of the complete range.
function missingNumber(nums) {
  numbers(nums, 'nums', 0, normalSize, 0, nums.length)
  requireInput(new Set(nums).size === nums.length, 'nums must contain distinct values.')
  return nums.length * (nums.length + 1) / 2 - nums.reduce((sum, value) => sum + value, 0)
}

// 11. Shrinks the shared prefix while scanning the words.
function longestCommonPrefix(words) {
  size(words, 1, 1000, 'words')
  for (const word of words) string(word, 'Each word', lowerCase, 'lowercase English letters', 0, 500)
  let length = words[0].length
  for (const word of words) {
    let i = 0
    while (i < length && word[i] === words[0][i]) i++
    length = i
  }
  return words[0].slice(0, length)
}

// 12. Counts paths formed by taking one or two steps.
function climbStairs(n) {
  range(n, 1, 45, 'n')
  let previous = 1
  let current = 1
  for (let step = 2; step <= n; step++) [previous, current] = [current, previous + current]
  return current
}

// 13. Moves the sliding window past the last repeated character.
function lengthOfLongestSubstring(s) {
  string(s, 's', printable, 'printable ASCII characters')
  const last = new Map()
  let left = 0
  let longest = 0
  for (let right = 0; right < s.length; right++) {
    left = Math.max(left, (last.get(s[right]) ?? -1) + 1)
    last.set(s[right], right)
    longest = Math.max(longest, right - left + 1)
  }
  return longest
}

// 14. Finds distinct sorted triples with two pointers for each first value.
function threeSum(nums) {
  numbers(nums, 'nums', 3, 2000, -1_000_000, 1_000_000)
  const sortedNums = [...nums].sort((a, b) => a - b)
  const triples = []
  for (let i = 0; i < sortedNums.length - 2 && sortedNums[i] <= 0; i++) {
    if (i > 0 && sortedNums[i] === sortedNums[i - 1]) continue
    let left = i + 1
    let right = sortedNums.length - 1
    while (left < right) {
      const sum = sortedNums[i] + sortedNums[left] + sortedNums[right]
      if (sum < 0) left++
      else if (sum > 0) right--
      else {
        triples.push([sortedNums[i], sortedNums[left], sortedNums[right]])
        const previous = sortedNums[left]
        do { left++ } while (left < right && sortedNums[left] === previous)
        right--
      }
    }
  }
  return triples
}

// 15. Merges overlapping closed intervals in start order.
function mergeIntervals(intervals) {
  size(intervals, 0, normalSize, 'intervals')
  for (const row of intervals) {
    numbers(row, 'Each interval', 2, 2)
    requireInput(row[0] <= row[1], 'An interval start must be at most its end.')
  }
  const merged = []
  for (const [start, end] of [...intervals].sort((a, b) => a[0] - b[0])) {
    const previous = merged.at(-1)
    if (previous && start <= previous[1]) previous[1] = Math.max(previous[1], end)
    else merged.push([start, end])
  }
  return merged
}

// 16. Combines prefix and suffix products without division.
function productExceptSelf(nums) {
  size(nums, 2, normalSize, 'nums')
  let minimum = 1
  let maximum = 1
  let prefix = 1
  const output = []
  for (const value of nums) {
    const low = minimum * value
    const high = maximum * value
    minimum = Math.min(value, low, high)
    maximum = Math.max(value, low, high)
    requireInput(minimum >= intMin && maximum <= intMax, 'Every contiguous product must fit in a signed 32-bit integer.')
    output.push(prefix)
    prefix *= value
  }
  let suffix = 1
  for (let i = nums.length - 1; i >= 0; i--) {
    output[i] *= suffix
    range(output[i], intMin, intMax, 'Each resulting product')
    suffix *= nums[i]
  }
  return output
}

// 17. Keeps the best nonempty segment ending at each position.
function maxSubArray(nums) {
  numbers(nums, 'nums', 1)
  let ending = nums[0]
  let best = ending
  for (let i = 1; i < nums.length; i++) {
    ending = Math.max(nums[i], ending + nums[i])
    best = Math.max(best, ending)
  }
  return String(best)
}

// 18. Ranks values by frequency, then by their numeric value.
function topKFrequent(nums, k) {
  numbers(nums, 'nums', 1)
  const counts = frequencies(nums)
  range(k, 1, counts.size, 'k')
  return [...counts].sort(([a, countA], [b, countB]) => countB - countA || a - b)
    .slice(0, k).map(([value]) => value)
}

// 19. Groups words by their sorted letters.
function groupAnagrams(words) {
  size(words, 0, 10_000, 'words')
  const groups = new Map()
  for (const word of words) {
    string(word, 'Each word', lowerCase, 'lowercase English letters', 0, 100)
    const key = [...word].sort().join('')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(word)
  }
  return [...groups.values()]
}

const operators = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => Math.trunc(a / b),
}

// 20. Evaluates a valid postfix expression with a stack.
function evalRPN(tokens) {
  size(tokens, 1, normalSize, 'tokens')
  const stack = []
  for (const token of tokens) {
    if (!Object.hasOwn(operators, token)) {
      requireInput(/^[+-]?\d+$/.exec(token)?.[0] === token, 'Each token must be an integer or an operator.')
      const value = Number(token)
      range(value, intMin, intMax, 'Each operand')
      stack.push(value)
      continue
    }
    requireInput(stack.length >= 2, 'An operator is missing an operand.')
    const right = stack.pop()
    const left = stack.pop()
    requireInput(token !== '/' || right !== 0, 'The expression must not divide by zero.')
    const value = operators[token](left, right)
    range(value, intMin, intMax, 'Each intermediate result')
    stack.push(value)
  }
  requireInput(stack.length === 1, 'The tokens must form one complete expression.')
  return stack[0]
}

// Checks rectangular grids of zeros and ones; returns their width.
function gridWidth(grid, max) {
  size(grid, 1, max, 'Grid rows')
  const width = grid[0].length
  size(grid[0], 1, max, 'Grid columns')
  for (const row of grid) {
    requireInput(row.length === width && row.every(cell => cell === 0 || cell === 1),
      'The grid must be rectangular and contain only 0 and 1.')
  }
  return width
}

// 21. Counts four-connected components by consuming a copy of the grid.
function numIslands(grid) {
  const width = gridWidth(grid, 300)
  const land = grid.map(row => Uint8Array.from(row))
  let count = 0
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < width; col++) {
      if (!land[row][col]) continue
      count++
      const stack = [[row, col]]
      land[row][col] = 0
      while (stack.length) {
        const [r, c] = stack.pop()
        for (const [nextR, nextC] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
          if (!land[nextR]?.[nextC]) continue
          land[nextR][nextC] = 0
          stack.push([nextR, nextC])
        }
      }
    }
  }
  return count
}

// 22. Counts paths exactly, including counts above Number.MAX_SAFE_INTEGER.
function uniquePathsWithObstacles(grid) {
  const width = gridWidth(grid, 30)
  const ways = Array(width).fill(0n)
  ways[0] = 1n
  for (const row of grid) {
    for (let col = 0; col < width; col++) {
      ways[col] = row[col] === 1 ? 0n : ways[col] + (ways[col - 1] ?? 0n)
    }
  }
  return String(ways.at(-1))
}

// 23. Finds the minimum number of coins for each subtotal.
function coinChange(coins, amount) {
  numbers(coins, 'coins', 1, 50, 1, 10_000)
  range(amount, 0, 10_000, 'amount')
  const best = Array(amount + 1).fill(Infinity)
  best[0] = 0
  for (const coin of coins) {
    for (let subtotal = coin; subtotal <= amount; subtotal++) {
      best[subtotal] = Math.min(best[subtotal], best[subtotal - coin] + 1)
    }
  }
  return Number.isFinite(best[amount]) ? best[amount] : -1
}

// 24. Uses topological ordering to detect a prerequisite cycle.
function canFinish(n, pairs) {
  range(n, 1, normalSize, 'n')
  size(pairs, 0, 200_000, 'pairs')
  const dependents = Array.from({ length: n }, () => [])
  const prerequisites = new Int32Array(n)
  for (const pair of pairs) {
    numbers(pair, 'Each course pair', 2, 2, 0, n - 1)
    const [course, prerequisite] = pair
    dependents[prerequisite].push(course)
    prerequisites[course]++
  }
  const queue = []
  for (let i = 0; i < n; i++) if (prerequisites[i] === 0) queue.push(i)
  for (let i = 0; i < queue.length; i++) {
    for (const course of dependents[queue[i]]) {
      if (--prerequisites[course] === 0) queue.push(course)
    }
  }
  return queue.length === n
}

// 25. Tracks the smallest tail for each increasing subsequence length.
function lengthOfLIS(nums) {
  numbers(nums, 'nums')
  const tails = []
  for (const value of nums) tails[lowerBound(tails, value)] = value
  return tails.length
}

// 26. Shrinks each covering window and preserves the earliest tie.
function minWindow(source, target) {
  string(source, 'source', letters, 'English letters', 1)
  string(target, 'target', letters, 'English letters', 1)
  const need = frequencies(target)
  let missing = target.length
  let left = 0
  let bestStart = 0
  let bestLength = Infinity
  for (let right = 0; right < source.length; right++) {
    const char = source[right]
    if (need.has(char)) {
      if (need.get(char) > 0) missing--
      need.set(char, need.get(char) - 1)
    }
    while (missing === 0) {
      const length = right - left + 1
      if (length < bestLength) {
        bestLength = length
        bestStart = left
      }
      const dropped = source[left++]
      if (need.has(dropped)) {
        need.set(dropped, need.get(dropped) + 1)
        if (need.get(dropped) > 0) missing++
      }
    }
  }
  return Number.isFinite(bestLength) ? source.slice(bestStart, bestStart + bestLength) : ''
}

// 27. Accumulates trapped water from the lower side.
function trap(heights) {
  numbers(heights, 'heights', 0, normalSize, 0)
  let left = 0
  let right = heights.length - 1
  let leftMax = 0
  let rightMax = 0
  let total = 0
  while (left <= right) {
    if (heights[left] <= heights[right]) {
      leftMax = Math.max(leftMax, heights[left])
      total += leftMax - heights[left++]
    } else {
      rightMax = Math.max(rightMax, heights[right])
      total += rightMax - heights[right--]
    }
  }
  return String(total)
}

// 28. Finds the median by partitioning the shorter input with binary search.
function findMedianSortedArrays(a, b) {
  numbers(a, 'a', 0, 200_000)
  numbers(b, 'b', 0, 200_000)
  const total = a.length + b.length
  range(total, 1, 200_000, 'Combined array length')
  sorted(a, 'a')
  sorted(b, 'b')
  if (a.length > b.length) [a, b] = [b, a]
  const half = Math.ceil(total / 2)
  let low = 0
  let high = a.length
  while (low <= high) {
    const i = Math.floor((low + high) / 2)
    const j = half - i
    const leftA = a[i - 1] ?? -Infinity
    const leftB = b[j - 1] ?? -Infinity
    const rightA = a[i] ?? Infinity
    const rightB = b[j] ?? Infinity
    if (leftA > rightB) high = i - 1
    else if (leftB > rightA) low = i + 1
    else {
      const left = Math.max(leftA, leftB)
      return total % 2 ? left : (left + Math.min(rightA, rightB)) / 2
    }
  }
  throw new Error('Unable to partition two sorted arrays')
}

// 29. Closes rectangles when a lower bar ends their span.
function largestRectangleArea(heights) {
  numbers(heights, 'heights', 0, normalSize, 0)
  const indices = []
  let best = 0
  for (let i = 0; i <= heights.length; i++) {
    const height = heights[i] ?? 0
    while (indices.length && heights[indices.at(-1)] > height) {
      const top = indices.pop()
      best = Math.max(best, heights[top] * (i - (indices.at(-1) ?? -1) - 1))
    }
    indices.push(i)
  }
  return String(best)
}

// 30. Computes the edit distance using two consecutive rows.
function minDistance(source, target) {
  string(source, 'source', lowerCase, 'lowercase English letters', 0, 1000)
  string(target, 'target', lowerCase, 'lowercase English letters', 0, 1000)
  let previous = Array.from({ length: target.length + 1 }, (_, i) => i)
  let current = Array(previous.length)
  for (let i = 1; i <= source.length; i++) {
    current[0] = i
    for (let j = 1; j <= target.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1,
        previous[j - 1] + Number(source[i - 1] !== target[j - 1]))
    }
    const row = previous
    previous = current
    current = row
  }
  return previous[target.length]
}

const solutions = {
  twoSum, isValid, containsDuplicate, canConstruct, isPalindrome, search,
  mergeSortedArrays, moveZeroes, maxProfit, missingNumber, longestCommonPrefix,
  climbStairs, lengthOfLongestSubstring, threeSum, mergeIntervals, productExceptSelf,
  maxSubArray, topKFrequent, groupAnagrams, evalRPN, numIslands, uniquePathsWithObstacles,
  coinChange, canFinish, lengthOfLIS, minWindow, trap, findMedianSortedArrays,
  largestRectangleArea, minDistance,
}

// Runs the solver selected by the trusted problem catalog.
export function referenceAnswer(method, args) {
  if (!Object.hasOwn(solutions, method)) throw new Error('Missing reference solution: ' + method)
  return solutions[method](...args)
}

if (!isMainThread) {
  try {
    parentPort.postMessage({ expected: referenceAnswer(workerData.method, workerData.args) })
  } catch (error) {
    if (!(error instanceof InvalidTest)) throw error
    parentPort.postMessage({ error: error.message })
  }
}
