type Translation = readonly [title: string, statement: string, input: string, output: string, constraints: string]

const translations: Readonly<Record<string, Translation>> = {
  "Пара с заданной суммой": [
    "Pair with a Target Sum",
    "Return two distinct zero-based indices i < j whose values in nums add up to target. Exactly one pair exists.",
    "nums = [8, 1, 6, 4], target = 10",
    "[2, 3]",
    "2 to 100,000 values. Each value and the target have absolute value at most 10⁹.",
  ],
  "Проверка скобок": [
    "Balanced Brackets",
    "Check whether every bracket closes a bracket of the same type in the correct nesting order. The empty string is valid.",
    "s = \"{[()]}\"",
    "true",
    "0 to 100,000 characters, all drawn from (), [] and {}.",
  ],
  "Есть ли повторы": [
    "Find Duplicates",
    "Return true when any integer occurs more than once in the array. Otherwise return false.",
    "nums = [12, 4, 9, 4]",
    "true",
    "Up to 100,000 values with absolute value at most 10⁹.",
  ],
  "Сборка слова из букв": [
    "Build a Word",
    "Decide whether word can be made from the letters in letters. Each position in letters can be used once, in any order.",
    "letters = \"bbaac\", word = \"cab\"",
    "true",
    "Both strings contain only lowercase English letters and have length at most 100,000.",
  ],
  "Фраза задом наперёд": [
    "Palindrome Text",
    "Keep the ASCII letters and digits, ignore letter case, and check whether the resulting text reads the same in both directions. An empty result is a palindrome.",
    "s = \"No lemon, no melon!\"",
    "true",
    "Up to 100,000 printable ASCII characters.",
  ],
  "Поиск в отсортированном массиве": [
    "Binary Search",
    "Given a sorted array of distinct integers, return the zero-based index of target or -1 if it is absent. Use O(log n) comparisons for a nonempty array.",
    "nums = [-8, -2, 4, 11, 19], target = 11",
    "3",
    "Up to 100,000 values. Each value and the target have absolute value at most 10⁹.",
  ],
  "Слияние отсортированных массивов": [
    "Merge Sorted Arrays",
    "Merge two arrays sorted in nondecreasing order. Return a single sorted array containing every element from both inputs, including duplicates.",
    "a = [0, 5, 5], b = [1, 3, 5]",
    "[0, 1, 3, 5, 5, 5]",
    "At most 100,000 values across both arrays, each with absolute value at most 10⁹.",
  ],
  "Нули в конец": [
    "Move Zeroes to the End",
    "Move every zero to the end of the array while preserving the order of the other elements. Modify the input in place with O(1) extra space.",
    "nums = [0, 7, 0, -3, 5]",
    "nums becomes [7, -3, 5, 0, 0]",
    "Up to 100,000 values with absolute value at most 10⁹.",
  ],
  "Одна покупка и одна продажа": [
    "One Buy, One Sell",
    "Given daily prices, find the maximum profit from buying once and selling on a later day. Return 0 when no profitable trade exists.",
    "prices = [9, 4, 7, 2, 8]",
    "6",
    "1 to 100,000 prices, each from 0 to 10⁹.",
  ],
  "Пропущенное число": [
    "Missing Number",
    "An array of n distinct integers contains values from 0 through n. Return the only value missing from this range.",
    "nums = [5, 2, 0, 4, 1]",
    "3",
    "n is between 0 and 100,000.",
  ],
  "Общее начало слов": [
    "Longest Common Prefix",
    "Return the longest prefix shared by every string in a nonempty list. Return an empty string when the strings share no first letter.",
    "words = [\"plate\", \"plant\", \"plaza\"]",
    "\"pla\"",
    "1 to 1,000 strings of up to 500 lowercase English letters each.",
  ],
  "Подъём по ступенькам": [
    "Climbing Stairs",
    "Start at step 0. Each move climbs one or two steps. Count the distinct sequences of moves that reach step n.",
    "n = 4",
    "5",
    "n is between 1 and 45.",
  ],
  "Самый длинный участок без повторов": [
    "Longest Substring Without Repeats",
    "Find the length of the longest contiguous substring in which every character is distinct. Return 0 for an empty string.",
    "s = \"abcaef\"",
    "5",
    "Up to 100,000 printable ASCII characters.",
  ],
  "Три числа с нулевой суммой": [
    "Zero-Sum Triplets",
    "Return all distinct triples of values at different indices that sum to zero. Sort the values within each triple. The order of triples is arbitrary.",
    "nums = [-4, -2, -1, 0, 1, 3]",
    "[[-4, 1, 3], [-2, -1, 3], [-1, 0, 1]]",
    "3 to 2,000 values with absolute value at most 10⁶.",
  ],
  "Объединение интервалов": [
    "Merge Intervals",
    "Merge overlapping closed intervals, including intervals that meet at an endpoint. Return the merged intervals sorted by their starting values.",
    "intervals = [[7, 9], [1, 3], [3, 6], [8, 11]]",
    "[[1, 6], [7, 11]]",
    "Up to 100,000 intervals with endpoints between -10⁹ and 10⁹. Each start is at most its end.",
  ],
  "Произведение остальных элементов": [
    "Product of All Other Elements",
    "For each index, return the product of values at every other index. Work in O(n) time without division.",
    "nums = [2, 3, 0, 4]",
    "[0, 0, 24, 0]",
    "2 to 100,000 values. Every contiguous product and every result fits in a signed 32-bit integer.",
  ],
  "Лучшая сумма отрезка": [
    "Maximum Subarray Sum",
    "Find the largest sum of any nonempty contiguous segment of a nonempty integer array.",
    "nums = [-5, 4, -1, 3, -8, 2]",
    "6",
    "Up to 100,000 values with absolute value at most 10⁹. Use a signed 64-bit integer for the sum.",
  ],
  "Частые числа": [
    "Most Frequent Values",
    "Return the k distinct values with the highest frequency in decreasing order of frequency. When frequencies tie, rank the smaller value first.",
    "nums = [9, 2, 9, 4, 2, 9, 4], k = 2",
    "[9, 2]",
    "1 to 100,000 values with absolute value at most 10⁹. k is at least 1 and at most the distinct value count.",
  ],
  "Семейства анаграмм": [
    "Group Anagrams",
    "Group words that contain the same letters with the same counts. Keep duplicates. Groups and words within a group may be returned in any order.",
    "words = [\"tea\", \"row\", \"eat\", \"ate\", \"owl\"]",
    "[[\"tea\", \"eat\", \"ate\"], [\"row\"], [\"owl\"]]",
    "Up to 10,000 words, each up to 100 lowercase English letters.",
  ],
  "Вычисление выражения в обратной польской записи": [
    "Evaluate Reverse Polish Notation",
    "Evaluate an expression made up of integer operands and the operators +, -, * and /. The earlier operand is on the left. Truncate division toward zero.",
    "tokens = [\"8\", \"3\", \"-\", \"2\", \"*\"]",
    "10",
    "Up to 100,000 tokens. The expression is valid, never divides by zero, and all values fit in a signed 32-bit integer.",
  ],
  "Острова на карте": [
    "Count the Islands",
    "Count the connected groups of land in a rectangular grid. A 1 is land and a 0 is water. Land cells connect through shared edges.",
    "grid = [[1, 1, 0], [0, 0, 1], [1, 0, 1]]",
    "3",
    "1 to 300 rows and 1 to 300 columns.",
  ],
  "Маршрут по клеткам": [
    "Paths Around Obstacles",
    "Count the paths from the top-left cell to the bottom-right cell. You may move only right or down. A 1 blocks a cell and a 0 leaves it open. A blocked endpoint gives a result of 0.",
    "grid = [[0, 0, 0], [0, 1, 0], [0, 0, 0]]",
    "2",
    "1 to 30 rows and columns. The result fits in a signed 64-bit integer.",
  ],
  "Минимальное число монет": [
    "Fewest Coins",
    "Find the fewest coins that sum to amount when each denomination can be used any number of times. Return -1 when the sum is impossible.",
    "coins = [1, 4, 6], amount = 8",
    "2",
    "1 to 50 denominations, each from 1 to 10,000. amount is between 0 and 10,000.",
  ],
  "Порядок курсов": [
    "Course Prerequisites",
    "Courses are numbered 0 through n - 1. Each pair [course, prerequisite] requires taking the second course first. Return whether all courses can be completed.",
    "n = 3, pairs = [[1, 0], [2, 1]]",
    "true",
    "1 to 100,000 courses and up to 200,000 pairs.",
  ],
  "Растущая подпоследовательность": [
    "Longest Increasing Subsequence",
    "Find the length of the longest strictly increasing subsequence. You may skip elements while keeping their original order. An empty array gives 0.",
    "nums = [7, 2, 5, 3, 6, 4, 8]",
    "4",
    "Up to 100,000 values with absolute value at most 10⁹.",
  ],
  "Кратчайший фрагмент с нужными буквами": [
    "Shortest Covering Substring",
    "Return the shortest substring of source that contains every character of target with the required counts. Break ties by choosing the earliest start. Return an empty string when no substring qualifies.",
    "source = \"CAXXAACB\", target = \"AAB\"",
    "\"AACB\"",
    "Both strings have length 1 to 100,000 and contain case-sensitive English letters.",
  ],
  "Вода между столбцами": [
    "Water Between Bars",
    "Each bar has unit width and a nonnegative height. Calculate how much rainwater remains trapped between the bars when water can flow over both outer edges.",
    "heights = [4, 1, 3, 0, 5]",
    "8",
    "Up to 100,000 bars, each of height at most 10⁹. Use a signed 64-bit integer for the volume.",
  ],
  "Медиана двух массивов": [
    "Median of Two Sorted Arrays",
    "Find the median across two sorted arrays. With an even total length, average the two middle values. Use O(log(m + n)) time.",
    "a = [1, 8], b = [2, 3, 9, 10]",
    "5.5",
    "1 to 200,000 values across both arrays, each with absolute value at most 10⁹.",
  ],
  "Максимальный прямоугольник под столбцами": [
    "Largest Rectangle Under Bars",
    "Find the maximum area of a rectangle that starts at the baseline and lies entirely below one or more adjacent unit-width bars. An empty array gives 0.",
    "heights = [3, 1, 4, 5, 2]",
    "8",
    "Up to 100,000 bars with heights from 0 to 10⁹. Use a signed 64-bit integer for the area.",
  ],
  "Расстояние между словами": [
    "Edit Distance",
    "Find the fewest single-character insertions, deletions, or substitutions that transform the first string into the second.",
    "source = \"stone\", target = \"money\"",
    "3",
    "Each string has up to 1,000 lowercase English letters. Empty strings are allowed.",
  ],
}

export function englishProblemTitle(title: string): string {
  return Object.hasOwn(translations, title) ? translations[title][0] : title
}

export function englishProblemDetails(title: string) {
  if (!Object.hasOwn(translations, title)) return undefined
  const [name, statement, input, output, constraints] = translations[title]
  return { title: name, description: statement, constraints, example: { input, output } }
}
