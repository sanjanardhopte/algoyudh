import { useEffect } from 'react';

export default function ScorePop({ popup, onDone }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1800);
    return () => clearTimeout(timer);
  }, [popup.id]);

  return (
    <div className={`score-pop ${popup.correct ? 'good' : 'bad'}`} key={popup.id}>
      {popup.correct ? (
        <>
          <div className="pts">+{popup.points}</div>
          <div className="sub">Correct! {popup.total} points total</div>
        </>
      ) : (
        <>
          <div className="x">✗</div>
          <div className="sub">Not quite. +0</div>
        </>
      )}
    </div>
  );
}