// client/src/constants/icons.js
// Retro-Pixelizer + Windows 98 16x16 integer-grid SVG pixel-art sprites & palettes.
// Every sprite is authored on an exact 16x16 grid with 1px #000000 outlines,
// #ffffff/#fcfcfc bevel highlights, and CGA + NES + Neon colors.

/**
 * Retro-Pixelizer built-in palettes (shared with Paint's Retro-Pixelizer filter).
 */
export const PALETTES = Object.freeze({
  GAMEBOY: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
  CGA: ['#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa'],
  NES: ['#000000', '#fcfcfc', '#f8f878', '#d82800', '#0058f8', '#00a800', '#3cbcfc', '#fcbcb0'],
  C64: ['#000000', '#ffffff', '#68372b', '#70a4b2', '#6f3d86', '#588d43', '#352879', '#b8c76f'],
  NEON: ['#00ff88', '#00eaff', '#ff6b00', '#ff2d78', '#b400ff', '#ffee00'],
})

export const PALETTE_LABELS = Object.freeze({
  GAMEBOY: 'GameBoy',
  CGA: 'CGA',
  NES: 'NES',
  C64: 'C64',
  NEON: 'Neon',
})

/**
 * Canonical icon identifiers (10 apps + 37 system/taskbar/UI icons).
 */
export const ICON_NAMES = Object.freeze({
  // Apps
  ABOUT: 'about',
  NOTEPAD: 'notepad',
  PAINT: 'paint',
  TERMINAL: 'terminal',
  MINESWEEPER: 'minesweeper',
  MEDIA_PLAYER: 'media_player',
  FILE_EXPLORER: 'file_explorer',
  CALCULATOR: 'calculator',
  SETTINGS: 'settings',
  PORTFOLIO: 'portfolio',

  // System & Taskbar
  START_LOGO: 'start_logo',
  PIXELOS_LOGO: 'pixelos_logo',
  COMPUTER: 'computer',
  DRIVE: 'drive',
  FOLDER: 'folder',
  FOLDER_OPEN: 'folder_open',
  FILE_TEXT: 'file_text',
  FILE_IMAGE: 'file_image',
  FILE_JSON: 'file_json',
  FILE_CODE: 'file_code',
  TRASH: 'trash',
  TRASH_FULL: 'trash_full',
  SOUND_ON: 'sound_on',
  SOUND_OFF: 'sound_off',
  NETWORK: 'network',
  VISITORS: 'visitors',
  MAIL: 'mail',
  MAIL_UNREAD: 'mail_unread',
  TROPHY: 'trophy',
  REFRESH: 'refresh',
  SHUTDOWN: 'shutdown',
  RESTART: 'restart',
  SAVE: 'save',
  CLOSE: 'close',
  MINIMIZE: 'minimize',
  MAXIMIZE: 'maximize',
  BACK: 'back',
  FORWARD: 'forward',
  UP: 'up',
  SEARCH: 'search',
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CHECK: 'check',
  NEW_FOLDER: 'new_folder',
  NEW_FILE: 'new_file',
  DELETE: 'delete',
})

/**
 * Maps canonical app IDs to their pixel icon names.
 */
export const APP_ICON_MAP = Object.freeze({
  about: ICON_NAMES.ABOUT,
  notepad: ICON_NAMES.NOTEPAD,
  paint: ICON_NAMES.PAINT,
  terminal: ICON_NAMES.TERMINAL,
  minesweeper: ICON_NAMES.MINESWEEPER,
  media_player: ICON_NAMES.MEDIA_PLAYER,
  file_explorer: ICON_NAMES.FILE_EXPLORER,
  calculator: ICON_NAMES.CALCULATOR,
  settings: ICON_NAMES.SETTINGS,
  portfolio: ICON_NAMES.PORTFOLIO,
})

/**
 * Color tokens drawn from Win98 chrome + Retro-Pixelizer CGA, NES, C64 & Neon palettes.
 */
export const ICON_COLOR_TOKENS = Object.freeze({
  '.': null,
  K: '#000000', // Black 1px outline
  W: '#ffffff', // Pure white Win98 highlight
  H: '#fcfcfc', // NES highlight white
  S: '#c0c0c0', // Win98 silver face
  L: '#dfdfdf', // Win98 bright silver
  G: '#808080', // Win98 dark gray shadow
  D: '#404040', // Charcoal
  A: '#aaaaaa', // CGA light gray
  N: '#0000aa', // CGA / Win98 navy blue
  B: '#0058f8', // NES bright blue
  C: '#3cbcfc', // NES sky cyan
  T: '#00aaaa', // CGA teal
  E: '#00eaff', // Neon cyan
  M: '#00aa00', // CGA green
  V: '#00a800', // NES green
  F: '#00ff88', // Neon green
  R: '#d82800', // NES red
  X: '#aa0000', // CGA dark red
  P: '#ff2d78', // Neon magenta / pink
  U: '#aa00aa', // CGA purple
  Q: '#b400ff', // Neon purple
  O: '#ff6b00', // Neon orange
  Z: '#aa5500', // CGA brown / ochre
  Y: '#f8f878', // NES yellow
  J: '#ffee00', // Neon gold / yellow
  I: '#fcbcb0', // NES peach
})

/**
 * Raw 16x16 pixel-art sprite matrices.
 */
