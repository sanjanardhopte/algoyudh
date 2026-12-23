const COMMON_SHORT = new Set(['i', 'j', 'k']);

function strip(line, python) {
  const noStrings = line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  return python
    ? noStrings.replace(/#.*$/, '')
    : noStrings.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '');
}

function pyNesting(lines) {
  const stack = [];
  let max = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const indent = line.match(/^\s*/)[0].replace(/\t/g, '    ').length;
    while (stack.length && stack[stack.length - 1] >= indent) stack.pop();
    max = Math.max(max, stack.length);
    if (/:\s*$/.test(line.trim())) stack.push(indent);
  }
  return max;
}

function braceNesting(lines, base) {
  let depth = 0;
  let max = 0;
  for (const line of lines) {
    for (const ch of line) {
      if (ch === '{') {
        depth += 1;
        max = Math.max(max, depth);
      } else if (ch === '}') depth -= 1;
    }
  }
  return Math.max(0, max - base);
}

function pyLoopDepth(lines) {
  const stack = [];
  let max = 0;
  for (const line of lines) {
    if (!line.trim()) continue;
    const indent = line.match(/^\s*/)[0].replace(/\t/g, '    ').length;
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const text = line.trim();
    const isLoop = /^(for|while)\b/.test(text);
    const fors = (text.match(/\bfor\b/g) || []).length;
    const comprehensions = isLoop ? fors - 1 : fors;
    const open = stack.filter((s) => s.loop).length;
    max = Math.max(max, open + (isLoop ? 1 : 0) + Math.max(0, comprehensions));
    if (/:\s*$/.test(text)) stack.push({ indent, loop: isLoop });
  }
  return max;
}

function braceLoopDepth(lines) {
  const stack = [];
  let mark = false;
  let max = 0;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (mark && !line.startsWith('{')) mark = false;
    const loopHere =
      (/^(?:\}\s*)?(?:for|while)\s*\(/.test(line) && !/^\}\s*while/.test(line)) || /^do\b/.test(line);
    const open = stack.filter(Boolean).length;
    max = Math.max(max, open + (loopHere ? 1 : 0));
    if (loopHere) mark = true;
    for (const ch of line) {
      if (ch === '{') {
        stack.push(mark);
        mark = false;
        max = Math.max(max, stack.filter(Boolean).length);
      } else if (ch === '}') stack.pop();
    }
  }
  return max;
}

