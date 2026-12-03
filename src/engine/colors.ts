// Runtime colours for things drawn in code (terrain, sky, water). They match
// the palette used to generate the sprites in scripts/pixel/palette.mjs.

export const COLORS = {
  outline: '#26202e',
  sky: ['#3f8fd8', '#5aa8e6', '#7cc2f0', '#a5dbf7', '#d3f0fb'],
  grass: ['#b2e07f', '#94d268', '#77bf52', '#5ea845'],
  grassDark: '#3f7f34',
  grassLight: '#c8ec96',
  sand: '#ead39b',
  sandDark: '#c9a86a',
  sandEdge: '#8f744a',
  water: ['#a7e0f5', '#6cc0ea', '#4aa1db', '#3283c4', '#2369a8'],
  waterLight: '#d8f4fc',
  foam: '#f1fbff',
} as const;
