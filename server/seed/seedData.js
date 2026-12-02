import zlib from 'zlib'

/**
 * Minimal pure-Node PNG encoder to create a crisp 16x16 pixel-art PNG data URL
 * so Paint.jsx and FileExplorer can open genuine sample PNG files from MongoDB.
 */
function crc32(buf) {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i]
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function makePixelArtPngDataUrl(width, height, drawPixel) {
  const rawRows = []
  for (let y = 0; y < height; y += 1) {
    const row = Buffer.alloc(1 + width * 4)
    row[0] = 0 // filter type 0
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a = 255] = drawPixel(x, y, width, height)
      const offset = 1 + x * 4
      row[offset] = r
      row[offset + 1] = g
      row[offset + 2] = b
      row[offset + 3] = a
    }
    rawRows.push(row)
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const idat = zlib.deflateSync(Buffer.concat(rawRows))
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const pngBuffer = Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
  return `data:image/png;base64,${pngBuffer.toString('base64')}`
}

export const SAMPLE_RETRO_LOGO_PNG = makePixelArtPngDataUrl(16, 16, (x, y) => {
  // Retro 4-pane PixelOS 98 window flag on teal background
  if (x === 0 || y === 0 || x === 15 || y === 15) return [0, 0, 0, 255]
  if (x >= 2 && x <= 7 && y >= 2 && y <= 7) return [216, 40, 0, 255] // NES Red
  if (x >= 8 && x <= 13 && y >= 2 && y <= 7) return [0, 168, 0, 255] // NES Green
  if (x >= 2 && x <= 7 && y >= 8 && y <= 13) return [0, 88, 248, 255] // NES Blue
  if (x >= 8 && x <= 13 && y >= 8 && y <= 13) return [248, 248, 120, 255] // NES Yellow
  return [0, 128, 128, 255]
})

export const SAMPLE_SCREENSHOT_PNG = makePixelArtPngDataUrl(24, 16, (x, y, w, h) => {
  // Mini retro desktop screenshot: sky gradient + taskbar + window
  if (y >= h - 3) return [192, 192, 192, 255] // taskbar
  if (x >= 4 && x <= 18 && y >= 2 && y <= 10) {
    if (y === 2) return [0, 0, 128, 255] // window titlebar
    if (x === 4 || x === 18 || y === 10) return [0, 0, 0, 255]
    return [255, 255, 255, 255]
  }
  return [0, 128, 128, 255]
})

