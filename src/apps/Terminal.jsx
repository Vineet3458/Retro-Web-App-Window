// Interactive terminal — commands are just a plain object, easy to extend
import React, { useState, useRef, useEffect } from 'react'

// Add new commands here. Each is a function(args) => string
const COMMANDS = {
  help: () => `
Available commands:
  help          show this list
  about         about PixelOS
  neofetch      system info
  ls            list files
  pwd           working directory
  whoami        current user
  date          current date & time
  echo [text]   print text
  cat [file]    read a file
  clear         clear screen
  skills        developer skills
  projects      project list
  contact       contact info
  joke          random dev joke
  matrix        you know what this does
`,

  about: () => `
  ██████╗ ██╗██╗  ██╗███████╗██╗      ██████╗ ███████╗
  ██╔══██╗██║╚██╗██╔╝██╔════╝██║     ██╔═══██╗██╔════╝
  ██████╔╝██║ ╚███╔╝ █████╗  ██║     ██║   ██║███████╗
  ██╔═══╝ ██║ ██╔██╗ ██╔══╝  ██║     ██║   ██║╚════██║
  ██║     ██║██╔╝ ██╗███████╗███████╗╚██████╔╝███████║
  ╚═╝     ╚═╝╚═╝  ╚═╝╚══════╝╚══════╝ ╚═════╝ ╚══════╝

  PixelOS 98 — v1.0.0
  A retro-styled desktop OS built with React + Vite.
`,

  neofetch: () => `
  🖥️  PixelOS 98
  ━━━━━━━━━━━━━━━━━━━━━━
  OS:         PixelOS 98 x64
  Host:       ReactMachine 1.0
  Kernel:     Vite 5.1.0
  Shell:      PixelBash 2.0
  Resolution: ${window.innerWidth}x${window.innerHeight}
  WM:         PixelWM (custom React hook)
  Framework:  React 18.2.0
  Styling:    Tailwind CSS 3.4
  Font:       Press Start 2P / VT323
`,

  ls: () => `
  📁 Documents/
  📁 Downloads/
  📁 Pictures/
  📁 Projects/
  📄 README.txt
  📄 config.json
  📄 portfolio.html
`,

  pwd:    ()     => `  /home/pixeluser/Desktop`,
  whoami: ()     => `  pixeluser`,
  date:   ()     => `  ${new Date().toString()}`,
  echo:   (args) => `  ${args.join(' ')}`,

  cat: ([file]) => {
    if (file === 'README.txt')  return `\n  Welcome to PixelOS 98!\n  Built with React + Vite + Tailwind.\n  No external component libraries — everything is from scratch.\n`
    if (file === 'config.json') return `\n  {\n    "os": "PixelOS 98",\n    "version": "1.0.0",\n    "stack": ["React", "Vite", "Tailwind"],\n    "wm": "custom hook"\n  }\n`
    return `  cat: ${file || '(no file)'}: No such file or directory`
  },

  skills: () => `
  💻 Frontend:  React, HTML5, CSS3, Tailwind, TypeScript
  ⚙️  Backend:   Node.js, Express, Django, FastAPI
  🗄️  Database:  MongoDB, PostgreSQL, MySQL
  🛠️  Tools:     Git, Docker, VS Code, Figma
  ☁️  Cloud:     AWS, Firebase, Vercel
`,

  projects: () => `
  🖥️  PixelOS 98       — Retro Desktop OS (you're in it)
  🛒  E-Commerce App   — React + Node.js + PostgreSQL
  💬  Chat App         — Socket.io + MongoDB
  📊  Analytics Board  — D3.js + FastAPI
  🤖  ML Dashboard     — Python + TensorFlow
`,

  contact: () => `
  📧  Email:    pixeldev@example.com
  🐙  GitHub:   github.com/pixeldev
  💼  LinkedIn: linkedin.com/in/pixeldev
  🌐  Website:  pixeldev.io
`,

  joke: () => {
    const jokes = [
      "Why do programmers prefer dark mode?\nBecause light attracts bugs. 🐛",
      "Why do Java developers wear glasses?\nBecause they don't C#. 👓",
      "A SQL query walks into a bar, walks up to two tables...\n'Can I JOIN you?' 🍺",
      "Why did the developer go broke?\nThey used up all their cache. 💸",
      "Debugging: removing the extra 'l' from 'lol'.",
    ]
    return `\n  ${jokes[Math.floor(Math.random() * jokes.length)]}`
  },

  matrix: () => `
  Wake up, Neo...
  The Matrix has you...
  Follow the white rabbit. 🐇

  [Initiating red pill sequence...]
  ████████████████████████████ 100%

  Welcome to the real world. 💊
`,
}