export const ICON_MATRICES = Object.freeze({
  // ── Apps ──────────────────────────────────────────────────────────────────
  about: [
    '.KKKKKKKKKKKKKK.',
    'KWWWWWWWWWWWWWSK',
    'KSSSSSSSSSSSSSGK',
    'KSKKKKKKKKKKKSGK',
    'KSKBBBBWBBBBKSGK',
    'KSKBBBBBBBBBKSGK',
    'KSKBBBWWBBBBKSGK',
    'KSKBBBBWBBBBKSGK',
    'KSKBBBBWBBBBKSGK',
    'KSKBBBWWWBBBKSGK',
    'KSKKKKKKKKKKKSGK',
    'KSSSSSSSSSSSFGGK',
    'KGGGGGGGGGGGGGGK',
    '.KKKKKSSSSKKKKK.',
    '...KKGGGGGGKK...',
    '..KKKKKKKKKKKK..',
  ],

  notepad: [
    '...K.K.K.K.K....',
    '.KKKKKKKKKKKKK..',
    '.KWHCCCCCCCCCKS.',
    '.KWCCCCCCCCCCKS.',
    '.KWBBBBBBBBBBKS.',
    '.KWWWWWWWWWWWKS.',
    '.KWWGGGGGGGGWKS.',
    '.KWWWWWWWWWWWKS.',
    '.KWWGGGGGGGGWKS.',
    '.KWWWWWWWWWWWKS.',
    '.KWWGGGGGGWWWKS.',
    '.KWWWWWWWWWWWKS.',
    '.KWWGGGGGWWWWKS.',
    '.KWWWWWWWWWWLKS.',
    '.KSSSSSSSSSSSKS.',
    '.KKKKKKKKKKKKKK.',
  ],

  paint: [
    '.............KK.',
    '............KOYK',
    '...........KOYK.',
    '....KKKKKKKOYK..',
    '..KKWWWWWWSOK...',
    '.KWWWRRWWWSKSSK.',
    '.KWRRRRWWWSKKWWK',
    'KWWBBBBWWWSKWWWK',
    'KWWBBBBWWWWWWPPK',
    'KWWFFFFWWKKWPPPK',
    'KWWFFFFWKSSKWPPK',
    '.KWWJJJWWKKWWWK.',
    '.KSSJJJWWWWSSSK.',
    '..KSSSSSSSSSSK..',
    '...KKKKKKKKKK...',
    '................',
  ],

  terminal: [
    '.KKKKKKKKKKKKKK.',
    'KWWWWWWWWWWWWWSK',
    'KWNNNNNNNNNNNWGK',
    'KWNNNNNNNNNNNGGK',
    'KWKKKKKKKKKKKKGK',
    'KWKKKKKKKKKKKKGK',
    'KWKFKKKKKKKKKKGK',
    'KWKKFKKKKKKKKKGK',
    'KWKKKFKKKKKKKKGK',
    'KWKKFKKKKKKKKKGK',
    'KWKFKKKFFFFKKKGK',
    'KWKKKKKKKKKKKKGK',
    'KWKGGGGGGGKKKKGK',
    'KSSSSSSSSSSSSSSK',
    '.KKKKKKKKKKKKKK.',
    '................',
  ],

  minesweeper: [
    '.......KK.......',
    '.......KK.......',
    '..KK..KKKK..KK..',
    '...KKKDDDDKKK...',
    '....KDDDDDDK....',
    '...KDDWWGDDDDK..',
    '..KKDWWDDDDDKK..',
    'KKKDDDDDDDDDDKKK',
    'KKKDDDDDDDDDDKKK',
    '..KKDDDDDDDDKK..',
    '...KDDDDDDDDK...',
    '....KDDDDDDK....',
    '...KKKDDDDKKK...',
    '..KK..KKKK..KK..',
    '.......KK.......',
    '.......KK.......',
  ],

  media_player: [
    '......KKKKKKKKKK',
    '.....KCCCCCCCCCK',
    '.....KCBBBBBBBBK',
    '.....KCBKKKKKKBK',
    '.....KCBK....KBK',
    '.....KCBK....KBK',
    '.....KCBK....KBK',
    '...KKKCBK..KKKBK',
    '..KCEEBK..KCEEBK',
    '.KCWWBBK.KCWWBBK',
    '.KCCBBBK.KCCBBBK',
    '..KKNNKK..KKNNKK',
    '...KKKK....KKKK.',
    '................',
    '................',
    '................',
  ],

  file_explorer: [
    '................',
    '.KKKKKK.........',
    'KWWWWWWK........',
    'KWYYYYYYKKKKKK..',
    'KWYYYYYYYYYYYYK.',
    'KWWWWWWWWWWWWWK.',
    'KWYYYYKKKKKKYYK.',
    'KWYYYKCCCCCCKKK.',
    'KWYYKCWWCCCCK...',
    'KWYYKCWCCCCCZK..',
    'KZZZKCBBBBBCKZK.',
    '.KKKKKCCCCCCKZK.',
    '......KKKKKKOZK.',
    '............KZK.',
    '.............KK.',
    '................',
  ],

  calculator: [
    '.KKKKKKKKKKKKK..',
    'KWWWWWWWWWWWWGK.',
    'KWKKKKKKKKKKKGK.',
    'KWKFFFFFFFFFKGK.',
    'KWKFFKKFFKKFKGK.',
    'KWKKKKKKKKKKKGK.',
    'KWRRKWWKWWKSSGK.',
    'KWKKKGGKGGKGGGK.',
    'KWWWKWWKWWKBBGK.',
    'KWGGKGGKGGKBBGK.',
    'KWWWKWWKWWKBBGK.',
    'KWGGKGGKGGKBBGK.',
    'KSSSSSSSSSSSSGK.',
    'KGGGGGGGGGGGGGK.',
    '.KKKKKKKKKKKKK..',
    '................',
  ],

  settings: [
    '......KKKK......',
    '......KWWK......',
    '..KK.KWWWWK.KK..',
    '.KWKKWSSSSWKKWK.',
    '.KWWSSSSSSSSWWK.',
    '..KSSSKKKKSSSK..',
    'KKKSSKCCCCKSSKKK',
    'KWSSKCCWWCCKSSGK',
    'KWSSKCCBBCCKSSGK',
    'KKSSSKCCCCKSSKKK',
    '..KSSSKKKKSSSK..',
    '.KGGSSSSSSSSGGK.',
    '.KGKKGSSSSGKKGK.',
    '..KK.KGGGGK.KK..',
    '......KGGK......',
    '......KKKK......',
  ],

  portfolio: [
    '....KKKKKKKK....',
    '...KDDDDDDDDK...',
    '..KDDKKKKKKDDK..',
    '..KDKIIIIIIKDK..',
    '..KKEEEKKKEEEK..',
    '..KKEWEKKEWEEK..',
    '..KKIIIIIIIIKK..',
    '...KIIKKKKIIK...',
    '....KKKKKKKK....',
    '..KKKBBWWBBBKK..',
    '.KBBBBBNNBBBBBK.',
    '.KBBBBWNNWBBBBK.',
    '.KBBBBNNNNBBBBK.',
    '.KBBBBNNNNBBBBK.',
    '.KKKKKKKKKKKKKK.',
    '................',
  ],

  // ── System & Taskbar ──────────────────────────────────────────────────────
  start_logo: [
    '................',
    '........KKKKKK..',
    '...KKKKKKHVVVK..',
    '.KKKWHRRKVVVVK..',
    '...KRRRRKVVVVK..',
    '.KKKRRRRKVVVMK..',
    '...KRRRRKKKKKK..',
    '.KKKKKKKKHYJYK..',
    '.KKKWHBBKYYYYK..',
    '...KBBBBKYYYYK..',
    '.KKKBBBBKYYYZK..',
    '...KBBBBKKKKKK..',
    '...KKKKKK.......',
    '................',
    '................',
    '................',
  ],

  pixelos_logo: [
    'KKKKKKKKKKKKKKK.',
    'KWWWWWWWWWWWWGK.',
    'KWKKKKKKKKKKKGK.',
    'KWKWHRRKHFVVKGK.',
    'KWKRRRRKVVVVKGK.',
    'KWKRRRRKVVVVKGK.',
    'KWKRRRRKVVVMKGK.',
    'KWKKKKKKKKKKKGK.',
    'KWKWHBBKHYJYKGK.',
    'KWKBBBBKYYYYKGK.',
    'KWKBBBBKYYYYKGK.',
    'KWKBBBBKYYYZKGK.',
    'KWKKKKKKKKKKKGK.',
    'KGGGGGGGGGGGGGK.',
    'KKKKKKKKKKKKKKK.',
    '................',
  ],

  computer: [
    '..KKKKKKKKKKKK..',
    '.KWWWWWWWWWWWSK.',
    '.KWKKKKKKKKKKGK.',
    '.KWKCCCCCCCCKGK.',
    '.KWKCWWTTTTTKGK.',
    '.KWKTTTTTTTTKGK.',
    '.KWKTTTTTTTTKGK.',
    '.KWKKKKKKKKKKGK.',
    '.KSSSSSSSSSSSSK.',
    '..KKKKSSSSKKKK..',
    'KWWWWWWWWWWWWWSK',
    'KSSSSKKKKKKFGGSK',
    'KSSGGGGGGGGGGSSK',
    'KGGGGGGGGGGGGGGK',
    '.KKKKKKKKKKKKKK.',
    '................',
  ],

  drive: [
    '................',
    '................',
    '...KKKKKKKKKK...',
    '..KWWWWWWWWWWK..',
    '.KWWWWSSSSSSSSK.',
    '.KSSSSSSSSSSSSK.',
    'KWWWWWWWWWWWWWSK',
    'KSSSSSSSSSSSSSGK',
    'KSKKKKKKSSSSKFGK',
    'KSSSSSSSSSSSSSGK',
    'KGGGGGGGGGGGGGGK',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
    '................',
    '................',
  ],

  folder: [
    '................',
    '.KKKKKK.........',
    'KWWWWWWK........',
    'KWYYYYYYKKKKKK..',
    'KWYYYYYYYYYYYYK.',
    'KWWWWWWWWWWWWWK.',
    'KWYYYYYYYYYYYZK.',
    'KWYYYYYYYYYYYZK.',
    'KWYYYYYYYYYYYZK.',
    'KWYYYYYYYYYYYZK.',
    'KWYYYYYYYYYYYZK.',
    'KZZZZZZZZZZZZZK.',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
    '................',
  ],

  folder_open: [
    '................',
    '.KKKKKK.........',
    'KWWWWWWK........',
    'KWYYYYYYKKKKK...',
    'KWYYYYYYYYYYYK..',
    'KWYKKKKKKKKKKK..',
    'KWKGGGGGGGGGGK..',
    'KWKZZZZZKKKKKKK.',
    'KWKKKKWWWWWWWWWK',
    'KZKWYYYYYYYYYYK.',
    'KZKWYYYYYYYYZZK.',
    'KKKWZZZZZZZZZK..',
    '.KKKKKKKKKKKK...',
    '................',
    '................',
    '................',
  ],

  file_text: [
    '................',
    '..KKKKKKKKK.....',
    '.KWWWWWWWWKK....',
    '.KWWWWWWWWKSK...',
    '.KWGGGGGGWKSSK..',
    '.KWWWWWWWWKKKK..',
    '.KWGGGGGGGGWWK..',
    '.KWWWWWWWWWWWK..',
    '.KWGGGGGGGGWWK..',
    '.KWWWWWWWWWWWK..',
    '.KWGGGGGGWWWWK..',
    '.KWWWWWWWWWWWK..',
    '.KSSSSSSSSSSSK..',
    '.KKKKKKKKKKKKK..',
    '................',
    '................',
  ],

  file_image: [
    '................',
    '..KKKKKKKKK.....',
    '.KWWWWWWWWKK....',
    '.KWWWWWWWWKSK...',
    '.KWWWWWWWWKSSK..',
    '.KWWKKKKKKKKKK..',
    '.KWWKCCCCJWWWK..',
    '.KWWKCCCJJWWWK..',
    '.KWWKCCVVVWWWK..',
    '.KWWKVVVMMWWWK..',
    '.KWWKMMMMMWWWK..',
    '.KWWKKKKKKKKWK..',
    '.KSSSSSSSSSSSK..',
    '.KKKKKKKKKKKKK..',
    '................',
    '................',
  ],

  file_json: [
    '................',
    '..KKKKKKKKK.....',
    '.KWWWWWWWWKK....',
    '.KWWWWWWWWKSK...',
    '.KWWWWWWWWKSSK..',
    '.KWWWWWWWWKKKK..',
    '.KWWWOOWWOOWWK..',
    '.KWWOWWWWWOWWK..',
    '.KWOWWBWBWWOWK..',
    '.KWWOWWWWWOWWK..',
    '.KWWWOOWWOOWWK..',
    '.KWWWWWWWWWWWK..',
    '.KSSSSSSSSSSSK..',
    '.KKKKKKKKKKKKK..',
    '................',
    '................',
  ],

  file_code: [
    '................',
    '..KKKKKKKKK.....',
    '.KWWWWWWWWKK....',
    '.KWWWWWWWWKSK...',
    '.KWWWWWWWWKSSK..',
    '.KWWWWWWWWKKKK..',
    '.KWWWBWWWBWWWK..',
    '.KWWBWWQWWBWWK..',
    '.KWBWWQWWWBWWK..',
    '.KWWBWWQWWBWWK..',
    '.KWWWBWWWBWWWK..',
    '.KWWWWWWWWWWWK..',
    '.KSSSSSSSSSSSK..',
    '.KKKKKKKKKKKKK..',
    '................',
    '................',
  ],

  trash: [
    '.....KKKKKK.....',
    '....KWWWWWWK....',
    '..KKKKKKKKKKKK..',
    '.KWWWWWWWWWWWWK.',
    '.KSSSSSSSSSSSSK.',
    '..KKKKKKKKKKKK..',
    '..KWSGWSGWSGWK..',
    '..KWSGWSGWSGWK..',
    '..KWSGWSGWSGWK..',
    '...KWGWSGWSGK...',
    '...KWGWSGWSGK...',
    '...KWGWSGWSGK...',
    '...KSSSSSSSSK...',
    '....KKKKKKKK....',
    '................',
    '................',
  ],

  trash_full: [
    '....KK.KK..KK...',
    '...KWWKYYKKCCK..',
    '..KKWWYYYYCCCK..',
    '.KWWWWWWWWWWWWK.',
    '.KSSSSSSSSSSSSK.',
    '..KKKKKKKKKKKK..',
    '..KWSGWSGWSGWK..',
    '..KWSGWSGWSGWK..',
    '..KWSGWSGWSGWK..',
    '...KWGWSGWSGK...',
    '...KWGWSGWSGK...',
    '...KWGWSGWSGK...',
    '...KSSSSSSSSK...',
    '....KKKKKKKK....',
    '................',
    '................',
  ],

  sound_on: [
    '................',
    '......KK........',
    '.....KWWK..KK...',
    '....KWWSK..KEK..',
    '.KKKKWWSK.KKEEK.',
    'KWWWWSSSK..K.KEK',
    'KWSSSSSSK.KK.KEK',
    'KWSSSSSSK.KK.KEK',
    'KGGGGGGGK..K.KEK',
    '.KKKKGGGK.KKEEK.',
    '....KGGGK..KEK..',
    '.....KGGK..KK...',
    '......KK........',
    '................',
    '................',
    '................',
  ],

  sound_off: [
    '................',
    '......KK........',
    '.....KWWK.......',
    '....KWWSK.......',
    '.KKKKWWSK.KK.KK.',
    'KWWWWSSSK.KRKRK.',
    'KWSSSSSSK..KRK..',
    'KWSSSSSSK.KRKRK.',
    'KGGGGGGGK.KK.KK.',
    '.KKKKGGGK.......',
    '....KGGGK.......',
    '.....KGGK.......',
    '......KK........',
    '................',
    '................',
    '................',
  ],

  network: [
    '....KKKKKKKK....',
    '..KKCCWWWWCCKK..',
    '.KCCCVVCCCCBBCK.',
    '.KCCVVVVCCBBBCK.',
    'KCCCVVVCCVVVVBCK',
    'KCCCCCCCWVVVVBCK',
    'KBBBBBBBBVVVBBBK',
    'KBBBBVVBBBBBBBBK',
    '.KBBBVVVBBBBBBK.',
    '.KBBBBBBBBBBBBK.',
    '..KKNNNNNNNNKK..',
    '....KKKKKKKK....',
    '.......KK.......',
    '..KKKKKKKKKKKK..',
    '.KSSSSSSSSSSSSK.',
    '..KKKKKKKKKKKK..',
  ],

  visitors: [
    '..KKKK..........',
    '.KIIIIK...KKKK..',
    '.KIIIIK..KIIIIK.',
    '..KKKK...KIIIIK.',
    '.KTTTTK...KKKK..',
    'KTTTTTTK.KCCCCK.',
    'KTVVVVTK.KCCWWCK',
    'KTVVVVTKKCBBBBBK',
    '.KKKKKKK.KBBBBBK',
    '.........KBBBBBK',
    '.........KBBBBBK',
    '.........KNNNNNK',
    '.........KKKKKKK',
    '................',
    '................',
    '................',
  ],

  mail: [
    '................',
    '................',
    '.KKKKKKKKKKKKKK.',
    'KWWWWWWWWWWWWWSK',
    'KWKWWWWWWWWWWKGK',
    'KWWKWWWWWWWWKWGK',
    'KWWWKWWWWWWKWWGK',
    'KWWWWKKKKKKWWWGK',
    'KWWWKSSSSSSKWWGK',
    'KWWKSSSSSSSSKWGK',
    'KWKSSSSSSSSSSKGK',
    'KGGGGGGGGGGGGGGK',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
    '................',
  ],

  mail_unread: [
    '..........KKKK..',
    '.........KRRRRK.',
    '.KKKKKKKKKRWWKK.',
    'KWWWWWWWWWRRRRK.',
    'KWKWWWWWWKRRRRK.',
    'KWWKWWWWWWKKKKGK',
    'KWWWKWWWWWWKWWGK',
    'KWWWWKKKKKKWWWGK',
    'KWWWKSSSSSSKWWGK',
    'KWWKSSSSSSSSKWGK',
    'KWKSSSSSSSSSSKGK',
    'KGGGGGGGGGGGGGGK',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
    '................',
  ],

  trophy: [
    '..KKKKKKKKKKKK..',
    '.KWWWWWWWWWWWWK.',
    'KKWJJJJJJJJJZZKK',
    'KWKJJWWJJJJZZKWK',
    'KWKJJWWJJJJZZKWK',
    '.KKJJJJJJJJZZKK.',
    '..KKKKKKKKKKKK..',
    '....KJJJJZZK....',
    '.....KJJZZK.....',
    '......KZZK......',
    '......KZZK......',
    '.....KJJZZK.....',
    '....KKKKKKKK....',
    '...KZZZZZZZZK...',
    '..KKKKKKKKKKKK..',
    '................',
  ],

  refresh: [
    '....KKKKKKKK....',
    '..KKCCWWWWCCKK..',
    '.KCCBBBBBBBBCCK.',
    '.KCBBKKKKKKBBKK.',
    'KCBBK......KKK..',
    'KCBBK.....KCCCK.',
    'KCCCK......KKK..',
    '.KKK............',
    '............KKK.',
    '..KKK......KCCCK',
    '.KCCCK.....KBBCK',
    '..KKK......KBBCK',
    '.KKBBKKKKKKBBCK.',
    '.KCCBBBBBBBBCCK.',
    '..KKCCCCCCCCKK..',
    '....KKKKKKKK....',
  ],

  shutdown: [
    '......KKKK......',
    '......KWWK......',
    '..KKKKKRRKKKKK..',
    '.KRRRRKWWKRRRRK.',
    'KRRWWWKRRKWWWRRK',
    'KRWKKKRWWKRKKWRK',
    'KRWK..KRRK..KWRK',
    'KRWK..KKKK..KWRK',
    'KRWK........KWRK',
    'KRWK........KWRK',
    'KRXXK......KXXRK',
    '.KRXXKKKKKKXXRK.',
    '.KRRXXXXXXXXRRK.',
    '..KKRRRRRRRRKK..',
    '....KKKKKKKK....',
    '................',
  ],

  restart: [
    '....KKKKKKKK....',
    '..KKFFVVVVFFKK..',
    '.KFFVVWWWWVVFFK.',
    '.KFVVKKKKKKVVFK.',
    'KFVVK.....KVVKK.',
    'KFVVK....KVVVVFK',
    'KFVVK.....KKKKK.',
    'KFVVK..KK.......',
    'KFVVK.KJJKK.....',
    '.KFVK..KK.......',
    '.KFVVK..........',
    '..KFVVKKKKKK....',
    '..KKVVVVVVVVKK..',
    '....KKKKKKKK....',
    '................',
    '................',
  ],

  save: [
    '.KKKKKKKKKKKK...',
    'KBBBBBBBBBBBBK..',
    'KBKKKKKKKKKKBBK.',
    'KBKWWSSSSSGKBBBK',
    'KBKWWSSKKGGKBBBK',
    'KBKWWSSKKGGKBBBK',
    'KBKKKKKKKKKKBBBK',
    'KBBBBBBBBBBBBBBK',
    'KBKKKKKKKKKKKKBK',
    'KBKWWWWWWWWWWKBK',
    'KBKWGGGGGGGGWKBK',
    'KBKWWWWWWWWWWKBK',
    'KBKWGGGGGGGGWKBK',
    'KBKWWWWWWWWWWKBK',
    '.KKKKKKKKKKKKKK.',
    '................',
  ],

  close: [
    '................',
    '................',
    '..KKK......KKK..',
    '.KRRRK....KRRRK.',
    '.KRRRRK..KRRRRK.',
    '..KRRRRKKRRRRK..',
    '...KRRRRRRRRK...',
    '....KRRRRRRK....',
    '....KRRRRRRK....',
    '...KRRRRRRRRK...',
    '..KRRRRKKRRRRK..',
    '.KRRRRK..KRRRRK.',
    '.KRRRK....KRRRK.',
    '..KKK......KKK..',
    '................',
    '................',
  ],

  minimize: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..KKKKKKKKKKKK..',
    '.KWWWWWWWWWWWWK.',
    '.KKKKKKKKKKKKKK.',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ],

  maximize: [
    '................',
    '.KKKKKKKKKKKKKK.',
    'KBBBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBBBK',
    'KKKKKKKKKKKKKKKK',
    'KWKKKKKKKKKKKKWK',
    'KWK..........KWK',
    'KWK..........KWK',
    'KWK..........KWK',
    'KWK..........KWK',
    'KWK..........KWK',
    'KWK..........KWK',
    'KWKKKKKKKKKKKKWK',
    'KSSSSSSSSSSSSSSK',
    '.KKKKKKKKKKKKKK.',
    '................',
  ],

  back: [
    '................',
    '.......KK.......',
    '......KWWK......',
    '.....KWFVK......',
    '....KWFFVK......',
    '...KWFFFVKKKKKK.',
    '..KWFFFFVVVVVVK.',
    '.KWFFFFFVVVVVVK.',
    '..KVVVVVVVVVVVK.',
    '...KVVVVVKKKKKK.',
    '....KVVVVK......',
    '.....KVVVK......',
    '......KVVK......',
    '.......KK.......',
    '................',
    '................',
  ],

  forward: [
    '................',
    '.......KK.......',
    '......KWWK......',
    '......KFWVK.....',
    '......KFFWVK....',
    '.KKKKKKFFFWVK...',
    '.KWWWWFFFFFWVK..',
    '.KVVVVFFFFFFWVK.',
    '.KVVVVVVVVVVVK..',
    '.KKKKKKVVVVVK...',
    '......KVVVVK....',
    '......KVVVK.....',
    '......KVVK......',
    '.......KK.......',
    '................',
    '................',
  ],

  up: [
    '................',
    '.......KK.......',
    '......KWWK......',
    '.....KWFFVK.....',
    '....KWFFFFVK....',
    '...KWFFFFFFVK...',
    '..KWFFFFFFFFVK..',
    '.KWFFFVVVVFFFVK.',
    '.KKKKKVVVVKKKKK.',
    '.....KWVVVK.....',
    '.....KWVVVK.....',
    '.....KWVVVK.....',
    '.....KWVVVK.....',
    '.....KVVVVK.....',
    '......KKKK......',
    '................',
  ],

  search: [
    '...KKKKKK.......',
    '..KCCCCCCK......',
    '.KCWWCCCCCK.....',
    '.KCWWCCCCCCK....',
    'KCCWCCCCCCCCK...',
    'KCCCCCCCCCCCK...',
    'KCCCCCCCCCCCK...',
    '.KCCCCCCCCCZK...',
    '.KCCCCCCCCKZZK..',
    '..KCCCCCCKZZZK..',
    '...KKKKKK.KZZZK.',
    '...........KZZZK',
    '............KZZK',
    '.............KK.',
    '................',
    '................',
  ],

  info: [
    '....KKKKKKKK....',
    '..KKCCWWWWCCKK..',
    '.KCCBBBBBBBBCCK.',
    '.KCBBBBBWWBBBCK.',
    'KCBBBBBBWWBBBBK.',
    'KCBBBBBBBBBBBBK.',
    'KCBBBBWWWWBBBBK.',
    'KCBBBBBWWBBBBBK.',
    'KCBBBBBWWBBBBBK.',
    'KCBBBBBWWBBBBBK.',
    'KCBBBWWWWWWBBBK.',
    '.KCBBBBBBBBBBCK.',
    '.KBBBNNNNNNBBBK.',
    '..KKNNNNNNNNKK..',
    '....KKKKKKKK....',
    '................',
  ],

  warning: [
    '.......KK.......',
    '......KWWK......',
    '......KYYK......',
    '.....KWYYJK.....',
    '.....KWYYJK.....',
    '....KWYKKYJK....',
    '....KWYKKYJK....',
    '...KWYYKKYYJK...',
    '...KWYYKKYYJK...',
    '..KWYYYKKYYYJK..',
    '..KWYYYYYYYYJK..',
    '.KWYYYYKKYYYYJK.',
    '.KYYYYYKKYYYYYK.',
    'KZZZZZZZZZZZZZZK',
    '.KKKKKKKKKKKKKK.',
    '................',
  ],

  error: [
    '....KKKKKKKK....',
    '..KKRRRRRRRRKK..',
    '.KRRRRRRRRRRRRK.',
    '.KRRWWKKKKWWRRK.',
    'KRRWWWKKKKWWWRRK',
    'KRRRWWKKKKWWRRRK',
    'KRRRRWWWWWWWRRRK',
    'KRRRRRWWWWWRRRRK',
    'KRRRRRWWWWWRRRRK',
    'KRRRRWWWWWWWRRRK',
    'KRRRWWKKKKWWRRRK',
    '.KRRWWKKKKWWRRK.',
    '.KXXRRRRRRRRXXK.',
    '..KKXXXXXXXXKK..',
    '....KKKKKKKK....',
    '................',
  ],

  check: [
    '................',
    '................',
    '............KK..',
    '...........KWWK.',
    '..........KWFVK.',
    '.........KWFVK..',
    '..KK....KWFVK...',
    '.KWWK..KWFVK....',
    '.KWFVK.KWFVK....',
    '..KWFVKWFVK.....',
    '...KWFFWVK......',
    '....KFFVK.......',
    '.....KVK........',
    '......K.........',
    '................',
    '................',
  ],

  new_folder: [
    '..........KK....',
    '.KKKKKK..KFFK...',
    'KWWWWWWKKKFFKK..',
    'KWYYYYYKKFFFFFK.',
    'KWYYYYYYKKFFKK..',
    'KWWWWWWWWKFFK...',
    'KWYYYYYYYYKKZZK.',
    'KWYYYYYYYYYYYZK.',
    'KWYYYYYYYYYYYZK.',
    'KWYYYYYYYYYYYZK.',
    'KWYYYYYYYYYYYZK.',
    'KZZZZZZZZZZZZZK.',
    '.KKKKKKKKKKKKKK.',
    '................',
    '................',
    '................',
  ],

  new_file: [
    '................',
    '..KKKKKKKKK.....',
    '.KWWWWWWWWKK....',
    '.KWWWWWWWWKSK...',
    '.KWGGGGGGWKSSK..',
    '.KWWWWWWWWKKKK..',
    '.KWGGGGGGGGWWK..',
    '.KWWWWWWWWWWWK..',
    '.KWGGGGGGWKKWK..',
    '.KWWWWWWWKFFKK..',
    '.KWGGGGGGKFFFFK.',
    '.KWWWWWWWKFFKK..',
    '.KSSSSSSSSKFFK..',
    '.KKKKKKKKKKK....',
    '................',
    '................',
  ],

  delete: [
    '................',
    '..KKK......KKK..',
    '.KWWWK....KWWWK.',
    '.KWRRRK..KRRRWK.',
    '..KRRRRKKRRRRK..',
    '...KRRRRRRRRK...',
    '....KRRRRRRK....',
    '....KRRXXRRK....',
    '...KRRXXXXRRK...',
    '..KRRXXKKXXRRK..',
    '.KRRXXK..KXXRRK.',
    '.KXXXK....KXXXK.',
    '..KKK......KKK..',
    '................',
    '................',
    '................',
  ],
})

