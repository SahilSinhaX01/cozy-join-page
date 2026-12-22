export type SolveLog = {
  title: string;
  platform: number;
  detail: string;
  time: string;
  minutes?: number;
  language?: string;
  solution?: string;
};
export type Problem = SolveLog & {
  id: string;
  ref?: string;
  url?: string;
  topic?: string;
  summary?: string;
  approach?: string;
  cost?: string;
  runtime?: number;
  attempts?: number;
  example?: boolean;
};
function example(
  title: string,
  ref: string,
  detail: string,
  topic: string,
  time: string,
  minutes: number,
  runtime: number,
  attempts: number,
  summary: string,
  approach: string,
  cost: string,
  solution: string,
): Problem {
  const platform = ref.includes("/") ? 1 : 0;
  const url = platform
    ? `https://codeforces.com/problemset/problem/${ref}`
    : `https://leetcode.com/problems/${title.toLowerCase().replaceAll(" ", "-")}/`;
  return {
    title,
    ref,
    detail,
    topic,
    time,
    minutes,
    runtime,
    attempts,
    summary,
    approach,
    cost,
    solution,
    platform,
    url,
    id: ref,
    example: true,
    language: "Python 3",
  };
}
export const problems = [
  example(
    "Two Sum",
    "1",
    "Easy",
    "Hash map",
    "12 min ago",
    8,
    3,
    1,
    "Return the indices of two numbers whose sum equals the target.",
    "Keep the index of each number seen so far. Look up the missing complement before inserting the current value so an index is never reused.",
    "O(n) time · O(n) space",
    `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i`,
  ),
  example(
    "Add Two Numbers",
    "2",
    "Medium",
    "Linked list",
    "Yesterday",
    26,
    48,
    2,
    "Add two nonnegative integers represented as reversed linked lists of digits.",
    "Traverse both lists together. Keep the carry for the next digit, including a final node if needed.",
    "O(n + m) time · O(1) auxiliary space",
    `class Solution:
    def addTwoNumbers(self, l1, l2):
        head = node = ListNode()
        carry = 0
        while l1 or l2 or carry:
            total = carry
            if l1:
                total += l1.val
                l1 = l1.next
            if l2:
                total += l2.val
                l2 = l2.next
            carry, digit = divmod(total, 10)
            node.next = ListNode(digit)
            node = node.next
        return head.next`,
  ),
  example(
    "Merge Intervals",
    "56",
    "Medium",
    "Sorting",
    "2 days ago",
    22,
    16,
    2,
    "Combine overlapping intervals into disjoint ranges.",
    "Sort by starting point, then expand the most recent range whenever the next one overlaps.",
    "O(n log n) time · O(n) space",
    `class Solution:
    def merge(self, intervals):
        out = []
        for a, b in sorted(intervals):
            if not out or out[-1][1] < a:
                out.append([a, b])
            else:
                out[-1][1] = max(b, out[-1][1])
        return out`,
  ),
  example(
    "Binary Search",
    "704",
    "Easy",
    "Binary search",
    "3 days ago",
    10,
    1,
    1,
    "Find a target in a sorted array, or return -1.",
    "After testing the middle element, discard the half that cannot contain the target.",
    "O(log n) time · O(1) space",
    `class Solution:
    def search(self, nums, target):
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                lo = mid + 1
            else:
                hi = mid - 1
        return -1`,
  ),
  example(
    "Daily Temperatures",
    "739",
    "Medium",
    "Monotonic stack",
    "4 days ago",
    29,
    86,
    3,
    "Count how many days pass before a warmer temperature for each day.",
    "Store unresolved day indices in decreasing temperature order. Each day is pushed and removed at most once.",
    "O(n) time · O(n) space",
    `class Solution:
    def dailyTemperatures(self, temperatures):
        stack = []
        out = [0] * len(temperatures)
        for i, t in enumerate(temperatures):
            while stack and temperatures[stack[-1]] < t:
                j = stack.pop()
                out[j] = i - j
            stack.append(i)
        return out`,
  ),
  example(
    "First Missing Positive",
    "41",
    "Hard",
    "Array",
    "5 days ago",
    51,
    32,
    4,
    "Find the smallest missing positive integer without using an extra array.",
    "Move each value x in the range 1 to n to position x − 1. Skip duplicates. The first mismatch reveals the answer.",
    "O(n) time · O(1) space",
    `class Solution:
    def firstMissingPositive(self, nums):
        n = len(nums)
        for i in range(n):
            while 1 <= nums[i] <= n:
                j = nums[i] - 1
                if nums[j] == nums[i]:
                    break
                nums[i], nums[j] = nums[j], nums[i]
        for i, x in enumerate(nums, 1):
            if i != x:
                return i
        return n + 1`,
  ),
  example(
    "Watermelon",
    "4/A",
    "800",
    "Math",
    "3 hrs ago",
    6,
    46,
    1,
    "Can a watermelon be split into two positive even weights?",
    "The smallest pair is 2 + 2. Every even weight from four upward can be split by taking two first.",
    "O(1) time · O(1) space",
    `w = int(input())
print('YES' if w > 2 and w % 2 == 0 else 'NO')`,
  ),
  example(
    "Way Too Long Words",
    "71/A",
    "800",
    "Strings",
    "Yesterday",
    9,
    62,
    1,
    "Shorten words longer than ten characters using their first and last letters and the number of skipped characters.",
    "Process each word independently and keep short words unchanged.",
    "O(total characters) time · O(max word length) space",
    `for _ in range(int(input())):
    s = input().strip()
    if len(s) > 10:
        s = s[0] + str(len(s) - 2) + s[-1]
    print(s)`,
  ),
  example(
    "Team",
    "231/A",
    "800",
    "Implementation",
    "2 days ago",
    7,
    62,
    1,
    "Count the problems with at least two confident teammates.",
    "Sum each row of three votes and count the rows with a majority.",
    "O(n) time · O(1) space",
    `answer = 0
for _ in range(int(input())):
    if sum(map(int, input().split())) >= 2:
        answer += 1
print(answer)`,
  ),
  example(
    "Taxi",
    "158/B",
    "1100",
    "Greedy",
    "3 days ago",
    27,
    124,
    2,
    "Fit groups of one to four people into four-seat taxis without splitting groups.",
    "Pair groups of three with singles, pair groups of two, then fill any remaining seats with singles.",
    "O(n) time · O(n) input space",
    `n = int(input())
a = list(map(int, input().split()))
x, y, z, w = [a.count(i) for i in range(1, 5)]
x = max(0, x - z - 2 * (y % 2))
print(w + z + (y + 1) // 2 + (x + 3) // 4)`,
  ),
  example(
    "Boredom",
    "455/A",
    "1500",
    "Dynamic programming",
    "4 days ago",
    43,
    171,
    3,
    "Maximize points by choosing values while excluding adjacent values.",
    "Group equal values. For each possible value, either skip it or take all its points plus the best score two steps earlier.",
    "O(n + max value) time · O(max value) space",
    `from collections import Counter
n = int(input())
c = Counter(map(int, input().split()))
a = b = 0
for x in range(1, max(c) + 1):
    a, b = b, max(b, a + x * c[x])
print(b)`,
  ),
  example(
    "Woodcutters",
    "545/C",
    "1500",
    "Greedy",
    "5 days ago",
    36,
    155,
    2,
    "Fell as many trees as possible without occupying another tree’s position.",
    "Prefer falling left whenever possible. Fall right only if the next tree is clear. Track the rightmost occupied position.",
    "O(n) time · O(n) space",
    `n = int(input())
trees = [tuple(map(int, input().split())) for _ in range(n)]
end = float('-inf')
count = 0
for i, (x, h) in enumerate(trees):
    if x - h > end:
        count += 1
        end = x
    elif i == n-1 or x+h < trees[i+1][0]:
        count += 1
        end = x+h
    else:
        end = x
print(count)`,
  ),
];
export const repos = [
  {
    name: "gitfit",
    description:
      "A mobile dashboard that brings coding activity, practice goals and developer achievements together.",
    language: "TypeScript",
    stack: ["React", "Vite", "Tailwind CSS"],
    stars: 48,
    forks: 9,
    commits: 186,
    license: "MIT",
    changes: [
      [
        "Build notification inbox",
        "src/Inbox.tsx",
        "1 hr ago",
        "Add category filters, bookmarks and unread state.",
      ],
      [
        "Improve activity chart",
        "src/Chart.tsx",
        "Yesterday",
        "Group solves by range and label the selected bar.",
      ],
      [
        "Refresh badge icons",
        "src/Badges.tsx",
        "3 days ago",
        "Show a featured badge on developer profiles.",
      ],
    ],
    tasks: [
      "Add date filters to the activity log",
      "Test screen reader navigation",
      "Build notification inbox",
    ],
  },
  {
    name: "algorithms",
    description:
      "Annotated data structures and competitive programming solutions, organized by topic with complexity notes.",
    language: "Python",
    stack: ["pytest", "Jupyter"],
    stars: 31,
    forks: 12,
    commits: 142,
    license: "MIT",
    changes: [
      [
        "Add sliding window examples",
        "arrays/window.py",
        "2 days ago",
        "Include fixed and variable windows with edge cases.",
      ],
      [
        "Test tree traversal",
        "tests/test_tree.py",
        "4 days ago",
        "Cover empty trees and single nodes.",
      ],
      [
        "Explain shortest paths",
        "graphs/README.md",
        "6 days ago",
        "Document graph traversal trade-offs.",
      ],
    ],
    tasks: ["Add trie test cases", "Document heap operations", "Test tree traversal"],
  },
  {
    name: "devfolio",
    description:
      "A personal portfolio for sharing projects, technical writing and contact information.",
    language: "JavaScript",
    stack: ["React", "CSS Modules"],
    stars: 19,
    forks: 4,
    commits: 67,
    license: "MIT",
    changes: [
      [
        "Update project gallery",
        "src/Gallery.jsx",
        "4 days ago",
        "Add project tags and keyboard controls.",
      ],
      ["Compress thumbnails", "images/", "Last week", "Reduce page load time on mobile."],
    ],
    tasks: ["Improve contrast", "Write GitFit case study", "Update project gallery"],
  },
  {
    name: "contest-kit",
    description: "Reusable C++ templates and local sample tests for timed programming contests.",
    language: "C++",
    stack: ["CMake", "CTest"],
    stars: 12,
    forks: 3,
    commits: 52,
    license: "Apache 2.0",
    changes: [
      [
        "Add segment tree",
        "include/tree.hpp",
        "Last week",
        "Support range queries and point updates.",
      ],
      ["Expand sample inputs", "tests/", "2 weeks ago", "Include boundary conditions."],
    ],
    tasks: ["Benchmark range queries", "Document build steps", "Add segment tree"],
  },
];
