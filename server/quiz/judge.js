const normalize = (text) => text.trim().replace(/\s+/g, ' ');

const TEXT = new Set(['output', 'fixcode', 'fillblank']);
export const kindOf = (type) => (TEXT.has(type) ? 'text' : type === 'order' ? 'order' : 'choice');

const isIndex = (value, size) => Number.isInteger(value) && value >= 0 && value < size;

// returns true / false, or null when the answer has the wrong shape
export function check(question, answer) {
  const kind = kindOf(question.type);

  if (kind === 'choice') {
    if (!isIndex(answer, question.options.length)) return null;
    return answer === question.answerIndex;
  }

  if (kind === 'text') {
    if (typeof answer !== 'string') return null;
    return question.answers.some((accepted) => normalize(accepted) === normalize(answer));
  }

  const size = question.items.length;
  if (!Array.isArray(answer) || answer.length !== size) return null;
  if (!answer.every((id) => isIndex(id, size)) || new Set(answer).size !== size) return null;
  return answer.every((id, position) => id === position);
}

export function publicQuestion(question, index, shuffle) {
  const kind = kindOf(question.type);
  return {
    index,
    type: question.type,
    kind,
    prompt: question.prompt,
    code: question.code || '',
    options: kind === 'choice' ? question.options : [],
    items: kind === 'order' ? shuffle.map((id) => ({ id, text: question.items[id] })) : []
  };
}

export function revealAnswer(question) {
  const kind = kindOf(question.type);
  if (kind === 'choice') return { index: question.answerIndex };
  if (kind === 'text') return { text: question.answers[0] };
  return { order: question.items };
}

export function answerText(question) {
  const kind = kindOf(question.type);
  if (kind === 'choice') return question.options[question.answerIndex];
  if (kind === 'text') return question.answers[0];
  return question.items.join(' → ');
}

export function givenText(question, answer) {
  const kind = kindOf(question.type);
  if (kind === 'choice') return question.options[answer] ?? '';
  if (kind === 'text') return String(answer);
  return Array.isArray(answer) ? answer.map((id) => question.items[id]).join(' → ') : '';
}