import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL, forgetRoom, getPlayerKey, socketAuth } from '../lib/api.js';
import { sounds } from '../lib/sound.js';

export function useArenaSocket({ roomId, playerName, showToast }) {
  const [state, setState] = useState(null);
  const [gone, setGone] = useState(null);
  const [messages, setMessages] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [startAt, setStartAt] = useState(null);
  const [feedback, setFeedback] = useState(0);
  const socketRef = useRef(null);
  const selfRef = useRef(null);
  const toastRef = useRef(showToast);
  toastRef.current = showToast;

  useEffect(() => {
    const socket = io(SOCKET_URL, { auth: socketAuth });
    socketRef.current = socket;
    const bump = () => setFeedback((n) => n + 1);

    socket.on('connect', () => {
      setError('');
      socket.emit('join-room', { roomId, playerKey: getPlayerKey(), playerName });
    });
    socket.on('disconnect', () => {
      setBusy(false);
      setError('connection lost, reconnecting...');
    });
    socket.on('state', (next) => {
      selfRef.current = next.you;
      setState(next);
      const clock = next.clock;
      setStartAt(
        clock && clock.startsInMs !== undefined
          ? Date.now() + clock.startsInMs - clock.elapsedMs
          : null
      );
    });
    socket.on('chat-history', setMessages);
    socket.on('chat', (message) => {
      setMessages((prev) => [...prev.slice(-99), message]);
      if (!message.system && message.fromId !== selfRef.current) sounds.chat();
    });
    socket.on('reaction', ({ messageId, reactions }) =>
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)))
    );
    socket.on('notice', ({ kind, text }) => {
      toastRef.current(text);
      if (kind === 'leave') sounds.leave();
      if (kind === 'join') sounds.join();
    });
    socket.on('submission-result', (data) => {
      setResult(data);
      setBusy(false);
      bump();
      if (data.practice) sounds.submit();
      else if (data.passedAll) sounds.pass();
      else sounds.fail();
    });
    socket.on('room-error', ({ message, fatal }) => {
      if (fatal) return setGone({ title: 'Cannot join this room', text: message });
      setError(message);
      setBusy(false);
      toastRef.current(message);
      bump();
    });
    socket.on('declined', () =>
      setGone({ title: 'Request declined', text: 'The host did not accept your request.' })
    );
    socket.on('closed', ({ title, text }) => setGone({ title, text }));

    return () => socket.disconnect();
  }, [roomId, playerName]);

  useEffect(() => {
    if (gone) socketRef.current?.disconnect();
  }, [gone]);

  const emit = (event, data = {}) => socketRef.current?.emit(event, { roomId, ...data });

  function begin() {
    setBusy(true);
    setError('');
  }

  function resetRound() {
    setResult(null);
    setError('');
    setBusy(false);
  }

  function fetchAnalysis(kind) {
    return new Promise((resolve, reject) => {
      socketRef.current.timeout(8000).emit('analysis', { roomId, kind }, (err, res) => {
        if (err) reject(new Error('the server did not respond'));
        else if (res?.error) reject(new Error(res.error));
        else resolve(res);
      });
    });
  }

  function leave() {
    forgetRoom(roomId);
    const goHome = () => window.location.assign('/');
    const socket = socketRef.current;
    if (!socket?.connected) return goHome();
    socket.timeout(3000).emit('leave-room', {}, goHome);
  }

  return {
    state, gone, messages, result, error, busy, startAt, feedback,
    emit, begin, resetRound, fetchAnalysis, leave
  };
}