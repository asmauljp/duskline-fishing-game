// The lake's inhabitants and the tackle shop's shelves.
// Each species knows where it lives, when it feeds, how hard it fights and
// what the day's log will pay for it; fishart.js turns the id into a fish.

export const SPECIES = {
  perch:  { id: 'perch',  name: 'Sun Perch',   spots: ['shallows'],          hours: [6, 15],    kg: [0.2, 0.8],  coinsPerKg: 14, fight: 0.45, weight: 30 },
  trout:  { id: 'trout',  name: 'River Trout', spots: ['deep', 'shallows'],  hours: [6, 18],    kg: [0.5, 2.0],  coinsPerKg: 16, fight: 0.8,  weight: 24 },
  catfish:{ id: 'catfish',name: 'Mud Catfish', spots: ['deep'],              hours: [15, 20],   kg: [1.0, 4.0],  coinsPerKg: 11, fight: 1.05, weight: 18 },
  pike:   { id: 'pike',   name: 'Glass Pike',  spots: ['rocky'],             hours: [10, 18.5], kg: [0.8, 3.0],  coinsPerKg: 22, fight: 1.2,  weight: 16 },
  bass:   { id: 'bass',   name: 'Ember Bass',  spots: ['rocky', 'deep'],     hours: [14, 19.5], kg: [0.6, 2.5],  coinsPerKg: 24, fight: 1.1,  weight: 15 },
  koi:    { id: 'koi',    name: 'Moon Koi',    spots: ['deep'],              hours: [17.5, 20], kg: [1.5, 3.5],  coinsPerKg: 34, fight: 0.95, weight: 7 },
  carp:   { id: 'carp',   name: 'Golden Carp', spots: ['shallows', 'deep', 'rocky'], hours: [16.5, 19.75], kg: [2.0, 5.0], coinsPerKg: 40, fight: 1.0, weight: 2.5 },
  boot:   { id: 'boot',   name: 'Old Boot',    spots: ['shallows', 'deep', 'rocky'], hours: [6, 20], kg: [0.9, 0.9], coinsPerKg: 0, fight: 0.1, weight: 4 },
  can:    { id: 'can',    name: 'Tin Can',     spots: ['shallows', 'deep', 'rocky'], hours: [6, 20], kg: [0.2, 0.2], coinsPerKg: 0, fight: 0.08, weight: 4 },
};

export const RARE_IDS = ['koi', 'carp', 'pike', 'bass'];

// Which species can bite at this spot and hour. Bait multiplies the weight
// of the rare table, which is the whole point of saving up for a Royal Lure.
export function catchTable(spotId, hour, baitTier) {
  const rareBoost = [1, 1.9, 3.4][baitTier] || 1;
  const out = [];
  for (const sp of Object.values(SPECIES)) {
    if (!sp.spots.includes(spotId)) continue;
    if (hour < sp.hours[0] || hour > sp.hours[1]) continue;
    const w = sp.weight * (RARE_IDS.includes(sp.id) ? rareBoost : 1);
    out.push({ species: sp, weight: w });
  }
  if (out.length === 0) out.push({ species: SPECIES.perch, weight: 1 });
  return out;
}

export function valueOf(species, kg) {
  if (species.coinsPerKg === 0) return 0;
  return Math.max(2, Math.round(species.coinsPerKg * kg));
}

// Tackle: three shelves, three tiers each. Rod lengthens the cast and
// quickens the reel, line raises the tension ceiling, bait draws rarities.
export const GEAR = {
  rod: [
    { name: 'Bamboo Rod', price: 0, cast: 560, reel: 150, color: '#b08954', length: 210 },
    { name: 'Fiberglass Rod', price: 120, cast: 680, reel: 195, color: '#4a7fa5', length: 240 },
    { name: 'Carbon Rod', price: 300, cast: 800, reel: 250, color: '#2e3440', length: 272 },
  ],
  line: [
    { name: 'Cotton Line', price: 0, tensionCap: 0.82 },
    { name: 'Braided Line', price: 90, tensionCap: 1.0 },
  ],
  bait: [
    { name: 'Garden Worm', price: 0, color: '#c96a7a' },
    { name: 'Glow Grub', price: 40, color: '#a8e063' },
    { name: 'Royal Lure', price: 150, color: '#f2c14e' },
  ],
};

export const GEAR_LABELS = { rod: 'Rod', line: 'Line', bait: 'Bait' };
