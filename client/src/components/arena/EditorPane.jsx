import { useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import { LANGUAGES } from '../../lib/constants.js';
import { drag } from '../../lib/drag.js';
import Gate from './Gate.jsx';
import TestConsole from './TestConsole.jsx';

export default function EditorPane({
  phase, live, flash, secs, problem, theme, language, setLanguage, drafts, setDrafts,
  canAct, me, onRun, onGiveUp, result, error, feedback, children
}) {
  const paneRef = useRef(null);
  const [consoleHeight, setConsoleHeight] = useState(240);

  const dragConsole = drag((e) => {
    const bottom = paneRef.current.getBoundingClientRect().bottom;
    setConsoleHeight(Math.min(560, Math.max(90, bottom - e.clientY)));
  });

  return (
    <section className="editor-pane" ref={paneRef}>
      <Gate phase={phase} flash={flash} secs={secs} />

      <div className="toolbar">
        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          {LANGUAGES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <div className="row">
          <button className="ghost danger" disabled={!canAct} onClick={onGiveUp}>
            Give up
          </button>
          <button className="ghost" disabled={!canAct} onClick={() => onRun('run-code')}>
            Run samples
          </button>
          <button disabled={!canAct} onClick={() => onRun('submit-code')}>
            {me?.status === 'running' ? 'Running...' : 'Submit & Race'}
          </button>
        </div>
      </div>

      <div className="editor">
        <Editor
          height="100%"
          theme={theme === 'light' ? 'light' : 'vs-dark'}
          language={language}
          value={drafts[language]}
          onChange={(value) => setDrafts((d) => ({ ...d, [language]: value ?? '' }))}
          options={{
            fontSize: 14,
            minimap: { enabled: false },
            automaticLayout: true,
            readOnly: !live || me?.status !== 'coding'
          }}
        />
      </div>

      <div className="divider-h" onPointerDown={dragConsole} />

      <TestConsole problem={problem} result={result} error={error} focusKey={feedback} height={consoleHeight} />

      {children}
    </section>
  );
}