import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL, getPlayerKey, socketAuth } from '../lib/api.js';
import { sounds } from '../lib/sound.js';

export function useQuizSocket({ roomId, playerName, showToast }) {
  const [state, setState] = useState(null);
  const [clock, setClock] = useState({});
  const [gone, setGone] = useState(null);
  const [popup, setPopup] = useState(null);
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const toastRef = useRef(showToast);
  toastRef.current = showToast;
  const counter = useRef(0);

  useEffect(() => {
    const socket = io(SOCKET_URL, { auth: socketAuth });
    socketRef.current = socket;

    socket.on('connect', () => {
      setError('');
      socket.emit('quiz:join', { roomId, playerKey: getPlayerKey(), playerName });
    });
    socket.on('disconnect', () => setError('connection lost, reconnecting...'));
    socket.on('quiz:state', (next) => {
      const at = Date.now();
      setState(next);
      setClock({
        startsAt: next.clock?.startsInMs != null ? at + next.clock.startsInMs : null,
        questionEndsAt: next.clock?.msLeft != null ? at + next.clock.msLeft : null,
        questionStartedAt: next.clock?.elapsedMs != null ? at - next.clock.elapsedMs : null,
        questionTotalMs: next.clock?.totalMs ?? null,
        overallEndsAt: next.overallLeftMs != null ? at + next.overallLeftMs : null
      });
    });
    socket.on('quiz:answer-result', (result) => {
      counter.current += 1;
      setPopup({ ...result, id: counter.current });
      if (result.correct) sounds.pass();
      else sounds.fail();
    });
    socket.on('quiz:error', ({ message }) => {
      setError(message);
      toastRef.current(message);
    });
    socket.on('quiz:notice', ({ kind, text }) => {
      toastRef.current(text);
      if (kind === 'leave') sounds.leave();
      if (kind === 'join') sounds.join();
    });
    socket.on('quiz:fatal', ({ message }) => setGone({ title: 'Cannot join this quiz', text: message }));
    socket.on('quiz:declined', () =>
      setGone({ title: 'Request declined', text: 'The host did not accept your request.' })
    );
    socket.on('quiz:closed', ({ title, text }) => setGone({ title, text }));

    return () => socket.disconnect();
  }, [roomId, playerName]);

  useEffect(() => {
    if (gone) socketRef.current?.disconnect();
  }, [gone]);

  const emit = (event, data = {}) => socketRef.current?.emit(`quiz:${event}`, { roomId, ...data });
  const answer = (qIndex, value) => emit('answer', { qIndex, answer: value });

  function leave() {
    sessionStorage.removeItem('playerKey');
    sessionStorage.removeItem(`qname:${roomId}`);
    const goHome = () => window.location.assign('/');
    const socket = socketRef.current;
    if (!socket?.connected) return goHome();
    socket.timeout(3000).emit('quiz:leave', { roomId }, goHome);
  }

  return { state, clock, gone, popup, error, emit, answer, leave };
}