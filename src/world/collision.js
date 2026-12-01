// Moves an entity with an axis-aligned box (half-size r) and slides along obstacles.

function moveAxis(world, p, dx, dy, r) {
  if (!world.collidesAt(p.x + dx, p.y + dy, r)) {
    p.x += dx;
    p.y += dy;
    return;
  }
  // Blocked: find how far we can go along this axis (bisection).
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 8; k++) {
    const m = (lo + hi) / 2;
    if (world.collidesAt(p.x + dx * m, p.y + dy * m, r)) hi = m;
    else lo = m;
  }
  p.x += dx * lo;
  p.y += dy * lo;
}

export function moveWithCollision(world, p, dx, dy, r) {
  if (dx) moveAxis(world, p, dx, 0, r);
  if (dy) moveAxis(world, p, 0, dy, r);
}