/**
 * Crisp fallback sprite (Win98 generic window icon) rendered when an unknown icon name is passed.
 */
export const FALLBACK_MATRIX = Object.freeze([
  '.KKKKKKKKKKKKKK.',
  'KWWWWWWWWWWWWWSK',
  'KWBBBBBBBBBBBWGK',
  'KWBBBBBBBBBBBGK.',
  'KWKKKKKKKKKKKKGK',
  'KWKWWWWWWWWWWKGK',
  'KWKWWKKKKKKWWKGK',
  'KWKWWWWWWWKWWKGK',
  'KWKWWWWWWKWWWKGK',
  'KWKWWWWWKKWWWKGK',
  'KWKWWWWWWWWWWKGK',
  'KWKWWWWWKKWWWKGK',
  'KWKWWWWWWWWWWKGK',
  'KSSSSSSSSSSSSSSK',
  '.KKKKKKKKKKKKKK.',
  '................',
])

/**
 * Compiles a 16x16 character matrix into merged horizontal integer <rect> primitives.
 */
export function compileSpriteMatrix(matrix, colorMap = ICON_COLOR_TOKENS) {
  const rects = []
  for (let y = 0; y < matrix.length; y++) {
    const row = matrix[y]
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      const fill = colorMap[ch]
      if (!fill) {
        x++
        continue
      }
      let w = 1
      while (x + w < row.length && row[x + w] === ch) {
        w++
      }
      rects.push({ x, y, w, h: 1, fill })
      x += w
    }
  }
  return Object.freeze(rects.map(r => Object.freeze(r)))
}

