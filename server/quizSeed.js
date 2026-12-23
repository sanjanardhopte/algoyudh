import './env.js';
import mongoose from 'mongoose';
import Quiz from './models/Quiz.js';

const mcq = (prompt, options, answerIndex, explanation) => ({ type: 'mcq', prompt, options, answerIndex, explanation });
const tf = (prompt, truth, explanation) => ({
  type: 'truefalse', prompt, options: ['True', 'False'], answerIndex: truth ? 0 : 1, explanation
});
const out = (prompt, code, answers, explanation) => ({ type: 'output', prompt, code, answers, explanation });
const fill = (prompt, code, options, answerIndex, explanation) => ({
  type: 'fillline', prompt, code, options, answerIndex, explanation
});
const fix = (prompt, code, options, answerIndex, explanation) => ({
  type: 'fixbug', prompt, code, options, answerIndex, explanation
});
const order = (prompt, items, explanation) => ({ type: 'order', prompt, items, explanation });

const quizzes = [
  {
    slug: 'python-basics', title: 'Python Basics', category: 'Python', difficulty: 'Easy',
    description: 'Functions, lists, loops and common mistakes.',
    questions: [
      mcq('Which keyword defines a function in Python?', ['func', 'function', 'def', 'lambda'], 2, 'Functions start with def.'),
      out('What does this print?', 'nums = [1, 2, 3]\nnums.append(4)\nprint(len(nums))', ['4'], 'append adds one element, so the length is 4.'),
      tf('Python lists are immutable.', false, 'Lists are mutable. Tuples are immutable.'),
      fill('Fill in the missing line so the program prints 15.', 'total = 0\nfor n in [4, 5, 6]:\n    ______\nprint(total)', ['total = n', 'total + n', 'total += n', 'n += total'], 2, 'total += n accumulates the sum.'),
      fix('square(5) should return 25 but returns 7. Which fix works?', 'def square(x):\n    return x ^ 2', ['Add import math', 'Replace ^ with **', 'Replace return with print', 'Replace ^ with *^'], 1, '^ is bitwise XOR in Python. ** is the power operator.'),
      order('Arrange the statements so the program reads a number and prints its double.', ['n = int(input())', 'result = n * 2', 'print(result)'], 'Read, compute, then print.')
    ]
  },
  {
    slug: 'java-essentials', title: 'Java Essentials', category: 'Java', difficulty: 'Easy',
    description: 'Entry point, integer maths, arrays and loops.',
    questions: [
      mcq('Which method is the entry point of a Java program?', ['void main()', 'public void run()', 'static void start()', 'public static void main(String[] args)'], 3, 'The JVM looks for public static void main(String[] args).'),
      out('What does this print?', 'int a = 7;\nint b = 2;\nSystem.out.println(a / b);', ['3'], 'Integer division truncates 3.5 to 3.'),
      tf('In Java, String objects are immutable.', true, 'A String cannot be changed after creation.'),
      fix('This code throws ArrayIndexOutOfBoundsException. Which fix works?', 'int[] arr = new int[3];\nfor (int i = 0; i <= arr.length; i++) {\n    arr[i] = i;\n}', ['Change int[] to Integer[]', 'Change new int[3] to new int[2]', 'Change <= to <', 'Remove the loop variable'], 2, 'Valid indexes are 0 to length - 1.'),
      fill('Fill in the missing line so the program prints 10.', 'int sum = 0;\nfor (int i = 1; i <= 4; i++) {\n    ______\n}\nSystem.out.println(sum);', ['sum += i;', 'sum = i;', 'sum++;', 'i += sum;'], 0, '1 + 2 + 3 + 4 = 10.'),
      order('Arrange the statements so the program prints the square of the number read.', ['Scanner sc = new Scanner(System.in);', 'int n = sc.nextInt();', 'System.out.println(n * n);'], 'Create the scanner, read, then print.')
    ]
  },
  {
    slug: 'cpp-data-structures', title: 'C++ and Data Structures', category: 'DSA', difficulty: 'Medium',
    description: 'Complexity, stacks, pointers, recursion and BFS.',
    questions: [
      mcq('What is the time complexity of binary search on a sorted array?', ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], 1, 'Each step halves the search range.'),
      mcq('Which data structure follows LIFO order?', ['Queue', 'Heap', 'Graph', 'Stack'], 3, 'A stack pops the most recently pushed element.'),
      out('What does this print?', 'int x = 10;\nint* p = &x;\n*p = 25;\ncout << x;', ['25'], 'Writing through the pointer changes x.'),
      tf('Inserting at the head of a singly linked list is O(1).', true, 'Only the head pointer changes.'),
      fix('This function never terminates. Which fix works?', 'int fact(int n) {\n    return n * fact(n - 1);\n}', ['Change int to long', 'Use n + fact(n - 1)', 'Remove the parameter', 'Add a base case: if (n <= 1) return 1;'], 3, 'Recursion needs a base case.'),
      order('Arrange the steps of BFS using a queue.', ['Push the start node and mark it visited', 'Pop the front node from the queue', 'Visit each unvisited neighbour, mark it and push it', 'Repeat until the queue is empty'], 'BFS processes nodes in the order they were discovered.')
    ]
  },
  {
    slug: 'javascript-quirks', title: 'JavaScript Quirks', category: 'JavaScript', difficulty: 'Medium',
    description: 'Famous gotchas and everyday array methods.',
    questions: [
      out('What does this print?', 'console.log(typeof null);', ['object'], 'A historic quirk of the language.'),
      out('What does this print?', 'console.log(0.1 + 0.2 === 0.3);', ['false'], 'Floating point: 0.1 + 0.2 is 0.30000000000000004.'),
      mcq('Which declares a block-scoped variable that can be reassigned?', ['var', 'const', 'let', 'static'], 2, 'let is block scoped and reassignable.'),
      tf('=== performs type coercion before comparing.', false, '=== does not coerce. == does.'),
      fix('This throws "Assignment to constant variable". Which fix works?', 'const items = [1, 2, 3];\nitems = [4, 5, 6];', ['Add a semicolon', 'Declare items with let', 'Rename items', 'Use == instead'], 1, 'const bindings cannot be reassigned.'),
      fill('Fill in the blank so the program prints [2, 4, 6].', 'const doubled = [1, 2, 3].______(n => n * 2);\nconsole.log(doubled);', ['filter', 'reduce', 'forEach', 'map'], 3, 'map returns a new array of transformed values.')
    ]
  },
  {
    slug: 'sql-dbms-concepts', title: 'SQL and DBMS Concepts', category: 'SQL', difficulty: 'Easy',
    description: 'Clauses, keys, joins and aggregates.',
    questions: [
      mcq('Which clause filters rows before grouping?', ['HAVING', 'ORDER BY', 'WHERE', 'LIMIT'], 2, 'WHERE runs before GROUP BY. HAVING filters groups.'),
      tf('A PRIMARY KEY column may contain NULL values.', false, 'Primary keys are unique and not null.'),
      mcq('Which JOIN returns only rows that match in both tables?', ['LEFT JOIN', 'INNER JOIN', 'RIGHT JOIN', 'CROSS JOIN'], 1, 'INNER JOIN keeps matching rows only.'),
      out('The table scores has three rows: 10, 20 and 30. What does this return?', 'SELECT AVG(score) FROM scores;', ['20', '20.0', '20.00'], '(10 + 20 + 30) / 3 = 20.'),
      fix('This query is invalid. Which fix works?', 'SELECT name, COUNT(*)\nFROM students\nWHERE COUNT(*) > 1\nGROUP BY name;', ['Replace COUNT with SUM', 'Remove GROUP BY', 'Move the condition to HAVING', 'Use ORDER BY instead'], 2, 'Aggregates cannot be used in WHERE. Use HAVING.'),
      order('Arrange the clauses in the order SQL requires.', ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY'], 'This is the required clause order.')
    ]
  }
];

async function run() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing in server/.env');
  await mongoose.connect(process.env.MONGODB_URI);

  for (const quiz of quizzes) {
    const { slug, ...fields } = quiz;
    await Quiz.updateOne(
      { slug },
      {
        $set: { ...fields, questionCount: quiz.questions.length, types: [...new Set(quiz.questions.map((q) => q.type))] },
        $setOnInsert: { plays: 0 }
      },
      { upsert: true }
    );
  }
  console.log(`Seeded ${quizzes.length} quizzes.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Quiz seed failed:', err.message);
  process.exit(1);
});