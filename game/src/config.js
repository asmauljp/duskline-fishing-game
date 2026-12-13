// DUSKLINE tuning constants and the day palette.
// One place for every number the rest of the game reads, so the feel of a
// cast, a bite and a fight can be adjusted without hunting through logic.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SCENE_W = 980; // the lake; the log board owns the right 300px
export const PANEL_X = 980;
export const PANEL_W = 300;
export const WATER_Y = 398; // surface line of the lake
export const DOCK_Y = 452; // top of the dock planks the angler stands on
export const ANGLER_X = 196;

export const DAY_START_MIN = 6 * 60; // 06:00
export const DAY_END_MIN = 20 * 60; // 20:00, then the day is tallied
export const MIN_PER_SECOND = 60 / 45; // one game hour in 45 real seconds

export const CHARGE_SECONDS = 1.15; // hold this long for a full-power cast
export const BITE_WINDOW = 0.85; // seconds to strike once the bobber dives
export const NIBBLE_SECONDS = 1.05; // false nibbles before the real bite
export const SNAP_GRACE = 0.7; // seconds at full tension before the line parts
export const GREEN_LOW = 0.35; // tension gauge sweet spot
export const GREEN_HIGH = 0.78;

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', depth: 0.45, wait: [2.2, 4.6], note: 'small, quick fish' },
  { id: 'deep', name: 'Deep Pool', depth: 1.0, wait: [3.4, 6.8], note: 'big, slow fish' },
  { id: 'rocky', name: 'Rocky Point', depth: 0.7, wait: [2.8, 5.6], note: 'fish that fight' },
];

// Sky, water and hill colours keyed by hour; render lerps between neighbours
// so dawn melts into noon and noon into the golden dusk the game is named for.
export const PALETTE_KEYS = [
  { h: 6.0, skyTop: '#4a4a86', skyMid: '#c96f8e', skyBot: '#ffb37a', sun: '#ffd9a0', sunY: 330, waterTop: '#7a6a9e', waterDeep: '#2c2a55', hillFar: '#5d5583', hillNear: '#3d3a63', shore: '#2e2c4e', glow: 0.55, stars: 0.35 },
  { h: 8.0, skyTop: '#5f9fd8', skyMid: '#9fd0ee', skyBot: '#e8f3e2', sun: '#fff3c4', sunY: 190, waterTop: '#5fa8c8', waterDeep: '#1f5a7a', hillFar: '#7aa88e', hillNear: '#4d7d63', shore: '#37593f', glow: 0.35, stars: 0 },
  { h: 12.0, skyTop: '#3f8fd2', skyMid: '#7ec3ea', skyBot: '#dff2f7', sun: '#fff8d8', sunY: 92, waterTop: '#4da3c9', waterDeep: '#175b82', hillFar: '#86b394', hillNear: '#527f5e', shore: '#3a5f42', glow: 0.3, stars: 0 },
  { h: 16.0, skyTop: '#4a90c4', skyMid: '#93c6e2', skyBot: '#f7e3b0', sun: '#ffedb8', sunY: 180, waterTop: '#4f9dbd', waterDeep: '#1c5a7c', hillFar: '#7fa383', hillNear: '#4f7557', shore: '#38543c', glow: 0.4, stars: 0 },
  { h: 18.0, skyTop: '#5a5a9e', skyMid: '#d97e6a', skyBot: '#ffc46b', sun: '#ffcf7d', sunY: 300, waterTop: '#8a6a8e', waterDeep: '#33305e', hillFar: '#6a5a7d', hillNear: '#463d63', shore: '#322e4e', glow: 0.8, stars: 0.08 },
  { h: 18.75, skyTop: '#3d3d78', skyMid: '#b45a72', skyBot: '#ff9e57', sun: '#ffb35c', sunY: 356, waterTop: '#6e5583', waterDeep: '#272450', hillFar: '#554a72', hillNear: '#3a3358', shore: '#2a2747', glow: 0.95, stars: 0.25 },
  { h: 19.6, skyTop: '#232452', skyMid: '#4a4478', skyBot: '#8a5a72', sun: '#e8e4f2', sunY: 150, waterTop: '#3d3d6e', waterDeep: '#181838', hillFar: '#38355e', hillNear: '#28264a', shore: '#1d1c38', glow: 0.5, stars: 0.8 },
  { h: 20.0, skyTop: '#1b1b42', skyMid: '#35356a', skyBot: '#5f4a68', sun: '#e8e4f2', sunY: 120, waterTop: '#33335e', waterDeep: '#12122e', hillFar: '#2e2c52', hillNear: '#211f42', shore: '#181730', glow: 0.45, stars: 1 },
];

export function phaseName(hour) {
  if (hour < 7.5) return 'Dawn';
  if (hour < 11) return 'Morning';
  if (hour < 15) return 'Midday';
  if (hour < 17.5) return 'Afternoon';
  if (hour < 19.25) return 'Golden hour';
  return 'Nightfall';
}

export function clockText(minutes) {
  const m = Math.max(0, Math.min(24 * 60 - 1, Math.floor(minutes)));
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return hh + ':' + mm;
}
