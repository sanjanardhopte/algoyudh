export const drag = (onMove) => (event) => {
  event.preventDefault();
  const el = event.currentTarget;
  el.setPointerCapture(event.pointerId);
  const stop = () => {
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', stop);
    el.removeEventListener('pointercancel', stop);
  };
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);
};