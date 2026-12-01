// Small helpers shared by the furniture models.

export const inRange = (v, a, b) => v >= a && v < b;

// Kitchen cabinet doors (front face).
export const cabinetFronts = (f, lx, ly, lz) => {
  if (f !== 'left') return null;
  if (lz < 1.5) return ['woodDark', 0];
  if (inRange(lx, 0.49, 0.51)) return -1;
  if ((Math.abs(lx - 0.42) < 0.03 || Math.abs(lx - 0.58) < 0.03) && inRange(lz, 9, 11)) return 'metal';
  return null;
};