/**
 * Compiled 16x16 integer-rect sprite map keyed by canonical icon name.
 */
export const ICON_SPRITES = Object.freeze(
  Object.fromEntries(
    Object.entries(ICON_MATRICES).map(([name, matrix]) => [name, compileSpriteMatrix(matrix)])
  )
)

/** Alias export for convenience */
export const SPRITES = ICON_SPRITES

export const ALL_ICON_NAMES = Object.freeze(Object.values(ICON_NAMES))

export const FALLBACK_SPRITE = compileSpriteMatrix(FALLBACK_MATRIX)

/**
 * Common aliases & extension mappings -> canonical icon names.
 */
export const ICON_ALIASES = Object.freeze({
  'file-explorer': ICON_NAMES.FILE_EXPLORER,
  'media-player': ICON_NAMES.MEDIA_PLAYER,
  'start-logo': ICON_NAMES.START_LOGO,
  'pixelos-logo': ICON_NAMES.PIXELOS_LOGO,
  'my-computer': ICON_NAMES.COMPUTER,
  my_computer: ICON_NAMES.COMPUTER,
  recycle_bin: ICON_NAMES.TRASH,
  'recycle-bin': ICON_NAMES.TRASH,
  recycle_bin_full: ICON_NAMES.TRASH_FULL,
  folder_closed: ICON_NAMES.FOLDER,
  document: ICON_NAMES.FILE_TEXT,
  file: ICON_NAMES.FILE_TEXT,
  image: ICON_NAMES.FILE_IMAGE,
  picture: ICON_NAMES.FILE_IMAGE,
  json: ICON_NAMES.FILE_JSON,
  code: ICON_NAMES.FILE_CODE,
  txt: ICON_NAMES.FILE_TEXT,
  md: ICON_NAMES.FILE_TEXT,
  log: ICON_NAMES.FILE_TEXT,
  png: ICON_NAMES.FILE_IMAGE,
  jpg: ICON_NAMES.FILE_IMAGE,
  jpeg: ICON_NAMES.FILE_IMAGE,
  bmp: ICON_NAMES.FILE_IMAGE,
  gif: ICON_NAMES.FILE_IMAGE,
  js: ICON_NAMES.FILE_CODE,
  jsx: ICON_NAMES.FILE_CODE,
  ts: ICON_NAMES.FILE_CODE,
  tsx: ICON_NAMES.FILE_CODE,
  css: ICON_NAMES.FILE_CODE,
  html: ICON_NAMES.FILE_CODE,
  sys: ICON_NAMES.FILE_CODE,
  bat: ICON_NAMES.FILE_CODE,
  speaker: ICON_NAMES.SOUND_ON,
  volume: ICON_NAMES.SOUND_ON,
  mute: ICON_NAMES.SOUND_OFF,
  users: ICON_NAMES.VISITORS,
  inbox: ICON_NAMES.MAIL,
  message: ICON_NAMES.MAIL,
  leaderboard: ICON_NAMES.TROPHY,
  power: ICON_NAMES.SHUTDOWN,
  reboot: ICON_NAMES.RESTART,
  reload: ICON_NAMES.REFRESH,
  prev: ICON_NAMES.BACK,
  next: ICON_NAMES.FORWARD,
  find: ICON_NAMES.SEARCH,
  ok: ICON_NAMES.CHECK,
  success: ICON_NAMES.CHECK,
})

