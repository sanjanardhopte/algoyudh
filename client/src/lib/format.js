export function fmt(ms) {
  const seconds = Math.max(0, ms ?? 0) / 1000;
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;
}

export const mem = (kb) => (kb ? `${(kb / 1024).toFixed(1)} MB` : '-');
export const msText = (value) => (value == null ? '-' : `${value} ms`);