export const SEED_PORTFOLIO_PROFILE = {
  slug: 'main',
  owner: {
    name: 'John Doe',
    title: 'Full Stack Developer • BTech CSE • 2025',
    semester: 'BTech CSE • Final Year (2025)',
    bio:
      "Welcome to my digital portfolio! I'm a passionate developer who loves building elegant solutions to complex problems. This entire portfolio is built as a retro Windows 98-inspired MERN OS — complete with MongoDB persistence, Socket.IO telemetry, a real virtual filesystem, and hand-crafted pixel UI.",
    avatarIcon: 'portfolio',
    stats: [
      { label: 'Projects', value: '15+' },
      { label: 'Tech Stack', value: '8+' },
      { label: 'Coding', value: '3yr' },
      { label: 'Passion', value: '100%' },
    ],
    links: {
      email: 'john.doe@example.com',
      github: 'https://github.com/johndoe',
      linkedin: 'https://linkedin.com/in/johndoe',
      website: 'https://johndoe.dev',
      twitter: 'https://twitter.com/johndoe_dev',
    },
  },
  projects: [
    {
      title: 'PixelOS 98',
      desc: 'A retro-styled MERN desktop OS simulation with draggable windows, MongoDB VFS, live Socket.IO telemetry, MS Paint, Terminal, and Minesweeper.',
      tech: ['MongoDB', 'Express', 'React', 'Node.js', 'Socket.IO', 'Tailwind'],
      status: 'Live',
      year: '2025',
      color: '#000080',
      icon: 'computer',
      repoUrl: 'https://github.com/johndoe/pixelos-98',
      liveUrl: 'https://pixelos98.dev',
    },
    {
      title: 'ChatApp',
      desc: 'Real-time messaging application with rooms, direct messages, typing indicators, and emoji reactions.',
      tech: ['React', 'Socket.io', 'MongoDB', 'Express'],
      status: 'Completed',
      year: '2024',
      color: '#006400',
      icon: 'mail',
      repoUrl: 'https://github.com/johndoe/chatapp',
      liveUrl: '',
    },
    {
      title: 'E-Commerce',
      desc: 'Full-stack online store with cart, payments, inventory management, and an analytics admin dashboard.',
      tech: ['React', 'Node.js', 'PostgreSQL', 'Stripe'],
      status: 'Completed',
      year: '2024',
      color: '#800000',
      icon: 'file_json',
      repoUrl: 'https://github.com/johndoe/ecommerce-fullstack',
      liveUrl: '',
    },
    {
      title: 'ML Dashboard',
      desc: 'Machine learning model training interface with real-time loss metrics, confusion matrices, and dataset inspection.',
      tech: ['Python', 'TensorFlow', 'FastAPI', 'React'],
      status: 'In Progress',
      year: '2024',
      color: '#4B0082',
      icon: 'terminal',
      repoUrl: 'https://github.com/johndoe/ml-dashboard',
      liveUrl: '',
    },
  ],
  skills: [
    {
      category: 'Frontend',
      items: [
        { name: 'React', level: 95 },
        { name: 'HTML/CSS', level: 90 },
        { name: 'Tailwind', level: 88 },
        { name: 'TypeScript', level: 78 },
      ],
    },
    {
      category: 'Backend',
      items: [
        { name: 'Node.js', level: 85 },
        { name: 'Express', level: 84 },
        { name: 'Python', level: 78 },
        { name: 'FastAPI', level: 70 },
      ],
    },
    {
      category: 'Database',
      items: [
        { name: 'MongoDB', level: 86 },
        { name: 'PostgreSQL', level: 74 },
        { name: 'MySQL', level: 70 },
        { name: 'Redis', level: 60 },
      ],
    },
    {
      category: 'Tools',
      items: [
        { name: 'Git', level: 92 },
        { name: 'Docker', level: 70 },
        { name: 'Figma', level: 72 },
        { name: 'AWS', level: 60 },
      ],
    },
  ],
}

export const SEED_OS_SETTINGS = {
  profileKey: 'default',
  wallpaperId: 'city',
  theme: 'win98-classic',
  crtScanlines: false,
  animations: true,
  soundEnabled: true,
  soundScheme: {
    startup: 'chime.wav',
    shutdown: 'chime.wav',
    click: 'click.wav',
    error: 'beep.wav',
    notify: 'tada.wav',
    minimize: 'click.wav',
  },
  skipBoot: false,
  desktopIconSize: 'medium',
}

export const SEED_HIGH_SCORES = [
  {
    game: 'minesweeper',
    playerName: 'Ada',
    difficulty: 'beginner',
    timeSeconds: 18,
    rows: 9,
    cols: 9,
    mines: 10,
  },
  {
    game: 'minesweeper',
    playerName: 'Linus',
    difficulty: 'beginner',
    timeSeconds: 27,
    rows: 9,
    cols: 9,
    mines: 10,
  },
  {
    game: 'minesweeper',
    playerName: 'Grace',
    difficulty: 'beginner',
    timeSeconds: 42,
    rows: 9,
    cols: 9,
    mines: 10,
  },
  {
    game: 'minesweeper',
    playerName: 'Alan',
    difficulty: 'intermediate',
    timeSeconds: 68,
    rows: 16,
    cols: 16,
    mines: 40,
  },
]