function declaredNames(text, python) {
  const names = new Set();
  const add = (name) => {
    const clean = name?.trim();
    if (clean && !['main', 'self', 'args'].includes(clean)) names.add(clean);
  };

  if (python) {
    for (const m of text.matchAll(/^\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*=(?!=)/gm)) {
      m[1].split(',').forEach(add);
    }
    for (const m of text.matchAll(/\bfor\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+in\b/g)) {
      m[1].split(',').forEach(add);
    }
    for (const m of text.matchAll(/\bdef\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g)) {
      add(m[1]);
      m[2].split(',').forEach((p) => add(p.split('=')[0]));
    }
  } else {
    const declaration =
      /\b(?:int|long|short|double|float|char|bool|boolean|string|String|auto|var|size_t|Scanner|BufferedReader|(?:vector|ArrayList|List|Map|HashMap|Set|HashSet|map|set|unordered_map)\s*<[^;()=]*?>)\s*(?:\[\]\s*)*[&*]?\s*([A-Za-z_]\w*)\s*(?=[=;,)(\[])/g;
    for (const m of text.matchAll(declaration)) add(m[1]);
  }
  return [...names];
}

function hasRecursion(text, python) {
  const functions = python
    ? [...text.matchAll(/\bdef\s+(\w+)\s*\(/g)]
    : [
        ...text.matchAll(
          /\b(?:int|long|double|void|bool|boolean|string|String|auto|vector<[^>]*>)\s+(\w+)\s*\([^;{]*\)\s*(?:const\s*)?\{/g
        )
      ];
  return functions
    .map((m) => m[1])
    .filter((name) => name !== 'main')
    .some((name) => (text.match(new RegExp(`\\b${name}\\s*\\(`, 'g')) || []).length > 1);
}

function estimate(language, text, loopDepth, recursion) {
  const python = language === 'python';
  const body = text
    .replace(/\bmap\s*\(\s*\w+\s*,\s*input\(\)\s*\.split\(\)\s*\)/g, '')
    .replace(/input\(\)\s*\.split\(\)/g, '')
    .replace(/\binput\(\)/g, '');

  const sorts = /\bsorted\s*\(|\.sort\s*\(|\bsort\s*\(|Arrays\.sort|Collections\.sort/.test(body);
  const linear = python
    ? /\b(?:max|min|sum)\s*\((?![^()]*,)|\b(?:list|set|dict)\s*\(\s*[^)\s]|\b(?:reversed|sorted|any|all)\s*\(|\.(?:split|join|count|index|reverse)\s*\(|\[[^\]\n]*:[^\]\n]*\]/.test(body)
    : /\b(?:max_element|min_element|accumulate|reverse|count|find)\s*\(|\.(?:toCharArray|split|substring|contains|indexOf|stream)\s*\(|\bStringBuilder\b/.test(body);

  let rank = 0;
  if (linear) rank = 1;
  if (sorts) rank = 1.5;
  if (loopDepth >= 1) rank = Math.max(rank, loopDepth);

  const time = recursion
    ? 'recursive (not estimated)'
    : rank === 0
      ? 'O(1)'
      : rank === 1
        ? 'O(n)'
        : rank === 1.5
          ? 'O(n log n)'
          : `O(n^${rank})`;

  const alloc = python
    ? /=\s*\[|=\s*\{|\b(?:list|set|dict)\s*\(\s*[^)\s]|\.split\s*\(|\bsorted\s*\(|\[[^\]\n]*\bfor\b|\]\s*\*\s*\w/.test(body)
    : language === 'cpp'
      ? /\b(?:vector|map|set|unordered_map|unordered_set|deque|queue|stack|priority_queue)\s*</.test(body) ||
        /\bstring\s+\w/.test(body) ||
        /\bnew\s+\w/.test(body)
      : /\bnew\s+(?:ArrayList|LinkedList|HashMap|HashSet|TreeMap|TreeSet|ArrayDeque|PriorityQueue|StringBuilder|(?:int|long|char|double|String)\s*\[)|\.toCharArray\s*\(|\.split\s*\(/.test(body);
  const grid = /\[\s*\[|vector\s*<\s*vector|new\s+\w+\s*\[[^\]]*\]\s*\[/.test(body);

  let space = grid ? 'O(n²)' : alloc ? 'O(n)' : 'O(1)';
  if (recursion) space += ' + recursion stack';

  return {
    time,
    space,
    notes: [
      'n is the input size.',
      'Estimated from loop nesting, common library calls and allocations. It is not a proof.'
    ]
  };
}

export function analyzeCode(language, code) {
  const python = language === 'python';
  const lines = code.replace(/\r\n/g, '\n').split('\n');
  const stripped = lines.map((l) => strip(l, python));
  const text = stripped.join('\n');

  const commentPattern = python ? /^\s*#/ : /^\s*(\/\/|\/\*|\*)/;
  const blank = lines.filter((l) => !l.trim()).length;
  const commentLines = lines.filter((l) => commentPattern.test(l)).length;
  const codeLines = lines.length - blank - commentLines;
  const lengths = lines.filter((l) => l.trim()).map((l) => l.length);
  const avgLineLength = lengths.length
    ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
    : 0;
  const longLines = lengths.filter((n) => n > 100).length;

  const maxNesting = python ? pyNesting(stripped) : braceNesting(stripped, language === 'java' ? 2 : 1);
  const loopDepth = python ? pyLoopDepth(stripped) : braceLoopDepth(stripped);
  const recursion = hasRecursion(text, python);

  const names = declaredNames(text, python);
  const singles = names.filter((n) => n.length === 1 && !COMMON_SHORT.has(n));
  const snake = names.filter((n) => /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(n)).length;
  const camel = names.filter((n) => /^[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*$/.test(n)).length;

  const findings = [];
  const add = (level, message) => findings.push({ level, text: message });

  if (loopDepth >= 2) {
    add('warn', `Loops are nested ${loopDepth} levels deep (about O(n^${loopDepth}) time). Check whether a hash map, set or sorting can remove a level.`);
  }
  if (recursion) {
    add('tip', 'Recursion detected. For large inputs consider an iterative version or memoization to avoid stack overflow and repeated work.');
  }
  if (maxNesting >= 4) {
    add('warn', `Blocks are nested ${maxNesting} levels deep. Early returns or helper functions would flatten this.`);
  }
  if (singles.length >= 3) {
    add('tip', `Several single-letter names (${singles.slice(0, 5).join(', ')}). Descriptive names make the intent clear.`);
  }
  if (snake && camel) add('warn', 'Naming mixes snake_case and camelCase. Pick one style.');
  else if (python && camel && !snake) add('tip', 'Python convention is snake_case for variables and functions.');
  else if (language === 'java' && snake && !camel) add('tip', 'Java convention is camelCase for variables and methods.');
  if (codeLines > 15 && commentLines === 0) {
    add('tip', 'No comments. One or two lines about the idea behind the solution help reviewers.');
  }
  if (longLines > 0) add('tip', `${longLines} line(s) are over 100 characters. Splitting them improves readability.`);

  const repeats = new Map();
  for (const line of stripped.map((l) => l.trim()).filter((l) => l.length > 12)) {
    repeats.set(line, (repeats.get(line) ?? 0) + 1);
  }
  if ([...repeats.values()].some((n) => n >= 3)) {
    add('tip', 'The same line appears three or more times. A loop or helper function would remove the repetition.');
  }
  if (python && /range\s*\(\s*len\s*\(/.test(text)) {
    add('tip', 'Instead of range(len(x)), iterate directly (for item in x) or use enumerate.');
  }
  if (language === 'java' && loopDepth >= 1 && /\bScanner\b/.test(text)) {
    add('tip', 'Scanner is slow for large inputs. BufferedReader with StringTokenizer is much faster.');
  }
  if (language === 'cpp' && loopDepth >= 1 && /\bcin\b/.test(text) && !/sync_with_stdio/.test(text)) {
    add('tip', 'For large inputs add ios::sync_with_stdio(false); cin.tie(nullptr); to speed up cin.');
  }

  if (loopDepth <= 1 && maxNesting <= 2) add('good', 'Flat structure that reads top to bottom.');
  if (names.length > 0 && singles.length === 0) add('good', 'Variable names are descriptive.');
  if (commentLines > 0) add('good', 'Includes explanatory comments.');

  const warnings = findings.filter((f) => f.level === 'warn').length;
  const tips = findings.filter((f) => f.level === 'tip').length;
  const readability = warnings > 0 ? 'Needs work' : tips >= 3 ? 'Fair' : 'Good';

  return {
    metrics: {
      lines: lines.length,
      codeLines,
      commentLines,
      avgLineLength,
      maxNesting,
      loopDepth
    },
    complexity: estimate(language, text, loopDepth, recursion),
    findings,
    readability
  };
}