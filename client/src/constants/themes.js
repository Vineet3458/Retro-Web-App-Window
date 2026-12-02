// Unified OS theme definitions matching index.css [data-theme] tokens & server OsSettings enum

export const THEME_IDS = {
  CLASSIC: 'win98-classic',
  DARK: 'win98-dark',
  HIGH_CONTRAST: 'high-contrast',
}

export const DEFAULT_THEME_ID = THEME_IDS.CLASSIC

export const THEMES = [
  {
    id: THEME_IDS.CLASSIC,
    label: 'Windows 98 Classic',
    description: 'Signature #C0C0C0 beveled chrome & #000080 active title bars',
    swatch: {
      bg: '#008080',
      surface: '#c0c0c0',
      title: '#000080',
      text: '#000000',
      accent: '#1084d0',
    },
  },
  {
    id: THEME_IDS.DARK,
    label: 'PixelOS 98 Dark',
    description: 'Midnight slate bevels with retro CRT cyan accents',
    swatch: {
      bg: '#0b1020',
      surface: '#2b2d38',
      title: '#1e3a8a',
      text: '#e5e7eb',
      accent: '#00eaff',
    },
  },
  {
    id: THEME_IDS.HIGH_CONTRAST,
    label: 'High Contrast 98',
    description: 'Maximum legibility black, white, yellow & terminal green',
    swatch: {
      bg: '#000000',
      surface: '#000000',
      title: '#0000ff',
      text: '#ffffff',
      accent: '#00ff00',
    },
  },
]

export function getThemeById(themeId) {
  return THEMES.find((t) => t.id === themeId) || THEMES[0]
}
