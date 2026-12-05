"""Curated Demo Mode question banks with genuinely distinct Easy, Medium, and Hard levels."""

from __future__ import annotations

import random

from backend.models.schemas import GeneratedQuestion, GeneratedQuiz

# Each domain has three completely separate question sets: Easy, Medium, and Hard.
# Each difficulty pool has 7 questions so 5 distinct questions can be chosen while
# avoiding recently repeated questions.

DEMO_QUIZ_BANK: dict[str, dict[str, list[dict]]] = {
    "python": {
        "Easy": [
            {
                "question_text": "Which Python data structure stores values as key-value pairs inside curly braces?",
                "options": ["List", "Dictionary", "Tuple", "Boolean"],
                "correct_index": 1,
                "explanation": "A dictionary (for example `{'name': 'Aarav'}`) stores data using keys and values inside curly braces.",
                "subtopic": "Dictionaries Basics",
            },
            {
                "question_text": "Which Python collection cannot be changed after you create it?",
                "options": ["List", "Dictionary", "Tuple", "Set"],
                "correct_index": 2,
                "explanation": "A tuple uses parentheses like `(1, 2, 3)` and stays fixed after creation, unlike a list or dictionary.",
                "subtopic": "Data Types & Mutability",
            },
            {
                "question_text": "What does `len([10, 20, 30])` return in Python?",
                "options": ["2", "3", "30", "10"],
                "correct_index": 1,
                "explanation": "The `len()` function counts how many items are inside the list. Since there are 3 numbers, it returns 3.",
                "subtopic": "Built-in Functions",
            },
            {
                "question_text": "Which keyword is used to define a function in Python?",
                "options": ["func", "define", "def", "function"],
                "correct_index": 2,
                "explanation": "Python functions always start with the `def` keyword, such as `def greet():`.",
                "subtopic": "Functions Basics",
            },
            {
                "question_text": "Which keyword catches an error that happens inside a `try` block?",
                "options": ["catch", "except", "rescue", "error"],
                "correct_index": 1,
                "explanation": "Python uses `try` and `except` to handle errors safely without crashing the program.",
                "subtopic": "Error Handling",
            },
            {
                "question_text": "What value does `bool([])` give in Python?",
                "options": ["True", "False", "0", "None"],
                "correct_index": 1,
                "explanation": "An empty list `[]` has nothing inside it, so Python treats it as `False` in truth checks.",
                "subtopic": "Booleans & Truthiness",
            },
            {
                "question_text": "What symbol is used to write a single-line comment in Python?",
                "options": ["//", "#", "--", "/*"],
                "correct_index": 1,
                "explanation": "Python ignores anything written after `#` on a line, making it useful for short notes in code.",
                "subtopic": "Python Syntax",
            },
        ],
        "Medium": [
            {
                "question_text": "What does `student.get('grade', 'Not Graded')` return if `'grade'` is NOT in the dictionary `student`?",
                "options": ["Raises KeyError", "Returns None", "Returns 'Not Graded'", "Adds 'grade' to student"],
                "correct_index": 2,
                "explanation": "Using `.get(key, default)` safely returns the fallback value `'Not Graded'` instead of crashing with a KeyError.",
                "subtopic": "Dictionary Methods",
            },
            {
                "question_text": "What is the output of `[x * 2 for x in range(4) if x % 2 == 1]`?",
                "options": ["[0, 2, 4, 6]", "[2, 6]", "[1, 3]", "[0, 4]"],
                "correct_index": 1,
                "explanation": "`range(4)` gives 0, 1, 2, 3. The filter `x % 2 == 1` keeps odd numbers (1 and 3), and multiplying by 2 yields `[2, 6]`.",
                "subtopic": "List Comprehensions",
            },
            {
                "question_text": "If `a = [1, 2]` and `b = a`, then you run `b.append(3)`, what is `a`?",
                "options": ["[1, 2]", "[1, 2, 3]", "[3]", "Raises TypeError"],
                "correct_index": 1,
                "explanation": "`b = a` makes both names point to the exact same list in memory, so changing `b` also changes `a`.",
                "subtopic": "References & Mutability",
            },
            {
                "question_text": "Why is checking `if item in my_set:` much faster than `if item in my_list:` for 100,000 items?",
                "options": [
                    "Sets sort items alphabetically first",
                    "Sets use hashing for O(1) average lookup instead of scanning item by item",
                    "Lists must convert every item to a string",
                    "Sets store data on disk instead of RAM",
                ],
                "correct_index": 1,
                "explanation": "A list checks items one by one in O(n) time, whereas a set uses a hash table to jump directly to the item in O(1) average time.",
                "subtopic": "Time Complexity & Sets",
            },
            {
                "question_text": "What does `words = 'learn mate ai'.split()` produce?",
                "options": [
                    "['l', 'e', 'a', 'r', 'n']",
                    "['learn', 'mate', 'ai']",
                    "('learn', 'mate', 'ai')",
                    "'learnmateai'",
                ],
                "correct_index": 1,
                "explanation": "Calling `.split()` with no arguments splits a string wherever there is whitespace and returns a list of words.",
                "subtopic": "String Manipulation",
            },
            {
                "question_text": "In a `try / except / finally` block, when does the `finally` section run?",
                "options": [
                    "Only when no exception occurs",
                    "Only when an exception is caught",
                    "Always, whether an exception happened or not",
                    "Only if `return` is not used",
                ],
                "correct_index": 2,
                "explanation": "The `finally` block is guaranteed to run at the end so cleanup actions like closing files always happen.",
                "subtopic": "Exception Flow",
            },
            {
                "question_text": "What is the result of `list(zip(['a', 'b'], [1, 2, 3]))`?",
                "options": [
                    "[('a', 1), ('b', 2)]",
                    "[('a', 1), ('b', 2), (None, 3)]",
                    "Raises ValueError",
                    "{'a': 1, 'b': 2}",
                ],
                "correct_index": 0,
                "explanation": "`zip()` pairs items from each sequence and stops as soon as the shorter sequence runs out.",
                "subtopic": "Iterables & Zip",
            },
        ],
        "Hard": [
            {
                "question_text": "Why is `def add_item(item, bucket=[]):` considered a classic Python bug?",
                "options": [
                    "Lists cannot be default parameters in Python",
                    "The default list is created once at function definition and shared across calls",
                    "Python raises a SyntaxError when calling it twice",
                    "The list becomes immutable after the first call",
                ],
                "correct_index": 1,
                "explanation": "Mutable default arguments are evaluated once when `def` runs, so every call without `bucket` mutates the same list. Use `bucket=None` instead.",
                "subtopic": "Mutable Default Arguments",
            },
            {
                "question_text": "Which object can safely be used as a Python dictionary key?",
                "options": [
                    "([1, 2], 'a')",
                    "(1, 'a', (2, 3))",
                    "{'x': 1}",
                    "['a', 'b']",
                ],
                "correct_index": 1,
                "explanation": "Dictionary keys must be hashable. A tuple containing only immutable elements like ints, strings, and nested tuples is hashable; lists and dicts are not.",
                "subtopic": "Hashability & Keys",
            },
            {
                "question_text": "What happens when you create `[lambda: i for i in range(3)]` and call the first function `funcs[0]()`?",
                "options": ["Returns 0", "Returns 2", "Returns 3", "Raises NameError"],
                "correct_index": 1,
                "explanation": "Python closures capture the variable `i` by reference (late binding). After the loop finishes, `i` is 2, so every lambda returns 2 unless bound via `i=i`.",
                "subtopic": "Closures & Late Binding",
            },
            {
                "question_text": "What is the key memory advantage of `(x * x for x in range(10**7))` compared to `[x * x for x in range(10**7)]`?",
                "options": [
                    "Generators compress integers in C memory",
                    "A generator yields one value lazily at a time instead of storing 10 million values in RAM",
                    "Generators run across multiple CPU cores automatically",
                    "List comprehensions cannot iterate over range objects",
                ],
                "correct_index": 1,
                "explanation": "Generator expressions produce items on demand in O(1) memory, whereas a list comprehension allocates space for all 10 million results at once.",
                "subtopic": "Generators & Lazy Evaluation",
            },
            {
                "question_text": "When designing a decorator `@timer`, why should you apply `@functools.wraps(func)` to the inner wrapper function?",
                "options": [
                    "To make the decorated function run twice as fast",
                    "To preserve the original function's `__name__` and `__doc__` metadata",
                    "To automatically cache return values",
                    "To catch exceptions inside the wrapped function",
                ],
                "correct_index": 1,
                "explanation": "Without `@wraps(func)`, inspection tools and docstrings see the wrapper's name instead of the original function's metadata.",
                "subtopic": "Decorators & Metadata",
            },
            {
                "question_text": "If `a = [[0] * 3] * 2` and you set `a[0][1] = 9`, what does `a` become?",
                "options": [
                    "[[0, 9, 0], [0, 0, 0]]",
                    "[[0, 9, 0], [0, 9, 0]]",
                    "[[9, 0, 0], [0, 0, 0]]",
                    "Raises IndexError",
                ],
                "correct_index": 1,
                "explanation": "Multiplying a list of lists duplicates references to the same inner list, so changing `a[0][1]` modifies both rows.",
                "subtopic": "Shallow Copying & References",
            },
            {
                "question_text": "In Python's `asyncio`, what happens if you call `time.sleep(5)` inside an `async def` coroutine?",
                "options": [
                    "Only that coroutine pauses while others run",
                    "The entire event loop blocks for 5 seconds, stalling all concurrent tasks",
                    "Python converts it to `await asyncio.sleep(5)` automatically",
                    "It raises RuntimeError immediately",
                ],
                "correct_index": 1,
                "explanation": "`time.sleep` is synchronous and blocks the single event-loop thread; async code must use `await asyncio.sleep(5)` to yield control.",
                "subtopic": "Async Event Loop",
            },
        ],
    },
    "algorithms": {
        "Easy": [
            {
                "question_text": "Which data structure works like a stack of plates: the last item put on top is the first one taken off?",
                "options": ["Queue", "Stack", "Array", "Graph"],
                "correct_index": 1,
                "explanation": "A Stack follows LIFO (Last-In, First-Out), just like taking the top plate off a stack.",
                "subtopic": "Stacks & Queues",
            },
            {
                "question_text": "Which data structure works like a ticket line: the first person in line is served first?",
                "options": ["Stack", "Queue", "Tree", "Hash Table"],
                "correct_index": 1,
                "explanation": "A Queue follows FIFO (First-In, First-Out), serving items in the exact order they arrived.",
                "subtopic": "Stacks & Queues",
            },
            {
                "question_text": "Before you can use Binary Search on a list of numbers, what must be true about the list?",
                "options": [
                    "All numbers must be positive",
                    "The list must already be sorted",
                    "The list must have an even length",
                    "All numbers must be unique",
                ],
                "correct_index": 1,
                "explanation": "Binary Search decides whether to look left or right by comparing with the middle item, which only works on sorted data.",
                "subtopic": "Searching Basics",
            },
            {
                "question_text": "What does O(1) time complexity mean in simple words?",
                "options": [
                    "The steps double as data grows",
                    "The operation takes the same constant number of steps regardless of input size",
                    "The loop runs once for every item",
                    "The program uses zero memory",
                ],
                "correct_index": 1,
                "explanation": "O(1) means constant time—looking up an array item by index takes 1 step whether the array has 10 or 10 million items.",
                "subtopic": "Big-O Basics",
            },
            {
                "question_text": "In a tree data structure, what is the very top node called?",
                "options": ["Leaf", "Root", "Branch", "Edge"],
                "correct_index": 1,
                "explanation": "The top starting node of a tree is called the Root, and nodes at the bottom with no children are called Leaves.",
                "subtopic": "Tree Terminology",
            },
            {
                "question_text": "If you check every item in an unsorted list of n items from start to finish, what is this called?",
                "options": ["Binary Search", "Linear Search", "Merge Sort", "Hashing"],
                "correct_index": 1,
                "explanation": "Checking elements one by one in order is Linear Search, taking up to n steps in the worst case.",
                "subtopic": "Searching Basics",
            },
            {
                "question_text": "What happens in recursion if a function forgets to include a base case?",
                "options": [
                    "It runs faster",
                    "It keeps calling itself until the call stack overflows",
                    "It automatically stops after 10 calls",
                    "It returns 0",
                ],
                "correct_index": 1,
                "explanation": "A base case tells recursion when to stop. Without it, the function calls itself endlessly until memory runs out.",
                "subtopic": "Recursion Basics",
            },
        ],
        "Medium": [
            {
                "question_text": "At most how many comparisons does Binary Search need to find a target in a sorted array of 1,024 elements?",
                "options": ["About 10", "About 512", "About 100", "1,024"],
                "correct_index": 0,
                "explanation": "Each comparison cuts the remaining range in half. Since 2^10 = 1,024, Binary Search needs at most ~10–11 steps (O(log n)).",
                "subtopic": "Binary Search Analysis",
            },
            {
                "question_text": "Which traversal uses a Queue to find the shortest path (fewest edges) in an unweighted graph?",
                "options": [
                    "Depth-First Search (DFS)",
                    "Breadth-First Search (BFS)",
                    "Quick Sort",
                    "Binary Search",
                ],
                "correct_index": 1,
                "explanation": "BFS explores nodes layer by layer (distance 1, then distance 2, etc.), guaranteeing the first time it reaches a node is via the shortest edge path.",
                "subtopic": "Graph Traversal",
            },
            {
                "question_text": "Why do we often pair a Hash Map with an array when solving the Two-Sum problem?",
                "options": [
                    "To sort the array in O(n) time",
                    "To check whether the needed complement (target - num) was seen in O(1) average time",
                    "To avoid storing negative numbers",
                    "To use O(1) extra memory",
                ],
                "correct_index": 1,
                "explanation": "Checking every pair takes O(n^2), whereas storing seen values in a Hash Map drops complement lookups to O(1), giving O(n) total time.",
                "subtopic": "Hash Maps & Problem Solving",
            },
            {
                "question_text": "Which sorting algorithm guarantees O(n log n) time even in the worst case on reverse-sorted input?",
                "options": ["Bubble Sort", "Insertion Sort", "Merge Sort", "Selection Sort"],
                "correct_index": 2,
                "explanation": "Merge Sort always splits the array evenly in half and merges in linear time, ensuring O(n log n) worst-case performance.",
                "subtopic": "Sorting Algorithms",
            },
            {
                "question_text": "How can you check whether brackets like `({[]})` are balanced in a single pass?",
                "options": [
                    "Sort the characters alphabetically",
                    "Push opening brackets onto a Stack and match each closing bracket with the top",
                    "Count total characters and check if the length is even",
                    "Use a Queue to compare first and last characters",
                ],
                "correct_index": 1,
                "explanation": "The most recent unmatched opening bracket must close first (LIFO), which makes a Stack the natural structure.",
                "subtopic": "Stack Applications",
            },
            {
                "question_text": "Which Binary Search Tree (BST) traversal visits all keys in sorted ascending order?",
                "options": ["Pre-order", "In-order", "Post-order", "Level-order"],
                "correct_index": 1,
                "explanation": "In-order traversal visits Left subtree -> Current node -> Right subtree, producing BST keys from smallest to largest.",
                "subtopic": "Binary Search Trees",
            },
            {
                "question_text": "What two properties tell you a problem is a strong candidate for Dynamic Programming?",
                "options": [
                    "Sorted input and constant memory",
                    "Overlapping subproblems and optimal substructure",
                    "Unweighted edges and zero cycles",
                    "Prime array length and unique values",
                ],
                "correct_index": 1,
                "explanation": "DP avoids recomputing identical subproblems by caching results when the best overall answer builds from optimal subproblem answers.",
                "subtopic": "Dynamic Programming",
            },
        ],
        "Hard": [
            {
                "question_text": "Why can Dijkstra's shortest-path algorithm fail when a graph contains negative edge weights?",
                "options": [
                    "Priority queues cannot store negative integers",
                    "A finalized vertex may later get a shorter path through a negative edge",
                    "BFS already solves negative-weight shortest paths",
                    "Negative edges always create infinite loops even without cycles",
                ],
                "correct_index": 1,
                "explanation": "Dijkstra assumes path costs only grow as edges are added, so once it locks in a node's distance, a later negative edge violates that assumption.",
                "subtopic": "Shortest Path Algorithms",
            },
            {
                "question_text": "What happens to Quick Sort's worst-case time complexity if the pivot is always the smallest element?",
                "options": [
                    "It stays O(n log n)",
                    "It degrades to O(n^2) because partitions are completely unbalanced",
                    "It improves to O(n)",
                    "It uses O(n^2) stack frames and O(1) comparisons",
                ],
                "correct_index": 1,
                "explanation": "Choosing extreme pivots reduces array size by only 1 each step (n + (n-1) + ... + 1), causing O(n^2) runtime unless randomized or median-of-three pivots are used.",
                "subtopic": "Sorting Edge Cases",
            },
            {
                "question_text": "When writing Binary Search with `mid = (low + high) // 2`, what classic bug happens if you update `low = mid` instead of `low = mid + 1` while `high = mid`?",
                "options": [
                    "The array gets modified in place",
                    "It can loop infinitely when `high - low == 1`",
                    "It skips the first element of the array",
                    "It converts O(log n) into O(n log n)",
                ],
                "correct_index": 1,
                "explanation": "When `high = low + 1`, integer floor division gives `mid = low`, so `low = mid` leaves the interval unchanged forever.",
                "subtopic": "Binary Search Invariants",
            },
            {
                "question_text": "In Kahn's algorithm for Topological Sort, how do you detect that a directed graph contains a cycle?",
                "options": [
                    "A vertex has more than two outgoing edges",
                    "Fewer than V vertices are processed before the zero-in-degree queue becomes empty",
                    "The graph has an odd number of edges",
                    "Any node has an in-degree greater than 1",
                ],
                "correct_index": 1,
                "explanation": "Nodes inside a directed cycle never reach in-degree 0, so Kahn's algorithm finishes having ordered fewer than all V vertices.",
                "subtopic": "Topological Sort & Cycles",
            },
            {
                "question_text": "How does combining Path Compression and Union by Rank improve Disjoint Set (Union-Find) operations?",
                "options": [
                    "Each `find` and `union` runs in O(log^2 n) worst-case time",
                    "Amortized time per operation drops to nearly constant O(alpha(n))",
                    "It sorts connected components automatically",
                    "It eliminates the parent array completely",
                ],
                "correct_index": 1,
                "explanation": "Flattening tree paths during `find` and attaching smaller trees under taller ones keeps tree height tiny—inverse Ackermann O(alpha(n)).",
                "subtopic": "Union-Find Optimization",
            },
            {
                "question_text": "Why does 0/1 Knapsack DP typically iterate capacity backwards when compressed to a 1D array?",
                "options": [
                    "To reduce space from O(n * W) to O(W) while preventing the same item from being reused multiple times",
                    "To sort items by weight/value ratio automatically",
                    "Because Python arrays only index efficiently in reverse",
                    "To convert an NP-complete problem into O(n) time",
                ],
                "correct_index": 0,
                "explanation": "Iterating capacity from W down to item weight ensures `dp[w - weight]` still holds the previous item row's value rather than reusing the current item.",
                "subtopic": "Space-Optimized DP",
            },
            {
                "question_text": "In a Sliding Window problem on an array with negative numbers, why does the standard two-pointer shrink condition for 'sum >= target' fail?",
                "options": [
                    "Arrays cannot hold negative integers in hash tables",
                    "Shrinking the window can increase the sum, breaking monotonicity",
                    "Prefix sums only work for positive numbers",
                    "Two pointers require the array to be sorted in descending order",
                ],
                "correct_index": 1,
                "explanation": "Standard sliding window assumes adding elements only grows the sum and removing shrinks it; negative numbers break that monotonic rule.",
                "subtopic": "Sliding Window Pitfalls",
            },
        ],
    },
    "mathematics": {
        "Easy": [
            {
                "question_text": "Solve for x in the equation: x + 6 = 14.",
                "options": ["6", "8", "20", "10"],
                "correct_index": 1,
                "explanation": "Subtract 6 from both sides: x = 14 - 6 = 8.",
                "subtopic": "Basic Algebra",
            },
            {
                "question_text": "What is the value of log_2(8)?",
                "options": ["2", "3", "4", "16"],
                "correct_index": 1,
                "explanation": "`log_2(8)` asks: 2 raised to what power equals 8? Since 2 * 2 * 2 = 8 (2^3), the answer is 3.",
                "subtopic": "Logarithms Basics",
            },
            {
                "question_text": "If you flip a fair coin once, what is the probability of getting Heads?",
                "options": ["0.25", "0.5", "0.75", "1.0"],
                "correct_index": 1,
                "explanation": "There are 2 equally likely outcomes (Heads or Tails), so 1 out of 2 gives 0.5 (50%).",
                "subtopic": "Probability Basics",
            },
            {
                "question_text": "What is the derivative of any constant number, like f(x) = 7?",
                "options": ["7", "1", "0", "7x"],
                "correct_index": 2,
                "explanation": "A constant never changes as x changes, so its rate of change (derivative) is always 0.",
                "subtopic": "Derivative Basics",
            },
            {
                "question_text": "In a right-angled triangle with legs 3 and 4, what is the hypotenuse?",
                "options": ["5", "6", "7", "12"],
                "correct_index": 0,
                "explanation": "By the Pythagorean theorem: sqrt(3^2 + 4^2) = sqrt(9 + 16) = sqrt(25) = 5.",
                "subtopic": "Geometry Basics",
            },
            {
                "question_text": "What is the mean (average) of the numbers 4, 6, and 8?",
                "options": ["5", "6", "7", "18"],
                "correct_index": 1,
                "explanation": "Add them up (4 + 6 + 8 = 18) and divide by 3 numbers: 18 / 3 = 6.",
                "subtopic": "Statistics Basics",
            },
            {
                "question_text": "What is 25% of 80?",
                "options": ["15", "20", "25", "40"],
                "correct_index": 1,
                "explanation": "25% is one quarter (1/4). Dividing 80 by 4 gives 20.",
                "subtopic": "Percentages",
            },
        ],
        "Medium": [
            {
                "question_text": "What is the derivative of f(x) = 3x^2 + 5x - 2?",
                "options": ["6x + 5", "3x + 5", "6x^2 + 5", "6x - 2"],
                "correct_index": 0,
                "explanation": "Using the power rule: d/dx(3x^2) = 6x, d/dx(5x) = 5, and the constant (-2) becomes 0.",
                "subtopic": "Differentiation Rules",
            },
            {
                "question_text": "If events A and B are independent with P(A) = 0.4 and P(B) = 0.5, what is P(A and B)?",
                "options": ["0.9", "0.2", "0.1", "0.45"],
                "correct_index": 1,
                "explanation": "For independent events, multiply their probabilities: P(A and B) = 0.4 * 0.5 = 0.2.",
                "subtopic": "Independent Probability",
            },
            {
                "question_text": "What is the determinant of the 2x2 matrix [[3, 1], [2, 4]]?",
                "options": ["10", "14", "5", "-10"],
                "correct_index": 0,
                "explanation": "For [[a, b], [c, d]], det = ad - bc = (3 * 4) - (1 * 2) = 12 - 2 = 10.",
                "subtopic": "Linear Algebra",
            },
            {
                "question_text": "Solve for x: 2x - 7 = 9.",
                "options": ["1", "8", "4", "16"],
                "correct_index": 1,
                "explanation": "Add 7 to both sides to get 2x = 16, then divide by 2 to get x = 8.",
                "subtopic": "Linear Equations",
            },
            {
                "question_text": "What is the dot product of vectors u = (2, -1) and v = (3, 4)?",
                "options": ["2", "10", "-2", "14"],
                "correct_index": 0,
                "explanation": "Multiply matching components and add: (2 * 3) + (-1 * 4) = 6 - 4 = 2.",
                "subtopic": "Vector Operations",
            },
            {
                "question_text": "At what x-value does the parabola f(x) = x^2 - 6x + 5 reach its minimum?",
                "options": ["x = -3", "x = 3", "x = 5", "x = 6"],
                "correct_index": 1,
                "explanation": "Set the derivative f'(x) = 2x - 6 = 0, which gives x = 3.",
                "subtopic": "Optimization",
            },
            {
                "question_text": "If log_2(x) = 5, what is the value of x?",
                "options": ["10", "25", "32", "64"],
                "correct_index": 2,
                "explanation": "Rewriting log_2(x) = 5 in exponential form gives x = 2^5 = 32.",
                "subtopic": "Logarithmic Equations",
            },
        ],
        "Hard": [
            {
                "question_text": "Using the chain rule, what is the derivative of f(x) = ln(x^2 + 1)?",
                "options": ["1 / (x^2 + 1)", "2x / (x^2 + 1)", "2x * ln(x^2 + 1)", "2 / (x^2 + 1)"],
                "correct_index": 1,
                "explanation": "Derivative of ln(u) is u'/u. With u = x^2 + 1 and u' = 2x, f'(x) = 2x / (x^2 + 1).",
                "subtopic": "Chain Rule",
            },
            {
                "question_text": "A test for a rare condition (1% prevalence) has 90% sensitivity and 10% false-positive rate. Roughly what is P(Condition | Positive)?",
                "options": ["About 90%", "About 50%", "About 8.3%", "About 1%"],
                "correct_index": 2,
                "explanation": "By Bayes' theorem: 0.01*0.90 / (0.01*0.90 + 0.99*0.10) = 0.009 / 0.108 ≈ 8.3%. Low base rate causes false positives to outnumber true positives.",
                "subtopic": "Bayes' Theorem",
            },
            {
                "question_text": "When is a square n x n matrix A NOT invertible?",
                "options": [
                    "When all diagonal entries are positive",
                    "When its determinant equals 0 (linearly dependent columns)",
                    "When its trace equals 1",
                    "When it is symmetric",
                ],
                "correct_index": 1,
                "explanation": "A determinant of 0 means the matrix collapses space into a lower dimension, so information is lost and no inverse exists.",
                "subtopic": "Matrix Invertibility",
            },
            {
                "question_text": "What does an eigenvector v of matrix A satisfy?",
                "options": [
                    "A * v = 0 for every v",
                    "A * v = lambda * v for some scalar eigenvalue lambda",
                    "v is always orthogonal to itself",
                    "A + v = I",
                ],
                "correct_index": 1,
                "explanation": "Applying transformation A to an eigenvector v only scales v by a factor lambda without rotating its direction.",
                "subtopic": "Eigenvalues & Eigenvectors",
            },
            {
                "question_text": "What is the definite integral of 3x^2 from x = 1 to x = 3?",
                "options": ["18", "26", "27", "8"],
                "correct_index": 1,
                "explanation": "An antiderivative of 3x^2 is x^3. Evaluating x^3 at 3 minus at 1 gives 3^3 - 1^3 = 27 - 1 = 26.",
                "subtopic": "Definite Integrals",
            },
            {
                "question_text": "If random variables X and Y have Var(X) = 4, Var(Y) = 9, and are independent, what is Var(X - Y)?",
                "options": ["5", "13", "-5", "36"],
                "correct_index": 1,
                "explanation": "For independent variables, variances ADD even when subtracting: Var(X - Y) = Var(X) + (-1)^2 * Var(Y) = 4 + 9 = 13.",
                "subtopic": "Variance Properties",
            },
            {
                "question_text": "In Gradient Descent, what happens if the learning rate is set far too high?",
                "options": [
                    "Convergence always speeds up safely",
                    "Steps overshoot the minimum and the loss can oscillate or diverge",
                    "The gradient becomes zero everywhere",
                    "It converts non-convex functions into convex ones",
                ],
                "correct_index": 1,
                "explanation": "Multiplying the gradient by an oversized step size jumps past the valley floor to steeper walls on the opposite side.",
                "subtopic": "Multivariable Optimization",
            },
        ],
    },
    "web": {
        "Easy": [
            {
                "question_text": "What does HTML stand for when building web pages?",
                "options": [
                    "High Transfer Machine Language",
                    "HyperText Markup Language",
                    "Hyperlink Text Management Logic",
                    "Home Tool Markup Layer",
                ],
                "correct_index": 1,
                "explanation": "HTML (HyperText Markup Language) defines the structure and content—like headings, buttons, and paragraphs—of a web page.",
                "subtopic": "HTML Fundamentals",
            },
            {
                "question_text": "Which React hook lets a component remember and update local values like a counter or text input?",
                "options": ["useEffect", "useState", "useId", "useLayout"],
                "correct_index": 1,
                "explanation": "`useState` creates a state value and an updater function so the UI re-renders automatically when the value changes.",
                "subtopic": "React Hooks Basics",
            },
            {
                "question_text": "Which HTTP method is normally used to read or fetch data from a server?",
                "options": ["POST", "GET", "DELETE", "PATCH"],
                "correct_index": 1,
                "explanation": "GET requests ask the server to send back data without changing anything on the server.",
                "subtopic": "HTTP Basics",
            },
            {
                "question_text": "Which HTML tag should wrap the main navigation menu of a website for better accessibility?",
                "options": ["<div class='top'>", "<nav>", "<span role='menu'>", "<header-links>"],
                "correct_index": 1,
                "explanation": "The `<nav>` semantic tag tells screen readers and browsers where the primary navigation links live.",
                "subtopic": "Semantic HTML",
            },
            {
                "question_text": "What does CSS control on a web page?",
                "options": [
                    "Database queries",
                    "Visual styling like colors, spacing, and layout",
                    "Server authentication tokens",
                    "JSON schema validation",
                ],
                "correct_index": 1,
                "explanation": "CSS (Cascading Style Sheets) controls how HTML elements look on screen across desktop and mobile sizes.",
                "subtopic": "CSS Basics",
            },
            {
                "question_text": "Which HTTP status code means 'Everything worked and the requested page or data was returned'?",
                "options": ["200 OK", "404 Not Found", "500 Server Error", "401 Unauthorized"],
                "correct_index": 0,
                "explanation": "200 OK is the standard success response for a completed request.",
                "subtopic": "HTTP Status Codes",
            },
            {
                "question_text": "Why do `<input>` fields need a matching `<label>` element?",
                "options": [
                    "Otherwise JavaScript cannot read the value",
                    "It helps screen readers and lets users click the label to focus the input",
                    "It encrypts the form data automatically",
                    "Browsers hide unlabeled inputs on mobile",
                ],
                "correct_index": 1,
                "explanation": "Proper labels make forms accessible to assistive technology and easier to tap on mobile devices.",
                "subtopic": "Web Accessibility",
            },
        ],
        "Medium": [
            {
                "question_text": "Which HTTP status code specifically indicates that a POST request created a brand-new resource?",
                "options": ["200 OK", "201 Created", "204 No Content", "304 Not Modified"],
                "correct_index": 1,
                "explanation": "201 Created tells the client the request succeeded and a new record (like a profile or quiz) was created.",
                "subtopic": "REST API Design",
            },
            {
                "question_text": "Why should secret API keys like `GEMINI_API_KEY` NEVER be placed in React frontend code?",
                "options": [
                    "React components cannot read strings longer than 20 characters",
                    "Anyone inspecting the browser bundle or Network tab can copy and abuse the key",
                    "Browsers strip headers named Authorization",
                    "Vite deletes files containing secrets",
                ],
                "correct_index": 1,
                "explanation": "All frontend JavaScript runs on the user's machine, so any key bundled into it is public. Secret keys must stay on the backend server.",
                "subtopic": "Web Security",
            },
            {
                "question_text": "In React, why do list items rendered with `.map()` need a stable unique `key` prop instead of using the array index when items can be reordered?",
                "options": [
                    "Keys style odd and even rows automatically",
                    "React uses keys to match each DOM node and preserve component state correctly across updates",
                    "Without keys, JavaScript arrays fail to iterate",
                    "Keys encrypt the DOM tree",
                ],
                "correct_index": 1,
                "explanation": "When items reorder or delete, array indexes shift and cause React to pair old state with the wrong item.",
                "subtopic": "React Rendering",
            },
            {
                "question_text": "What does CORS (Cross-Origin Resource Sharing) control?",
                "options": [
                    "How fast SQLite queries execute",
                    "Which frontend origins a browser allows to read responses from a backend API",
                    "Responsive CSS grid column counts",
                    "HTTPS certificate renewal",
                ],
                "correct_index": 1,
                "explanation": "Browsers enforce the Same-Origin Policy; CORS headers let the backend explicitly whitelist trusted frontend origins.",
                "subtopic": "Browser Security & CORS",
            },
            {
                "question_text": "In `useEffect(() => { ... }, [studentId])`, when does the effect run?",
                "options": [
                    "Only once when the whole browser opens",
                    "After the initial render and whenever `studentId` changes",
                    "Before every single keystroke regardless of props",
                    "Only when the user clicks a button",
                ],
                "correct_index": 1,
                "explanation": "The dependency array `[studentId]` tells React to re-run the effect only after mount and whenever `studentId` gets a new value.",
                "subtopic": "React Hooks Lifecycle",
            },
            {
                "question_text": "What is the key difference between HTTP PUT and PATCH when updating a profile?",
                "options": [
                    "PUT replaces the full resource representation while PATCH applies a partial update",
                    "PATCH can only create new records",
                    "PUT never sends a request body",
                    "PATCH bypasses backend validation",
                ],
                "correct_index": 0,
                "explanation": "PUT sends the complete updated object, whereas PATCH updates only specific fields (like toggling `completed: true`).",
                "subtopic": "HTTP Methods",
            },
            {
                "question_text": "Why does returning a 422 or 400 JSON error without a stack trace improve security?",
                "options": [
                    "It hides internal file paths, framework versions, and database structure from attackers",
                    "It compresses the response faster",
                    "Browsers automatically retry 500 errors",
                    "It disables CORS checks",
                ],
                "correct_index": 0,
                "explanation": "Raw stack traces expose internal implementation details useful to attackers; clean user-friendly messages protect the server.",
                "subtopic": "API Error Hygiene",
            },
        ],
        "Hard": [
            {
                "question_text": "Why can calling `setCount(count + 1)` twice inside one event handler only increment `count` by 1 instead of 2?",
                "options": [
                    "React ignores the second state call",
                    "Both calls read the same stale `count` snapshot from that render; functional updates `c => c + 1` fix it",
                    "JavaScript batches arithmetic operators asynchronously",
                    "State variables are read-only inside callbacks",
                ],
                "correct_index": 1,
                "explanation": "React state inside an event handler reflects the render's snapshot. Using `setCount(c => c + 1)` chains updates against the latest queued value.",
                "subtopic": "React State Batching",
            },
            {
                "question_text": "If a FastAPI endpoint awaits a synchronous `requests.get()` or heavy blocking CPU work directly inside `async def`, what happens?",
                "options": [
                    "FastAPI moves it to a GPU automatically",
                    "It blocks the ASGI event loop, stalling concurrent requests on that worker",
                    "Uvicorn drops the TCP connection after 10ms",
                    "Pydantic skips validation",
                ],
                "correct_index": 1,
                "explanation": "Blocking calls inside `async def` freeze the single event loop thread; use non-blocking async clients or regular `def` endpoints.",
                "subtopic": "FastAPI Concurrency",
            },
            {
                "question_text": "Why is storing quiz `correct_index` in React state and grading on the frontend a security vulnerability?",
                "options": [
                    "React cannot compare integers reliably",
                    "Users can inspect network payloads or modify client JavaScript to read answers or submit fake scores",
                    "JSON strips boolean fields in browsers",
                    "SQLite refuses integer scores sent from browsers",
                ],
                "correct_index": 1,
                "explanation": "Client state is fully under the user's control. Answers must stay on the server and scores must be computed deterministically on the backend.",
                "subtopic": "Client-Server Trust Boundary",
            },
            {
                "question_text": "When an async `useEffect` fetches user data on `studentId` change, how do you prevent a slow earlier request from overwriting newer data?",
                "options": [
                    "Use `localStorage.clear()` before every fetch",
                    "Track an `isActive` flag (or AbortController) in the cleanup function to ignore stale responses",
                    "Wrap `fetch` in `JSON.stringify`",
                    "Remove the dependency array completely",
                ],
                "correct_index": 1,
                "explanation": "Returning a cleanup function that sets `isActive = false` or aborts the fetch prevents race conditions from out-of-order responses.",
                "subtopic": "Async Race Conditions",
            },
            {
                "question_text": "Why does rendering untrusted AI or user strings via `dangerouslySetInnerHTML` risk XSS even if your API uses HTTPS?",
                "options": [
                    "HTTPS only encrypts traffic in transit; malicious `<script>` or event handlers inside the payload still execute in the DOM",
                    "HTTPS disables React Virtual DOM diffing",
                    "Browsers skip CSP headers over HTTPS",
                    "JSON parsers execute embedded JavaScript strings",
                ],
                "correct_index": 0,
                "explanation": "TLS protects transport confidentiality, not DOM injection. Rendering text via JSX nodes escapes HTML automatically.",
                "subtopic": "XSS Prevention",
            },
            {
                "question_text": "In a single-container Cloud Run deployment where FastAPI serves a React SPA, why must `/api/*` routes be registered BEFORE the catch-all SPA fallback route?",
                "options": [
                    "FastAPI matches routes in registration order, so an early `/{full_path:path}` catch-all would intercept `/api/...` calls",
                    "Vite requires `/api` at the bottom of `main.py`",
                    "StaticFiles blocks POST requests globally",
                    "Cloud Run strips `/api` prefixes automatically",
                ],
                "correct_index": 0,
                "explanation": "Registering API routers first ensures `/api/*` requests hit JSON endpoints while unknown frontend routes return `index.html`.",
                "subtopic": "SPA Routing & Deployment",
            },
            {
                "question_text": "What is the main operational risk of relying on `/tmp/learnmate.db` SQLite storage inside Google Cloud Run?",
                "options": [
                    "SQLite cannot store UTF-8 text in containers",
                    "Container filesystems are ephemeral and per-instance, so data resets on cold starts or scales across instances",
                    "Cloud Run blocks write permissions in `/tmp`",
                    "FastAPI deletes `.db` files on shutdown",
                ],
                "correct_index": 1,
                "explanation": "Cloud Run instances are stateless and ephemeral; durable multi-instance persistence requires Cloud SQL or a mounted persistent storage backend.",
                "subtopic": "Cloud Run Persistence",
            },
        ],
    },
}


