// Unified wallpaper registry (5 pixel-art PNG scenes + 6 classic Win98 solid colors)

export const DEFAULT_WALLPAPER_ID = 'city'

export const IMAGE_WALLPAPERS = [
  {
    id: 'city',
    kind: 'image',
    label: 'Neon City',
    src: '/wallpaper_city.png',
    color: '#0a1026',
    accent: '#00ffe7',
    iconName: 'file_image',
  },
  {
    id: 'alley',
    kind: 'image',
    label: 'Neon Alley',
    src: '/wallpaper_alley.png',
    color: '#1a0818',
    accent: '#ff2d9b',
    iconName: 'file_image',
  },
  {
    id: 'rooftop',
    kind: 'image',
    label: 'Rooftop Sky',
    src: '/wallpaper_rooftop.png',
    color: '#140c28',
    accent: '#bf5fff',
    iconName: 'file_image',
  },
  {
    id: 'subway',
    kind: 'image',
    label: 'Neon Subway',
    src: '/wallpaper_subway.png',
    color: '#061a18',
    accent: '#00ff9f',
    iconName: 'file_image',
  },
  {
    id: 'forest',
    kind: 'image',
    label: 'Neon Forest',
    src: '/wallpaper_forest.png',
    color: '#0e0720',
    accent: '#7b00ff',
    iconName: 'file_image',
  },
]

export const SOLID_WALLPAPERS = [
  {
    id: 'teal',
    kind: 'solid',
    label: 'Win98 Teal',
    src: null,
    color: '#008080',
    accent: '#00ffff',
    iconName: 'settings',
  },
  {
    id: 'navy',
    kind: 'solid',
    label: 'Classic Navy',
    src: null,
    color: '#000080',
    accent: '#1084d0',
    iconName: 'settings',
  },
  {
    id: 'wine',
    kind: 'solid',
    label: 'Bordeaux Wine',
    src: null,
    color: '#800000',
    accent: '#ff6666',
    iconName: 'settings',
  },
  {
    id: 'pine',
    kind: 'solid',
    label: 'Forest Green',
    src: null,
    color: '#006400',
    accent: '#00ff88',
    aliases: ['forest-solid', 'green'],
    iconName: 'settings',
  },
  {
    id: 'purple',
    kind: 'solid',
    label: 'Royal Indigo',
    src: null,
    color: '#4B0082',
    accent: '#bf5fff',
    iconName: 'settings',
  },
  {
    id: 'black',
    kind: 'solid',
    label: 'Pitch Black',
    src: null,
    color: '#000000',
    accent: '#00eaff',
    iconName: 'settings',
  },
]

export const WALLPAPERS = [...IMAGE_WALLPAPERS, ...SOLID_WALLPAPERS]

export function getWallpaperById(idOrColor) {
  if (!idOrColor) return IMAGE_WALLPAPERS[0]
  const normalized = String(idOrColor).trim().toLowerCase()
  return (
    WALLPAPERS.find(
      (w) =>
        w.id.toLowerCase() === normalized ||
        (w.color && w.color.toLowerCase() === normalized) ||
        (w.aliases && w.aliases.includes(normalized))
    ) || IMAGE_WALLPAPERS[0]
  )
}

export function getWallpaperStyle(wallpaperOrId) {
  const wp = typeof wallpaperOrId === 'string' ? getWallpaperById(wallpaperOrId) : wallpaperOrId || IMAGE_WALLPAPERS[0]
  if (wp.kind === 'image' && wp.src) {
    return {
      backgroundColor: wp.color || '#0a1026',
      backgroundImage: `url(${wp.src})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    }
  }
  return {
    backgroundColor: wp.color || '#008080',
    backgroundImage:
      'repeating-linear-gradient(0deg, transparent, transparent 8px, rgba(0,0,0,0.05) 8px, rgba(0,0,0,0.05) 9px), repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(0,0,0,0.05) 8px, rgba(0,0,0,0.05) 9px)',
    backgroundSize: 'auto',
  }
}