/**
 * Resolves an icon name, appId, or alias to a canonical icon key.
 */
export function resolveIconName(name) {
  if (!name || typeof name !== 'string') return null
  const trimmed = name.trim().toLowerCase()
  if (ICON_SPRITES[trimmed]) return trimmed
  const underscored = trimmed.replace(/[\s-]+/g, '_')
  if (ICON_SPRITES[underscored]) return underscored
  if (APP_ICON_MAP[underscored]) return APP_ICON_MAP[underscored]
  if (ICON_ALIASES[trimmed]) return ICON_ALIASES[trimmed]
  if (ICON_ALIASES[underscored]) return ICON_ALIASES[underscored]
  return null
}

/**
 * Returns the canonical icon name for a VFS node by type/extension/name.
 */
export function getFileIconName(filename = '', type = 'file', isOpen = false, hasItems = false) {
  const lowerName = String(filename).toLowerCase()
  if (type === 'root' || lowerName === 'my computer') return ICON_NAMES.COMPUTER
  if (lowerName.includes('recycle') || lowerName.includes('trash')) {
    return hasItems ? ICON_NAMES.TRASH_FULL : ICON_NAMES.TRASH
  }
  if (lowerName === 'network') return ICON_NAMES.NETWORK
  if (type === 'drive') return ICON_NAMES.DRIVE
  if (type === 'folder') return isOpen ? ICON_NAMES.FOLDER_OPEN : ICON_NAMES.FOLDER

  const ext = lowerName.includes('.') ? lowerName.split('.').pop() : ''
  if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'].includes(ext)) return ICON_NAMES.FILE_IMAGE
  if (ext === 'json') return ICON_NAMES.FILE_JSON
  if (['js', 'jsx', 'ts', 'tsx', 'css', 'html', 'py', 'sh', 'bat', 'sys'].includes(ext)) {
    return ICON_NAMES.FILE_CODE
  }
  return ICON_NAMES.FILE_TEXT
}
