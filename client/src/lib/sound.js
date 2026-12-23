import { useState } from 'react';

let audio = null;
let lastChat = 0;
let muted = (() => {
  try {
    return localStorage.getItem('muted') === '1';
  } catch {
    return false;
  }
})();

export function useMute() {
  const [value, setValue] = useState(muted);

  function toggle() {
    muted = !muted;
    try {
      localStorage.setItem('muted', muted ? '1' : '0');
    } catch {}
    setValue(muted);
  }

  return [value, toggle];
}

function tone(freq, start, duration, type = 'sine', volume = 0.07) {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + start;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + duration);
  } catch {}
}

export const sounds = {
  tick: () => tone(660, 0, 0.12, 'square', 0.04),
  go: () => {
    tone(880, 0, 0.1, 'square', 0.05);
    tone(1320, 0.1, 0.3, 'square', 0.05);
  },
  submit: () => tone(520, 0, 0.1, 'triangle'),
  pass: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.18, 'triangle')),
  fail: () => {
    tone(220, 0, 0.2, 'sawtooth', 0.04);
    tone(165, 0.15, 0.3, 'sawtooth', 0.04);
  },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.09)),
  leave: () => {
    tone(440, 0, 0.12);
    tone(330, 0.12, 0.2);
  },
  join: () => {
    tone(500, 0, 0.1);
    tone(750, 0.1, 0.15);
  },
  chat: () => {
    const now = Date.now();
    if (now - lastChat < 1200) return;
    lastChat = now;
    tone(880, 0, 0.08, 'sine', 0.04);
    tone(1175, 0.08, 0.12, 'sine', 0.04);
  }
};

function unlock() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  } catch {}
}

for (const event of ['pointerdown', 'keydown']) {
  window.addEventListener(event, unlock, { passive: true });
}