function runCommand(raw) {
  const [rawCmd, ...args] = raw.trim().split(/\s+/)
  if (!rawCmd) return ''
  const cmd = rawCmd.toLowerCase()
  if (cmd === 'clear') return '__CLEAR__'
  if (COMMANDS[cmd]) return COMMANDS[cmd](args)
  return `  '${rawCmd}' is not recognized. Try 'help'.`
}

export default function Terminal() {
  const [history, setHistory] = useState([
    { type: 'output', text: COMMANDS.neofetch() },
    { type: 'output', text: "Type 'help' to see available commands.\n" },
  ])
  const [input, setInput]       = useState('')
  const [cmdHistory, setCmdHistory] = useState([])
  const [cmdIdx, setCmdIdx]     = useState(-1)
  const bottomRef = useRef(null)
  const inputRef  = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history])

  const submit = () => {
    const trimmed = input.trim()
    if (!trimmed) return

    const result = runCommand(trimmed)
    if (result === '__CLEAR__') {
      setHistory([])
    } else {
      setHistory(h => [
        ...h,
        { type: 'prompt', text: trimmed },
        { type: 'output', text: result },
      ])
    }
    setCmdHistory(h => [trimmed, ...h])
    setCmdIdx(-1)
    setInput('')
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') { submit(); return }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const idx = Math.min(cmdIdx + 1, cmdHistory.length - 1)
      setCmdIdx(idx)
      setInput(cmdHistory[idx] ?? '')
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const idx = Math.max(cmdIdx - 1, -1)
      setCmdIdx(idx)
      setInput(idx === -1 ? '' : cmdHistory[idx])
    }
  }

  return (
    <div
      className="h-full flex flex-col crt scanlines"
      style={{ background: '#0a0a0a', color: '#00ff00' }}
      onClick={() => inputRef.current?.focus()}
    >
      <div
        className="flex-1 overflow-auto p-3"
        style={{ fontFamily: "'VT323', monospace", fontSize: 18, lineHeight: 1.4 }}
      >
        {history.map((line, i) => (
          <div key={i}>
            {line.type === 'prompt' && (
              <div>
                <span style={{ color: '#00ff00' }}>pixeluser@PixelOS</span>
                <span style={{ color: '#fff' }}>:</span>
                <span style={{ color: '#4488ff' }}>~$</span>
                <span style={{ color: '#fff' }}> {line.text}</span>
              </div>
            )}
            {line.type === 'output' && (
              <pre style={{ color: '#aaffaa', whiteSpace: 'pre-wrap', margin: 0 }}>
                {line.text}
              </pre>
            )}
          </div>
        ))}

        {/* Live input line */}
        <div className="flex items-center">
          <span style={{ color: '#00ff00' }}>pixeluser@PixelOS</span>
          <span style={{ color: '#fff' }}>:</span>
          <span style={{ color: '#4488ff' }}>~$</span>
          <span style={{ color: '#fff' }}>&nbsp;</span>
          <input
            ref={inputRef}
            className="flex-1 bg-transparent outline-none"
            style={{ color: '#fff', fontFamily: "'VT323', monospace", fontSize: 18, caretColor: '#00ff00' }}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            autoFocus
            spellCheck={false}
          />
        </div>
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
