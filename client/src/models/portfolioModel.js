// Portfolio, message, and OS settings domain models & safe fallbacks
import { DEFAULT_WALLPAPER_ID } from '../constants/wallpapers'
import { DEFAULT_THEME_ID } from '../constants/themes'

export const DEFAULT_OS_SETTINGS = {
  profileKey: 'default',
  wallpaperId: DEFAULT_WALLPAPER_ID,
  theme: DEFAULT_THEME_ID,
  crtScanlines: true,
  animations: true,
  soundEnabled: true,
  soundVolume: 0.65,
  soundScheme: {
    startup: 'win98',
    click: 'pixel',
    error: 'chord',
    notify: 'ding',
    minimize: 'swoosh',
  },
  skipBoot: false,
  desktopIconSize: 'normal',
}

export const DEFAULT_PORTFOLIO_PROFILE = {
  slug: 'main',
  owner: {
    name: 'Alex Pixel',
    title: 'Full-Stack MERN & Systems Developer',
    semester: 'BTech 7th Semester Capstone',
    bio: 'Building nostalgic desktop interfaces powered by modern Node.js, MongoDB, Express, React, and real-time Socket.IO.',
    avatarIcon: 'portfolio',
    stats: [
      { label: 'Projects', value: '12+' },
      { label: 'Stack', value: 'MERN + WS' },
      { label: 'OS Version', value: '98.2' },
    ],
    links: {
      email: 'alex@pixelos98.dev',
      github: 'https://github.com/pixelos98',
      linkedin: 'https://linkedin.com/in/pixelos98',
      website: 'https://pixelos98.dev',
      twitter: '',
    },
  },
  projects: [
    {
      title: 'PixelOS 98 Desktop',
      desc: 'Full-stack MERN + MVC retro operating system with real-time Socket.IO VFS, Web Audio chiptune synth, and multi-window desktop shell.',
      tech: ['React 18', 'Express', 'MongoDB', 'Socket.IO', 'Web Audio'],
      status: 'LIVE',
      year: '2025',
      color: '#000080',
      icon: 'pixelos_logo',
      repoUrl: 'https://github.com/pixelos98/pixelos98',
      liveUrl: '',
    },
    {
      title: 'Retro-Pixelizer Engine',
      desc: 'Client-side HTML5 canvas pixelation, Floyd-Steinberg dithering, and CGA/NES/GameBoy palette quantization tool.',
      tech: ['HTML5 Canvas', 'JavaScript', 'Tailwind'],
      status: 'SHIPPED',
      year: '2025',
      color: '#008080',
      icon: 'paint',
      repoUrl: 'https://github.com/pixelos98/retro-pixelizer',
      liveUrl: 'https://retro-pixelizer.vercel.app/',
    },
  ],
  skills: [
    {
      category: 'Frontend & UI',
      items: [
        { name: 'React 18', level: 92 },
        { name: 'Tailwind CSS', level: 90 },
        { name: 'HTML5 Canvas & Web Audio', level: 85 },
      ],
    },
    {
      category: 'Backend & Realtime',
      items: [
        { name: 'Node.js / Express', level: 90 },
        { name: 'MongoDB / Mongoose', level: 88 },
        { name: 'Socket.IO', level: 86 },
      ],
    },
  ],
}

export function normalizeOsSettings(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_OS_SETTINGS }
  return {
    ...DEFAULT_OS_SETTINGS,
    ...raw,
    soundScheme: {
      ...DEFAULT_OS_SETTINGS.soundScheme,
      ...(raw.soundScheme || {}),
    },
  }
}

export function normalizePortfolioProfile(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PORTFOLIO_PROFILE }
  return {
    ...DEFAULT_PORTFOLIO_PROFILE,
    ...raw,
    owner: {
      ...DEFAULT_PORTFOLIO_PROFILE.owner,
      ...(raw.owner || {}),
      links: {
        ...DEFAULT_PORTFOLIO_PROFILE.owner.links,
        ...(raw.owner?.links || {}),
      },
      stats: Array.isArray(raw.owner?.stats) ? raw.owner.stats : DEFAULT_PORTFOLIO_PROFILE.owner.stats,
    },
    projects: Array.isArray(raw.projects) ? raw.projects : DEFAULT_PORTFOLIO_PROFILE.projects,
    skills: Array.isArray(raw.skills) ? raw.skills : DEFAULT_PORTFOLIO_PROFILE.skills,
  }
}

export function normalizeMessage(raw) {
  if (!raw) return null
  return {
    id: String(raw._id || raw.id || ''),
    senderName: raw.senderName || 'Anonymous',
    senderEmail: raw.senderEmail || '',
    subject: raw.subject || '(No Subject)',
    body: raw.body || '',
    channel: raw.channel === 'contact' ? 'contact' : 'guestbook',
    isRead: Boolean(raw.isRead),
    visitorTag: raw.visitorTag || '',
    createdAt: raw.createdAt || new Date().toISOString(),
  }
}
