// Stairs: walking into a stair zone (or clicking the stairs) moves the player to the
// linked floor. Each map lists its stairs; see `stairs` in src/data/maps/.

const inRect = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;

// The stairs whose footprint contains the world point (x, y), if any.
export function stairsAt(world, x, y) {
  return world.stairs.find((s) => x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1) || null;
}

// The point where the player stands to use the stairs.
export function stairsEntry(link) {
  return { x: (link.zone.x0 + link.zone.x1) / 2, y: (link.zone.y0 + link.zone.y1) / 2 };
}

// Returns the stairs the player is using right now, or null.
export function checkStairs(world, player) {
  let inside = null;
  for (const link of world.stairs) {
    if (inRect(link.zone, player.x, player.y)) inside = link;
  }
  if (!inside) {
    // The player has to step out of the zone they arrived in before stairs work again.
    player.stairsArmed = true;
    return null;
  }
  if (!player.stairsArmed) return null;
  const dot = player.intent.x * inside.enter[0] + player.intent.y * inside.enter[1];
  const clicked = player.stairsTarget === inside && !player.path.length;
  return dot > 0.3 || clicked ? inside : null;
}
