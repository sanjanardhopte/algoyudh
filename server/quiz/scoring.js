export const MAX_POINTS = 1000;
export const POINTS_PER_SECOND = 10;

export const secondsTaken = (elapsedMs) => Math.max(0, Math.floor(elapsedMs / 1000));

export const scoreFor = (elapsedMs) =>
  Math.max(0, MAX_POINTS - POINTS_PER_SECOND * secondsTaken(elapsedMs));