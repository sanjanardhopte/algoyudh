import { THEMES } from '../hooks/useTheme.js';

export default function ThemeSwitch({ theme, setTheme }) {
  return (
    <select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Theme">
      {THEMES.map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  );
}