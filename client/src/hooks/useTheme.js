import { useEffect, useState } from 'react';

export const THEMES = [
  ['neon', 'Neon'],
  ['dark', 'Dark'],
  ['midnight', 'Midnight'],
  ['dusk', 'Dusk'],
  ['light', 'Light']
];

function savedTheme() {
  try {
    const value = localStorage.getItem('theme');
    return THEMES.some(([key]) => key === value) ? value : 'neon';
  } catch {
    return 'neon';
  }
}

document.documentElement.dataset.theme = savedTheme();

export function useTheme() {
  const [theme, setTheme] = useState(savedTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {}
  }, [theme]);

  return [theme, setTheme];
}