def _select_bank_key(subject: str, topic: str) -> str:
    combined = f"{subject} {topic}".lower()
    if any(k in combined for k in ("python", "programming", "code", "oop", "function", "dict")):
        return "python"
    if any(k in combined for k in ("algorithm", "data structure", "dsa", "graph", "tree", "sort", "search", "stack", "queue")):
        return "algorithms"
    if any(k in combined for k in ("math", "calculus", "algebra", "probab", "stat", "linear", "matrix", "log")):
        return "mathematics"
    if any(k in combined for k in ("web", "react", "http", "api", "frontend", "javascript", "html", "css", "cors")):
        return "web"
    return "algorithms"


def get_demo_quiz(
    subject: str,
    topic: str,
    difficulty: str,
    recent_questions: list[str] | None = None,
) -> GeneratedQuiz:
    """Return a validated 5-question demo quiz from the matching difficulty bank.

    Easy, Medium, and Hard use separate curated question pools, and recently asked
    questions are deprioritized to avoid repetition across consecutive quizzes.
    """
    bank_key = _select_bank_key(subject, topic)
    difficulty_key = difficulty if difficulty in ("Easy", "Medium", "Hard") else "Medium"
    pool = list(DEMO_QUIZ_BANK[bank_key][difficulty_key])

    recent_norm = {q.strip().lower() for q in (recent_questions or [])}
    fresh = [q for q in pool if q["question_text"].strip().lower() not in recent_norm]
    already_seen = [q for q in pool if q["question_text"].strip().lower() in recent_norm]

    random.shuffle(fresh)
    random.shuffle(already_seen)
    chosen = (fresh + already_seen)[:5]

    questions = [
        GeneratedQuestion(
            question_text=q["question_text"],
            options=list(q["options"]),
            correct_index=q["correct_index"],
            explanation=q["explanation"],
            subtopic=q["subtopic"],
        )
        for q in chosen
    ]
    return GeneratedQuiz(questions=questions)
