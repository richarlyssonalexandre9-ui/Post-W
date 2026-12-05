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
  brass: ['#2e2210', '#6b5226', '#937336', '#bf9a4b', '#e6c877'],
  stone: ['#2f2d2c', '#6e6a66', '#8a8580', '#a6a19a', '#c4bfb7'],
  fruitYellow: ['#3d3010', '#9c7a1c', '#c99b26', '#e6bf44', '#f6dc7a'],
  leafLight: ['#1a2a12', '#36562a', '#4c7636', '#679744', '#8db85c'],

  // Character (placeholder look; the protagonist is not defined yet)
  skin: ['#3a2219', '#8a5440', '#b07255', '#cf9373', '#e8b592'],
  hair: ['#0f0a09', '#24160f', '#352219', '#4a3024', '#614132'],
  shirt: ['#132b2a', '#285452', '#367270', '#4a908a', '#68ada4'],
  jeans: ['#101729', '#243256', '#314574', '#425c94', '#5876b0'],
  shoe: ['#1d1c22', '#8e8b85', '#b5b2aa', '#d6d3cb', '#f0ede6'],
};

// People: ramps used by the character portrait (and later the sprite), keyed by the
// option ids in src/data/appearance.js. Same 5-shade order as RAMPS.
export const PEOPLE = {
  skin: {
    porcelain: ['#5a3a30', '#c99a85', '#e3b9a3', '#f3d4c0', '#fbe7d9'],
    fair: ['#553428', '#bf8a70', '#dba68a', '#eec2a6', '#f8d9c2'],
    light: ['#4f2f22', '#b07a5c', '#cc9574', '#e2b08d', '#efc8a8'],
    olive: ['#4a2e1c', '#9c6e4c', '#b98a64', '#d0a37b', '#e0bb95'],
    tan: ['#45291a', '#8e5c3c', '#a97352', '#c38e69', '#d6a883'],
    brown: ['#3a2216', '#744628', '#8e5a38', '#a8704a', '#bf8962'],
    dark: ['#2c1810', '#5a3420', '#70432b', '#87553a', '#9e6b4e'],
    deep: ['#1f110b', '#3f2418', '#4f2f20', '#61402e', '#775340'],
  },
  hair: {
    black: ['#0d0a0a', '#1a1414', '#2a2222', '#3a3030', '#4c4040'],
    darkBrown: ['#140c08', '#2e1c12', '#432a1a', '#5a3a26', '#704c34'],
    brown: ['#1e120a', '#4a2e1a', '#643f24', '#7e5232', '#986844'],
    lightBrown: ['#2a1a0e', '#6e4a2a', '#8c6038', '#a87a4a', '#c29460'],
    blonde: ['#3a2c12', '#a8843e', '#c8a254', '#e0bf72', '#f0d898'],
    platinum: ['#4a4438', '#b8ae94', '#d4cbb0', '#e8e1c8', '#f6f2e2'],
    ginger: ['#3a160a', '#8e3a16', '#b04e1e', '#cc682e', '#e08a4a'],
    auburn: ['#2a0e0a', '#6a2418', '#863222', '#a2442e', '#b85c42'],
    gray: ['#2e2e30', '#6e6e72', '#8c8c90', '#a8a8ac', '#c4c4c8'],
    white: ['#5a5a5e', '#c4c4c8', '#dcdce0', '#ececf0', '#fafafc'],
    blue: ['#0e1630', '#243f7a', '#30539e', '#4470c0', '#6a94dc'],
    red: ['#3a0a10', '#8e1a26', '#b0283a', '#cc3e50', '#e06474'],
    green: ['#0e2a1a', '#1e5a34', '#2a7646', '#3a925a', '#5cb076'],
    pink: ['#4a1a32', '#b84a82', '#d062a0', '#e486bc', '#f2acd4'],
    purple: ['#22123a', '#4e2a82', '#6438a2', '#7c4ec0', '#9c72d8'],
  },
  iris: {
    brown: ['#140a06', '#3e2212', '#62381c', '#8a5430', '#b07a52'],
    darkBrown: ['#0e0806', '#24140c', '#3a2214', '#54341f', '#704c32'],
    hazel: ['#18120a', '#4a3a18', '#6e5a26', '#928038', '#b4a258'],
    green: ['#0a140c', '#1e4426', '#2e6a3a', '#46925a', '#6cb47c'],
    blue: ['#0a1020', '#1e3a6a', '#2e5a9a', '#4a80c4', '#78a8e0'],
    gray: ['#121416', '#3a4048', '#58626e', '#7a8692', '#a0aab4'],
    amber: ['#1e1004', '#6a3e0a', '#946012', '#bc8424', '#dcaa48'],
  },
  lips: {
    nude: ['#4a2a22', '#a06a58', '#b88270', '#cc9a88', '#dcb2a0'],
    pink: ['#5a1e2e', '#a84a62', '#c4607a', '#d87e94', '#eaa2b4'],
    red: ['#4a0e14', '#8e1e2a', '#b02a38', '#c8424e', '#e0646e'],
    plum: ['#2e0e22', '#5e2246', '#76305a', '#8e4670', '#a8628a'],
    dark: ['#1e0e0e', '#3e1e1c', '#52282a', '#663634', '#7a4a46'],
  },
  blush: ['#7a3a3a', '#c06a6a', '#d88282', '#e89c98', '#f2b8b0'],
  metal: {
    silver: ['#2a2c32', '#6a7078', '#9aa2ac', '#c4cad2', '#eef2f6'],
    gold: ['#3a2a08', '#8e6a1a', '#b88a2a', '#d8ac44', '#f0d070'],
    black: ['#08080a', '#16161a', '#24242a', '#36363e', '#50505a'],
  },
  cloth: {
    teal: RAMPS.shirt,
    navy: RAMPS.fabricBlue,
    red: RAMPS.fabricRed,
    green: RAMPS.fabricGreen,
    mustard: ['#3a2c0c', '#8a6a1e', '#a8842a', '#c49e3c', '#dcba5a'],
    purple: ['#1e1230', '#46306e', '#5a3e8a', '#7254a6', '#8e70c0'],
    brown: RAMPS.woodDark,
    gray: RAMPS.metal,
    black: RAMPS.black,
    white: RAMPS.white,
  },
  // Portrait background, lightest (the glow behind the head) to darkest.
  backdrop: ['#3b3547', '#2f2a3a', '#28242f', '#211e29', '#1b1922'],
  eyeWhite: '#e4e0da',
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
