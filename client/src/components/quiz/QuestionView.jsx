import { useState } from 'react';
import CodeBlock from './CodeBlock.jsx';

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function Choice({ question, locked, reveal, onAnswer }) {
  const [picked, setPicked] = useState(null);
  const [order] = useState(() => shuffle(question.options.map((_, i) => i)));
  const correctIndex = reveal?.answer.index;

  return (
    <div className="qz-options">
      {order.map((i, position) => {
        let state = '';
        if (reveal) state = i === correctIndex ? ' correct' : i === picked ? ' wrong' : ' dim';
        else if (picked !== null && picked !== i) state = ' dim';
        return (
          <button
            key={i}
            data-i={position % 4}
            className={`qz-opt${state}`}
            disabled={locked || picked !== null}
            onClick={() => {
              setPicked(i);
              onAnswer(i);
            }}
          >
            {question.options[i]}
          </button>
        );
      })}
    </div>
  );
}

function TextAnswer({ locked, reveal, onAnswer }) {
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  const disabled = locked || sent;

  function send() {
    if (!text.trim() || disabled) return;
    setSent(true);
    onAnswer(text);
  }

  return (
    <div className="qz-text">
      <input
        value={text}
        maxLength={200}
        disabled={disabled}
        placeholder="Type your answer"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && send()}
      />
      <button disabled={disabled || !text.trim()} onClick={send}>
        Lock in
      </button>
      {reveal && <p className="muted">Correct answer: <strong>{reveal.answer.text}</strong></p>}
    </div>
  );
}

function OrderAnswer({ question, locked, reveal, onAnswer }) {
  const [picked, setPicked] = useState([]);
  const [sent, setSent] = useState(false);
  const disabled = locked || sent;
  const byId = Object.fromEntries(question.items.map((item) => [item.id, item.text]));

  return (
    <div className="qz-order">
      <div className="qz-slots">
        {picked.length === 0 && <span className="muted">Tap the statements in the correct order</span>}
        {picked.map((id, position) => (
          <button
            key={id}
            className="slot"
            disabled={disabled}
            onClick={() => setPicked((p) => p.filter((x) => x !== id))}
          >
            {position + 1}. {byId[id]}
          </button>
        ))}
      </div>
      <div className="qz-bank">
        {question.items
          .filter((item) => !picked.includes(item.id))
          .map((item) => (
            <button key={item.id} className="ghost" disabled={disabled} onClick={() => setPicked((p) => [...p, item.id])}>
              {item.text}
            </button>
          ))}
      </div>
      <button
        disabled={disabled || picked.length !== question.items.length}
        onClick={() => {
          setSent(true);
          onAnswer(picked);
        }}
      >
        Lock in answer
      </button>
      {reveal && (
        <p className="muted">
          Correct order: <strong>{reveal.answer.order.join(' → ')}</strong>
        </p>
      )}
    </div>
  );
}

export default function QuestionView({ question, locked, reveal, onAnswer }) {
  const props = { question, locked, reveal, onAnswer };
  return (
    <div className="qz-question">
      <h2 className="qz-prompt">{question.prompt}</h2>
      {question.code && <CodeBlock code={question.code} />}
      {question.kind === 'choice' && <Choice {...props} />}
      {question.kind === 'text' && <TextAnswer {...props} />}
      {question.kind === 'order' && <OrderAnswer {...props} />}
    </div>
  );
}