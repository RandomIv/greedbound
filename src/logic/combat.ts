// Damage rules and hit shapes. Pure: no Phaser.

/** Damage the hero takes from a hit after armor; a hit always does at least 1. */
export function damageTaken(amount: number, armor: number): number {
  return Math.max(1, Math.round(amount - armor));
}

/** Is the point inside the ellipse centred at (cx, cy) with radii rx, ry? */
export function insideEllipse(px: number, py: number, cx: number, cy: number, rx: number, ry: number): boolean {
  return ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1;
}

/** Is the point inside a strip that starts at (ox, oy) and runs `length` px along `angle`? */
export function insideLane(px: number, py: number, ox: number, oy: number, angle: number, length: number, halfWidth: number): boolean {
  const dx = px - ox;
  const dy = py - oy;
  const along = dx * Math.cos(angle) + dy * Math.sin(angle);
  const across = -dx * Math.sin(angle) + dy * Math.cos(angle);
  return along > 0 && along < length && Math.abs(across) < halfWidth;
}
