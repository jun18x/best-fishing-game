// DUSKLINE — static configuration: layout, species, spots and gear.

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 428;      // waterline
export const DOCK_EDGE = 318;      // where the dock ends and open water begins
export const ANGLER_X = 228;
export const CASTS_PER_DAY = 12;

// Depth bands the lure can be fished at (y under the surface).
export const DEPTHS = [
  { name: 'Shallow', y: 478 },
  { name: 'Midwater', y: 548 },
  { name: 'Deep', y: 628 },
];

// Named spots: landing the bobber near one draws better fish, faster.
export const SPOTS = [
  { id: 'lilies', name: 'Lily Pads', x: 585, radius: 78 },
  { id: 'reeds', name: 'Reed Bed', x: 872, radius: 78 },
  { id: 'hole', name: 'The Deep Hole', x: 1128, radius: 82 },
];

// body: silhouette proportions; palette drives the procedural fish art.
export const SPECIES = [
  { id: 'sunfish', name: 'Amber Sunfish', rarity: 0, weight: 30, depths: [0, 1],
    len: [14, 24], value: 6, strength: 0.55, body: 0.62,
    colors: { back: '#d97b2f', belly: '#f7c873', fin: '#b85a1e', stripe: '#8a4214' } },
  { id: 'perch', name: 'Striped Perch', rarity: 0, weight: 26, depths: [0, 1, 2],
    len: [18, 32], value: 9, strength: 0.7, body: 0.42,
    colors: { back: '#5d7d3a', belly: '#e8e3b0', fin: '#c9552e', stripe: '#33471f' } },
  { id: 'trout', name: 'Rainbow Trout', rarity: 1, weight: 17, depths: [0, 1],
    len: [26, 46], value: 22, strength: 1.0, body: 0.34,
    colors: { back: '#4a6d8c', belly: '#f2e6da', fin: '#d98a9e', stripe: '#e56b8c' } },
  { id: 'bass', name: 'Largemouth Bass', rarity: 1, weight: 14, depths: [1, 2],
    len: [30, 55], value: 30, strength: 1.25, body: 0.46,
    colors: { back: '#47663c', belly: '#dfe6c8', fin: '#38512e', stripe: '#263d20' } },
  { id: 'catfish', name: 'Whisker Catfish', rarity: 2, weight: 8, depths: [2],
    len: [42, 78], value: 55, strength: 1.6, body: 0.38,
    colors: { back: '#4c4a63', belly: '#b9b4c9', fin: '#3a3850', stripe: '#2c2a3e' } },
  { id: 'koi', name: 'Moon Koi', rarity: 2, weight: 5, depths: [0, 1],
    len: [34, 58], value: 85, strength: 1.35, body: 0.4,
    colors: { back: '#f3ead8', belly: '#fffaf0', fin: '#e8d9bd', stripe: '#d94f3d' } },
  { id: 'sturgeon', name: 'Golden Sturgeon', rarity: 3, weight: 2.2, depths: [2],
    len: [70, 118], value: 220, strength: 2.1, body: 0.3,
    colors: { back: '#c9972f', belly: '#f2d98c', fin: '#a67c22', stripe: '#7d5c14' } },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const RARITY_COLORS = ['#cfd8dc', '#7fd08c', '#6db7ff', '#ffd24d'];

// Gear sold between casts. Each track has 3 levels above the starting kit.
export const UPGRADES = [
  { id: 'rod', name: 'Longer Rod', desc: 'Casts farther, steadier power',
    costs: [40, 90, 170] },
  { id: 'line', name: 'Braided Line', desc: 'Line takes far more tension',
    costs: [35, 80, 150] },
  { id: 'lure', name: 'Shiny Lure', desc: 'Bites come sooner, rarer fish',
    costs: [45, 100, 190] },
];
