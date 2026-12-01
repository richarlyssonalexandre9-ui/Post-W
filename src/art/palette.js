// The whole game palette. Every color used by the art lives here.
// Each material is a ramp of 5 shades: [outline, dark, mid, light, highlight].
// Box faces use: top = light (3), left face = mid (2), right face = dark (1)
// (light comes from the upper left of the screen).

export const RAMPS = {
  // Structure
  cap: ['#120e15', '#2a2430', '#3b3442', '#4b4354', '#5d5468'],
  floorWood: ['#2e1b12', '#5e3a24', '#7a4c2e', '#94603a', '#ad7749'],
  boards: ['#221c18', '#4a3f36', '#5e5145', '#726354', '#887766'],
  tileFloor: ['#3c4850', '#8c9ea8', '#a9bcc4', '#c6d6db', '#e3eef0'],
  paintBlue: ['#232d40', '#53658a', '#6a7ea3', '#8497ba', '#a3b4d1'],
  paintCream: ['#3f3528', '#a2916f', '#bba987', '#d2c19f', '#e6d8ba'],
  paintGrey: ['#2e2b29', '#77706a', '#8f8780', '#a69e96', '#bdb5ac'],
  paintMint: ['#24332f', '#729b8f', '#8bb4a7', '#a5cbbf', '#c2e0d6'],
  paintSage: ['#26302a', '#6f8270', '#869a86', '#9fb39e', '#bccdb9'],
  paintYellow: ['#3d3420', '#a8935a', '#c0aa6e', '#d6c286', '#e8d7a6'],
  siding: ['#1f2423', '#56645d', '#6b7b72', '#83958a', '#9fb1a5'],

  // Materials
  woodDark: ['#22130e', '#4a2a1c', '#643a26', '#7e4c31', '#9a6240'],
  woodLight: ['#3a2414', '#86582f', '#a46e3c', '#c0884f', '#d9a468'],
  white: ['#3e3b45', '#a7a4ad', '#c8c6cb', '#e4e2de', '#fbf9f4'],
  cream: ['#4a3c2a', '#bfa47a', '#d8bf95', '#eadab4', '#f7ecd2'],
  fabricBlue: ['#1a2238', '#33466e', '#46608f', '#5f7cae', '#83a0cc'],
  fabricRed: ['#33141a', '#6c2a2e', '#8f3c3a', '#b0564a', '#cc7660'],
  fabricGreen: ['#18261d', '#2e4836', '#40604a', '#567a5e', '#729776'],
  metal: ['#1a1b21', '#3b3e47', '#5a5f6b', '#818794', '#aab0bb'],
  black: ['#0c0c11', '#19191f', '#25252d', '#33333d', '#474752'],
  cardboard: ['#3a2816', '#7a5530', '#97703f', '#b38a52', '#cca66b'],
  plant: ['#122214', '#22422a', '#2f6135', '#438340', '#66a653'],
  terracotta: ['#371a10', '#78381f', '#9c4e2c', '#bd6a40', '#d98c5e'],
  glass: ['#2a4556', '#5e8ba3', '#80aec4', '#a6cfdf', '#d8eef6'],
  screen: ['#0b1322', '#1d3a66', '#2c5e9c', '#4a89cb', '#8cc1ee'],

  // Character (placeholder look; the protagonist is not defined yet)
  skin: ['#3a2219', '#8a5440', '#b07255', '#cf9373', '#e8b592'],
  hair: ['#0f0a09', '#24160f', '#352219', '#4a3024', '#614132'],
  shirt: ['#132b2a', '#285452', '#367270', '#4a908a', '#68ada4'],
  jeans: ['#101729', '#243256', '#314574', '#425c94', '#5876b0'],
  shoe: ['#1d1c22', '#8e8b85', '#b5b2aa', '#d6d3cb', '#f0ede6'],
};

// UI colors.
export const UI = {
  text: '#f2e6c9',
  textDim: '#a89f8c',
  textFaint: '#6b6475',
  outline: '#120e15',
  overlay: 'rgba(12, 10, 16, 0.62)',
  pageMenu: '#100e14', // page background behind the canvas while the overlay is up
  marker: '#f2e6c9',
  highlight: '#f2e6c9',
  panel: '#1b1520',
  border: '#a89f8c',
  accent: '#e0b86a',
};

const rgbCache = new Map();

export function rgb(hex) {
  let v = rgbCache.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache.set(hex, v);
  }
  return v;
}

export function shadeOf(ramp, i) {
  const r = RAMPS[ramp];
  return r[Math.max(0, Math.min(r.length - 1, i))];
}