export const SEED_MESSAGES = [
  {
    senderName: 'PixelOS Setup',
    senderEmail: 'system@pixelos98.local',
    subject: 'Welcome to PixelOS 98 MERN Edition!',
    body: 'Your Express + MongoDB + Socket.IO backend is live. Files created in File Explorer, Notepad, Paint, or Terminal persist across reloads.',
    channel: 'contact',
    isRead: false,
    visitorTag: 'System',
  },
  {
    senderName: 'RetroFan98',
    senderEmail: 'retro@example.com',
    subject: 'Guestbook Signature',
    body: 'Love the authentic Win98 bevels and the Web Audio chiptune synth! Greetings from 1998.',
    channel: 'guestbook',
    isRead: true,
    visitorTag: 'Guest',
  },
]

export const SEED_VFS_TREE = {
  name: 'My Computer',
  type: 'root',
  path: '/',
  icon: 'computer',
  isSystem: true,
  children: [
    {
      name: 'C: Drive',
      type: 'drive',
      path: '/C:',
      icon: 'drive',
      isSystem: true,
      children: [
        {
          name: 'Documents',
          type: 'folder',
          path: '/C:/Documents',
          icon: 'folder',
          children: [
            {
              name: 'Notes.txt',
              type: 'file',
              path: '/C:/Documents/Notes.txt',
              icon: 'file_text',
              content:
                'PixelOS 98 Developer Notes\n==========================\n- Drag & resize windows from any angle\n- Save notes directly into MongoDB VFS\n- Open .png files in MS Paint with Retro Pixelizer filters\n- Try `sudo hire me` in Terminal!\n',
            },
            {
              name: 'Resume.docx',
              type: 'file',
              path: '/C:/Documents/Resume.docx',
              icon: 'file_text',
              content:
                'JOHN DOE — Full Stack Developer (BTech CSE 2025)\nStack: MongoDB, Express, React, Node.js, Python, Docker\nHighlights: PixelOS 98, Real-Time ChatApp, ML Dashboard\n',
            },
            {
              name: 'Project_Report.pdf',
              type: 'file',
              path: '/C:/Documents/Project_Report.pdf',
              icon: 'file_text',
              content:
                'PixelOS 98 Architecture Report\nMVC MERN Stack with Mongoose persistence, JSON offline fallback, and Socket.IO presence telemetry.\n',
            },
          ],
        },
        {
          name: 'Pictures',
          type: 'folder',
          path: '/C:/Pictures',
          icon: 'folder',
          children: [
            {
              name: 'RetroLogo.png',
              type: 'file',
              path: '/C:/Pictures/RetroLogo.png',
              icon: 'file_image',
              mimeType: 'image/png',
              content: SAMPLE_RETRO_LOGO_PNG,
            },
            {
              name: 'Screenshot.png',
              type: 'file',
              path: '/C:/Pictures/Screenshot.png',
              icon: 'file_image',
              mimeType: 'image/png',
              content: SAMPLE_SCREENSHOT_PNG,
            },
          ],
        },
        {
          name: 'Projects',
          type: 'folder',
          path: '/C:/Projects',
          icon: 'folder',
          children: [
            {
              name: 'PixelOS',
              type: 'folder',
              path: '/C:/Projects/PixelOS',
              icon: 'folder',
              children: [
                {
                  name: 'src',
                  type: 'folder',
                  path: '/C:/Projects/PixelOS/src',
                  icon: 'folder',
                  children: [],
                },
                {
                  name: 'README.md',
                  type: 'file',
                  path: '/C:/Projects/PixelOS/README.md',
                  icon: 'file_text',
                  content:
                    '# PixelOS 98\n\nFull-stack MERN + MVC retro desktop environment.\n\n- Virtual File System persisted in MongoDB\n- Live Socket.IO telemetry & presence\n- Retro-Pixelizer 16x16 pixel-art icons\n',
                },
                {
                  name: 'package.json',
                  type: 'file',
                  path: '/C:/Projects/PixelOS/package.json',
                  icon: 'file_json',
                  content: JSON.stringify(
                    {
                      name: 'pixelos-98',
                      version: '2.0.0',
                      stack: ['mongodb', 'express', 'react', 'node', 'socket.io'],
                    },
                    null,
                    2
                  ),
                },
                {
                  name: 'vite.config.js',
                  type: 'file',
                  path: '/C:/Projects/PixelOS/vite.config.js',
                  icon: 'file_code',
                  content:
                    "import { defineConfig } from 'vite'\nimport react from '@vitejs/plugin-react'\n\nexport default defineConfig({\n  plugins: [react()],\n})\n",
                },
              ],
            },
            {
              name: 'ChatApp',
              type: 'folder',
              path: '/C:/Projects/ChatApp',
              icon: 'folder',
              children: [
                {
                  name: 'README.md',
                  type: 'file',
                  path: '/C:/Projects/ChatApp/README.md',
                  icon: 'file_text',
                  content: '# ChatApp\nReal-time messaging rooms built with React, Socket.IO, and MongoDB.\n',
                },
              ],
            },
          ],
        },
        {
          name: 'README.txt',
          type: 'file',
          path: '/C:/README.txt',
          icon: 'file_text',
          content:
            'Welcome to PixelOS 98 (MERN MVC Edition)!\n\nEverything in /C: is backed by MongoDB (with automatic JSON fallback).\nUse Notepad, Paint, File Explorer, or Terminal to create and edit files.\n',
        },
        {
          name: 'config.json',
          type: 'file',
          path: '/C:/config.json',
          icon: 'file_json',
          content: JSON.stringify(
            {
              os: 'PixelOS 98',
              version: '2.0.0',
              kernel: 'Express + Mongoose + Socket.IO',
              theme: 'win98-classic',
            },
            null,
            2
          ),
        },
        {
          name: 'config.sys',
          type: 'file',
          path: '/C:/config.sys',
          icon: 'file_code',
          content: 'FILES=40\nBUFFERS=20\nDEVICE=C:\\PIXELOS\\HIMEM.SYS\nDOS=HIGH,UMB\n',
        },
        {
          name: 'autoexec.bat',
          type: 'file',
          path: '/C:/autoexec.bat',
          icon: 'file_code',
          content:
            '@ECHO OFF\nPROMPT $P$G\nSET PATH=C:\\PIXELOS;C:\\BIN\nECHO PixelOS 98 MERN Kernel Initialized.\n',
        },
      ],
    },
    {
      name: 'D: Downloads',
      type: 'drive',
      path: '/D:',
      icon: 'drive',
      isSystem: true,
      children: [
        {
          name: 'react-18.zip',
          type: 'file',
          path: '/D:/react-18.zip',
          icon: 'file_code',
          content: 'PixelOS Package Archive: react@18.2.0 bundle manifest\n',
        },
        {
          name: 'tailwindcss.zip',
          type: 'file',
          path: '/D:/tailwindcss.zip',
          icon: 'file_code',
          content: 'PixelOS Package Archive: tailwindcss@3.4.1 bundle manifest\n',
        },
      ],
    },
    {
      name: 'Network',
      type: 'drive',
      path: '/Network',
      icon: 'network',
      isSystem: true,
      children: [
        {
          name: 'SharedDocs',
          type: 'folder',
          path: '/Network/SharedDocs',
          icon: 'folder',
          children: [
            {
              name: 'GuestNote.txt',
              type: 'file',
              path: '/Network/SharedDocs/GuestNote.txt',
              icon: 'file_text',
              content: 'Shared network directory — drop collaborative notes here.\n',
            },
          ],
        },
      ],
    },
    {
      name: 'Recycle Bin',
      type: 'drive',
      path: '/Recycle Bin',
      icon: 'trash',
      isSystem: true,
      children: [],
    },
  ],
}
