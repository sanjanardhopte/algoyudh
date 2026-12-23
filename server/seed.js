import 'dotenv/config';
import mongoose from 'mongoose';
import Problem from './models/Problem.js';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

const problems = [
  {
    slug: 'sum-of-two',
    title: 'Sum of Two Numbers',
    difficulty: 'Easy',
    description: 'Read two space-separated integers a and b from stdin and print their sum.',
    sampleInput: '3 5',
    sampleOutput: '8',
    starterCode: {
      python: 'a, b = map(int, input().split())\nprint(a + b)\n',
      cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    cout << a + b;\n    return 0;\n}\n'
    },
    testCases: [
      { input: '3 5\n', expectedOutput: '8', isHidden: false },
      { input: '-4 10\n', expectedOutput: '6', isHidden: false },
      { input: '100000 234567\n', expectedOutput: '334567', isHidden: true }
    ]
  },
  {
    slug: 'reverse-string',
    title: 'Reverse a String',
    difficulty: 'Easy',
    description: 'Read a single line string from stdin and print it reversed.',
    sampleInput: 'hello',
    sampleOutput: 'olleh',
    starterCode: {
      python: 's = input().strip()\nprint(s[::-1])\n',
      cpp: '#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s;\n    getline(cin, s);\n    reverse(s.begin(), s.end());\n    cout << s;\n    return 0;\n}\n'
    },
    testCases: [
      { input: 'hello\n', expectedOutput: 'olleh', isHidden: false },
      { input: 'algoyudh\n', expectedOutput: 'hduyogla', isHidden: false },
      { input: 'racecar\n', expectedOutput: 'racecar', isHidden: true }
    ]
  },
  {
    slug: 'max-in-array',
    title: 'Maximum Element',
    difficulty: 'Easy',
    description: 'First line has integer N. Second line has N space-separated integers. Print the maximum value.',
    sampleInput: '5\n1 9 3 7 2',
    sampleOutput: '9',
    starterCode: {
      python: 'n = int(input())\narr = list(map(int, input().split()))\nprint(max(arr))\n',
      cpp: '#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n, x, mx;\n    cin >> n >> mx;\n    for (int i = 1; i < n; i++) {\n        cin >> x;\n        mx = max(mx, x);\n    }\n    cout << mx;\n    return 0;\n}\n'
    },
    testCases: [
      { input: '5\n1 9 3 7 2\n', expectedOutput: '9', isHidden: false },
      { input: '3\n-10 -2 -5\n', expectedOutput: '-2', isHidden: false },
      { input: '4\n42 42 42 42\n', expectedOutput: '42', isHidden: true }
    ]
  }
];

const STUBS = {
  python: '# read from input(), then print your answer\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    // read from cin, then print your answer\n    return 0;\n}\n'
};
for (const problem of problems) problem.starterCode = STUBS;

async function runSeed() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing in server/.env');
  await mongoose.connect(process.env.MONGODB_URI);
  for (const p of problems) {
    await Problem.updateOne({ slug: p.slug }, { $set: p }, { upsert: true });
  }
  console.log(`Seeded ${problems.length} problems.`);
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});