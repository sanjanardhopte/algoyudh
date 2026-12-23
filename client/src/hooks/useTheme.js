import { useEffect, useState } from 'react';

export const THEMES = [['dark', 'Dark'], ['light', 'Light']];

function savedTheme() {
  try {
    return localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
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