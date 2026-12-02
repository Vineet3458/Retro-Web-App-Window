// apps/MediaPlayer.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { audioEngine, CHIPTUNE_TRACKS } from '../../services/audioEngine'
import PixelIcon from '../components/PixelIcon'

function TransportGlyph({ type }) {
  switch (type) {
    case 'play':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="3" y="2" width="2" height="10" fill="#000000" />
          <rect x="5" y="3" width="2" height="8" fill="#000000" />
          <rect x="7" y="4" width="2" height="6" fill="#000000" />
          <rect x="9" y="5" width="2" height="4" fill="#000000" />
          <rect x="11" y="6" width="1" height="2" fill="#000000" />
        </svg>
      )
    case 'pause':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="3" y="2" width="3" height="10" fill="#000000" />
          <rect x="8" y="2" width="3" height="10" fill="#000000" />
        </svg>
      )
    case 'stop':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="3" y="3" width="8" height="8" fill="#000000" />
        </svg>
      )
    case 'shuffle':
      return (
        <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
          <rect x="1" y="3" width="4" height="2" fill="#000000" />
          <rect x="5" y="5" width="2" height="2" fill="#000000" />
          <rect x="7" y="7" width="2" height="2" fill="#000000" />
          <rect x="9" y="9" width="3" height="2" fill="#000000" />
          <rect x="1" y="9" width="4" height="2" fill="#000000" />
          <rect x="7" y="3" width="5" height="2" fill="#000000" />
          <rect x="11" y="2" width="2" height="4" fill="#000000" />
          <rect x="11" y="8" width="2" height="4" fill="#000000" />
        </svg>
      )
    default:
      return null
  }
}

export default function MediaPlayer() {
  const [playerState, setPlayerState] = useState(() => audioEngine.getState())
  const [vizBars, setVizBars] = useState(() => Array(20).fill(2))
  const progressTrackRef = useRef(null)
  const seekingRef = useRef(false)

  useEffect(() => {
    return audioEngine.subscribe((nextState) => {
      setPlayerState(nextState)
    })
  }, [])

  // Live FFT spectrum animation via audioEngine.getVisualizerBars(20, 64)
  useEffect(() => {
    if (!playerState.playing || playerState.muted) {
      setVizBars(Array(20).fill(2))
      return undefined
    }

    let rafId = null
    let lastTick = 0
    const tick = (now) => {
      if (now - lastTick >= 40) {
        lastTick = now
        setVizBars(audioEngine.getVisualizerBars(20, 64))
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [playerState.playing, playerState.muted])

  const currentTrack = playerState.track || CHIPTUNE_TRACKS[0]

  const handlePrev = useCallback(() => {
    const prevIdx =
      playerState.shuffle
        ? Math.floor(Math.random() * CHIPTUNE_TRACKS.length)
        : (playerState.trackIndex - 1 + CHIPTUNE_TRACKS.length) % CHIPTUNE_TRACKS.length
    audioEngine.setTrack(prevIdx, { autoPlay: playerState.playing })
  }, [playerState.trackIndex, playerState.shuffle, playerState.playing])

  const handleNext = useCallback(() => {
    const nextIdx =
      playerState.shuffle
        ? Math.floor(Math.random() * CHIPTUNE_TRACKS.length)
        : (playerState.trackIndex + 1) % CHIPTUNE_TRACKS.length
    audioEngine.setTrack(nextIdx, { autoPlay: playerState.playing })
  }, [playerState.trackIndex, playerState.shuffle, playerState.playing])

  const handlePlayPause = useCallback(() => {
    if (playerState.playing) {
      audioEngine.pause()
    } else {
      audioEngine.resume()
    }
  }, [playerState.playing])

  const seekFromPointer = useCallback((clientX) => {
    const el = progressTrackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100))
    audioEngine.seek(pct)
  }, [])

  const getBarColor = (height) => {
    if (height >= 50) return '#ff2d78'
    if (height >= 36) return '#ff6b00'
    if (height >= 22) return '#ffee00'
    return '#00ff88'
  }

  return (
    <div
      className="h-full flex flex-col bg-[#c0c0c0] p-2 gap-2"
      style={{ userSelect: 'none' }}
    >
      {/* Top Chassis Header Strip */}
      <div className="pixel-border-out px-2 py-1 flex items-center justify-between bg-[#c0c0c0]">
        <div className="flex items-center gap-1.5">
          <PixelIcon name="media_player" size={16} />
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#000' }}>
            PIXELAMP 98
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="px-1.5 py-0.5 pixel-border-in bg-black"
            style={{
              fontFamily: "'VT323', monospace",
              fontSize: 13,
              color: playerState.playing ? '#00ff88' : '#808080',
            }}
          >
            {playerState.playing ? 'PLAYING' : 'STOPPED'}
          </span>
          <span
            className="px-1.5 py-0.5 pixel-border-in bg-black"
            style={{ fontFamily: "'VT323', monospace", fontSize: 13, color: '#00eaff' }}
          >
            {currentTrack.bpm} BPM
          </span>
        </div>
      </div>

      {/* Black LED Visualizer Panel */}
      <div
        className="relative pixel-border-in flex flex-col justify-between overflow-hidden p-2"
        style={{ height: 118, background: '#000000' }}
      >
        {/* Track Info Row */}
        <div className="flex items-start justify-between gap-2 z-10">
          <div className="min-w-0">
            <div
              className="truncate"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#00ff88' }}
            >
              {currentTrack.title}
            </div>
            <div style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: '#00eaff' }}>
              {currentTrack.artist} • {currentTrack.genre} • {String(currentTrack.leadWave || 'square').toUpperCase()}
            </div>
          </div>
          <div
            className="flex-shrink-0 text-right"
            style={{ fontFamily: "'VT323', monospace", fontSize: 18, color: '#ffee00', lineHeight: 1 }}
          >
            {playerState.elapsedLabel} / {playerState.durationLabel}
          </div>
        </div>

        {/* 20-Band Real FFT Spectrum Bars */}
        <div className="flex items-end justify-center gap-1 h-[68px] w-full pt-1">
          {vizBars.map((barHeight, i) => {
            const clampedH = Math.max(2, Math.min(64, barHeight))
            const activeColor = getBarColor(clampedH)
            return (
              <div
                key={i}
                className="flex-1 max-w-[14px] h-full flex items-end"
                style={{ background: '#0b0f0c', border: '1px solid #162219' }}
              >
                <div
                  style={{
                    width: '100%',
                    height: clampedH,
                    background: `repeating-linear-gradient(0deg, ${activeColor} 0px, ${activeColor} 3px, #000000 3px, #000000 4px)`,
                    transition: playerState.playing ? 'height 40ms linear' : 'height 180ms ease-out',
                  }}
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* Seekable Progress Bar */}
      <div className="pixel-border-out p-1.5 bg-[#c0c0c0]">
        <div
          ref={progressTrackRef}
          className="pixel-progress cursor-pointer"
          style={{ height: 16 }}
          onMouseDown={(e) => {
            seekingRef.current = true
            seekFromPointer(e.clientX)
            const onMove = (ev) => {
              if (seekingRef.current) seekFromPointer(ev.clientX)
            }
            const onUp = () => {
              seekingRef.current = false
              window.removeEventListener('mousemove', onMove)
              window.removeEventListener('mouseup', onUp)
            }
            window.addEventListener('mousemove', onMove)
            window.addEventListener('mouseup', onUp)
          }}
          title="Click or drag to seek"
        >
          <div
            className="pixel-progress-bar"
            style={{ width: `${playerState.progress || 0}%`, transition: 'none' }}
          />
        </div>
      </div>

      {/* Transport & Volume Controls */}
      <div className="pixel-border-out p-2 bg-[#c0c0c0] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={`pixel-btn ${playerState.shuffle ? 'pressed' : ''}`}
            onClick={() => audioEngine.setShuffle(!playerState.shuffle)}
            title="Shuffle"
            style={{ width: 28, height: 26, padding: 0 }}
          >
            <TransportGlyph type="shuffle" />
          </button>
          <button
            type="button"
            className="pixel-btn"
            onClick={handlePrev}
            title="Previous Track"
            style={{ width: 28, height: 26, padding: 0 }}
          >
            <PixelIcon name="back" size={14} />
          </button>
          <button
            type="button"
            className={`pixel-btn ${playerState.playing ? 'pressed' : ''}`}
            onClick={handlePlayPause}
            title={playerState.playing ? 'Pause' : 'Play'}
            style={{ width: 34, height: 26, padding: 0 }}
          >
            <TransportGlyph type={playerState.playing ? 'pause' : 'play'} />
          </button>
          <button
            type="button"
            className="pixel-btn"
            onClick={() => audioEngine.stop()}
            title="Stop"
            style={{ width: 28, height: 26, padding: 0 }}
          >
            <TransportGlyph type="stop" />
          </button>
          <button
            type="button"
            className="pixel-btn"
            onClick={handleNext}
            title="Next Track"
            style={{ width: 28, height: 26, padding: 0 }}
          >
            <PixelIcon name="forward" size={14} />
          </button>
          <button
            type="button"
            className={`pixel-btn ${playerState.repeat ? 'pressed' : ''}`}
            onClick={() => audioEngine.setRepeat(!playerState.repeat)}
            title="Repeat Track"
            style={{ width: 28, height: 26, padding: 0 }}
          >
            <PixelIcon name="refresh" size={14} />
          </button>
        </div>

        {/* Volume & Mute */}
        <div className="flex items-center gap-1.5 flex-1 min-w-[140px]">
          <button
            type="button"
            className={`pixel-btn ${playerState.muted ? 'pressed' : ''}`}
            onClick={() => audioEngine.setMuted(!playerState.muted)}
            title={playerState.muted ? 'Unmute' : 'Mute'}
            style={{ width: 26, height: 26, padding: 0 }}
          >
            <PixelIcon
              name={playerState.muted || playerState.volume === 0 ? 'sound_off' : 'sound_on'}
              size={14}
            />
          </button>
          <input
            type="range"
            min="0"
            max="100"
            value={playerState.volume}
            onChange={(e) => audioEngine.setVolume(Number(e.target.value))}
            className="flex-1 cursor-pointer"
            title={`Volume: ${playerState.volume}%`}
          />
          <span
            className="pixel-border-in bg-black px-1 text-right"
            style={{
              fontFamily: "'VT323', monospace",
              fontSize: 15,
              color: playerState.muted ? '#ff2d78' : '#00ff88',
              minWidth: 38,
            }}
          >
            {playerState.muted ? 'MUTE' : `${playerState.volume}%`}
          </span>
        </div>
      </div>

      {/* Win98 Playlist */}
      <div className="flex-1 overflow-auto pixel-border-in bg-white">
        {CHIPTUNE_TRACKS.map((t, i) => {
          const isCurrent = i === playerState.trackIndex
          return (
            <div
              key={t.id}
              className="flex items-center gap-2 px-2 cursor-pointer"
              style={{
                height: 26,
                background: isCurrent ? '#000080' : i % 2 === 0 ? '#ffffff' : '#f3f3f3',
                color: isCurrent ? '#ffffff' : '#000000',
                borderBottom: '1px solid #dfdfdf',
              }}
              onClick={() => audioEngine.setTrack(i, { autoPlay: playerState.playing })}
              onDoubleClick={() => audioEngine.playTrack(i)}
            >
              <span
                style={{
                  fontFamily: "'Press Start 2P', monospace",
                  fontSize: 7,
                  minWidth: 20,
                  color: isCurrent && playerState.playing ? '#00ff88' : 'inherit',
                }}
              >
                {isCurrent && playerState.playing ? '>' : `${i + 1}.`}
              </span>
              <span
                className="truncate flex-1"
                style={{ fontFamily: "'VT323', monospace", fontSize: 16 }}
              >
                {t.title} — {t.artist}
              </span>
              <span
                className="opacity-75 hidden sm:inline"
                style={{ fontFamily: "'VT323', monospace", fontSize: 14 }}
              >
                {t.bpm}bpm
              </span>
              <span style={{ fontFamily: "'VT323', monospace", fontSize: 15 }}>
                {t.duration}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
