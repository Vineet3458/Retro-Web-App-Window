// Real Web Audio API 8-bit chiptune step sequencer, FFT AnalyserNode, and Win98 UI SFX

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(seconds))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

// 6 authentic chiptune step-sequencer patterns (MIDI notes; 0 = rest)
const RAW_TRACKS = [
  {
    id: 'pixel-dreams',
    title: 'Pixel Dreams',
    artist: 'RetroWave',
    genre: '8-Bit',
    bpm: 128,
    loops: 4,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      72, 0, 76, 0, 79, 0, 76, 0, 84, 0, 79, 0, 76, 74, 72, 0,
      74, 0, 77, 0, 81, 0, 77, 0, 83, 0, 79, 0, 76, 0, 74, 0,
    ],
    bass: [
      48, 0, 48, 48, 55, 0, 48, 0, 53, 0, 53, 53, 48, 0, 55, 0,
      50, 0, 50, 50, 57, 0, 50, 0, 55, 0, 55, 55, 43, 0, 47, 0,
    ],
    drums: [
      'k', 0, 'h', 0, 's', 0, 'h', 0, 'k', 'k', 'h', 0, 's', 0, 'h', 'h',
      'k', 0, 'h', 0, 's', 0, 'h', 0, 'k', 0, 's', 'h', 's', 's', 'h', 0,
    ],
  },
  {
    id: 'neon-city',
    title: 'Neon City',
    artist: 'CyberChip',
    genre: 'Chiptune',
    bpm: 140,
    loops: 4,
    leadWave: 'sawtooth',
    bassWave: 'square',
    lead: [
      69, 0, 72, 76, 0, 74, 72, 0, 69, 0, 67, 69, 72, 0, 76, 0,
      79, 0, 76, 74, 0, 72, 69, 0, 67, 69, 71, 72, 74, 0, 76, 0,
    ],
    bass: [
      45, 45, 57, 45, 45, 57, 45, 57, 43, 43, 55, 43, 43, 55, 43, 55,
      41, 41, 53, 41, 41, 53, 41, 53, 40, 40, 52, 40, 43, 45, 47, 48,
    ],
    drums: [
      'k', 'h', 'h', 'h', 's', 'h', 'k', 'h', 'k', 'h', 'h', 'h', 's', 'h', 's', 'h',
      'k', 'h', 'k', 'h', 's', 'h', 'k', 'h', 'k', 'k', 's', 'h', 's', 's', 's', 'h',
    ],
  },
  {
    id: 'boot-screen',
    title: 'Boot Screen',
    artist: 'OSTheme',
    genre: 'System',
    bpm: 96,
    loops: 2,
    leadWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      60, 0, 64, 0, 67, 0, 72, 0, 76, 0, 72, 0, 67, 64, 60, 0,
      65, 0, 69, 0, 72, 0, 77, 0, 79, 0, 76, 0, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 0, 0, 52, 0, 0, 0, 55, 0, 0, 0, 48, 0, 0, 0,
      53, 0, 0, 0, 55, 0, 0, 0, 48, 0, 55, 0, 48, 0, 0, 0,
    ],
    drums: [
      'k', 0, 0, 0, 'h', 0, 0, 0, 's', 0, 0, 0, 'h', 0, 0, 0,
      'k', 0, 0, 0, 'h', 0, 0, 0, 's', 0, 'h', 0, 'k', 0, 0, 0,
    ],
  },
  {
    id: 'loading-zone',
    title: 'Loading Zone',
    artist: 'PixelBeat',
    genre: '8-Bit',
    bpm: 112,
    loops: 4,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      64, 67, 71, 76, 71, 67, 64, 0, 62, 66, 69, 74, 69, 66, 62, 0,
      60, 64, 67, 72, 67, 64, 60, 0, 59, 62, 66, 71, 74, 71, 67, 0,
    ],
    bass: [
      40, 0, 52, 0, 40, 0, 52, 0, 38, 0, 50, 0, 38, 0, 50, 0,
      36, 0, 48, 0, 36, 0, 48, 0, 35, 0, 47, 0, 38, 0, 43, 0,
    ],
    drums: [
      'k', 0, 'h', 'h', 's', 0, 'h', 0, 'k', 0, 'h', 'h', 's', 0, 'h', 's',
      'k', 0, 'h', 'h', 's', 0, 'h', 0, 'k', 'k', 's', 0, 's', 'h', 's', 0,
    ],
  },
  {
    id: 'game-over',
    title: 'Game Over',
    artist: 'ArcadeSound',
    genre: 'Game',
    bpm: 88,
    loops: 2,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      72, 0, 71, 0, 69, 0, 67, 0, 65, 64, 62, 0, 60, 0, 0, 0,
      67, 0, 65, 0, 64, 0, 62, 0, 60, 0, 55, 0, 48, 0, 0, 0,
    ],
    bass: [
      48, 0, 47, 0, 45, 0, 43, 0, 41, 0, 38, 0, 36, 0, 0, 0,
      43, 0, 41, 0, 40, 0, 38, 0, 36, 0, 31, 0, 36, 0, 0, 0,
    ],
    drums: [
      'k', 0, 0, 0, 's', 0, 0, 0, 'k', 0, 's', 0, 'k', 0, 0, 0,
      'k', 0, 0, 0, 's', 0, 0, 0, 's', 0, 's', 0, 'k', 0, 0, 0,
    ],
  },
  {
    id: 'high-score',
    title: 'High Score',
    artist: 'ArcadeSound',
    genre: 'Game',
    bpm: 156,
    loops: 4,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: [
      72, 76, 79, 84, 79, 84, 88, 0, 84, 81, 79, 76, 79, 84, 88, 0,
      74, 77, 81, 86, 81, 86, 89, 0, 88, 84, 79, 76, 84, 0, 88, 0,
    ],
    bass: [
      48, 55, 48, 55, 48, 55, 60, 55, 45, 52, 45, 52, 48, 55, 60, 55,
      50, 57, 50, 57, 50, 57, 62, 57, 55, 59, 62, 55, 48, 55, 60, 0,
    ],
    drums: [
      'k', 'h', 's', 'h', 'k', 'h', 's', 'h', 'k', 'k', 's', 'h', 'k', 'h', 's', 's',
      'k', 'h', 's', 'h', 'k', 'h', 's', 'h', 'k', 'h', 's', 's', 'k', 0, 's', 0,
    ],
  },
]

export const CHIPTUNE_TRACKS = RAW_TRACKS.map((t, index) => {
  const stepsPerPattern = t.lead.length
  const totalSteps = stepsPerPattern * (t.loops || 2)
  const stepSeconds = 60 / t.bpm / 4
  const durationSeconds = Math.max(1, Math.round(totalSteps * stepSeconds))
  return {
    ...t,
    index,
    stepsPerPattern,
    totalSteps,
    stepMs: stepSeconds * 1000,
    durationSeconds,
    duration: formatDuration(durationSeconds),
  }
})

class AudioEngine {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.trackGain = null
    this.sfxGain = null
    this.analyser = null
    this.freqBuffer = null
    this.noiseBuffer = null

    this.muted = false
    this.volume = 75 // 0..100
    this.soundScheme = {
      startup: true,
      click: true,
      error: true,
      notify: true,
      minimize: true,
    }

    this.trackIndex = 0
    this.playing = false
    this.step = 0
    this.repeat = false
    this.shuffle = false
    this.stepTimer = null
    this.listeners = new Set()
    this.onTrackEnded = null
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null

    if (!this.ctx) {
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.trackGain = this.ctx.createGain()
      this.sfxGain = this.ctx.createGain()
      this.analyser = this.ctx.createAnalyser()

      this.analyser.fftSize = 64
      this.analyser.smoothingTimeConstant = 0.72
      this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount)

      this.trackGain.connect(this.masterGain)
      this.sfxGain.connect(this.masterGain)
      this.masterGain.connect(this.analyser)
      this.analyser.connect(this.ctx.destination)

      this._applyGain()
      this._buildNoiseBuffer()
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  _buildNoiseBuffer() {
    if (!this.ctx) return
    const length = Math.floor(this.ctx.sampleRate * 0.25)
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
    this.noiseBuffer = buffer
  }

  _applyGain() {
    if (!this.masterGain || !this.ctx) return
    const normalized = this.muted ? 0 : Math.max(0, Math.min(1, this.volume / 100)) * 0.45
    this.masterGain.gain.setTargetAtTime(normalized, this.ctx.currentTime, 0.015)
  }

  _emitState() {
    const state = this.getState()
    this.listeners.forEach((cb) => {
      try {
        cb(state)
      } catch {
        // ignore listener errors
      }
    })
  }

  subscribe(listener) {
    this.listeners.add(listener)
    listener(this.getState())
    return () => this.listeners.delete(listener)
  }

  getTracks() {
    return CHIPTUNE_TRACKS
  }

  getState() {
    const track = CHIPTUNE_TRACKS[this.trackIndex] || CHIPTUNE_TRACKS[0]
    const totalSteps = track.totalSteps
    const progress = totalSteps > 0 ? Math.min(100, (this.step / totalSteps) * 100) : 0
    const elapsedSeconds = Math.min(
      track.durationSeconds,
      Math.round((this.step * track.stepMs) / 1000)
    )
    return {
      playing: this.playing,
      trackIndex: this.trackIndex,
      track,
      step: this.step,
      totalSteps,
      progress,
      elapsedSeconds,
      elapsedLabel: formatDuration(elapsedSeconds),
      durationSeconds: track.durationSeconds,
      durationLabel: track.duration,
      muted: this.muted,
      volume: this.volume,
      repeat: this.repeat,
      shuffle: this.shuffle,
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted)
    this._applyGain()
    this._emitState()
  }

  isMuted() {
    return this.muted
  }

  setVolume(vol0to100) {
    this.volume = Math.max(0, Math.min(100, Number(vol0to100) || 0))
    this._applyGain()
    this._emitState()
  }

  getVolume() {
    return this.volume
  }

  setSoundScheme(scheme = {}) {
    this.soundScheme = { ...this.soundScheme, ...scheme }
  }

  setRepeat(repeat) {
    this.repeat = Boolean(repeat)
    this._emitState()
  }

  setShuffle(shuffle) {
    this.shuffle = Boolean(shuffle)
    this._emitState()
  }

  _playTone({ freq, startTime, duration, wave = 'square', gain = 0.18, targetGain, slideTo = null }) {
    if (!this.ctx || !targetGain || !freq || freq <= 0) return
    const osc = this.ctx.createOscillator()
    const env = this.ctx.createGain()

    osc.type = wave
    osc.frequency.setValueAtTime(freq, startTime)
    if (slideTo && slideTo > 0) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, startTime + duration)
    }

    env.gain.setValueAtTime(0.0001, startTime)
    env.gain.linearRampToValueAtTime(gain, startTime + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    osc.connect(env)
    env.connect(targetGain)

    osc.start(startTime)
    osc.stop(startTime + duration + 0.015)
  }

  _playDrum(kind, startTime) {
    if (!this.ctx || !this.trackGain || !kind) return
    if (kind === 'k') {
      this._playTone({
        freq: 145,
        slideTo: 42,
        startTime,
        duration: 0.09,
        wave: 'triangle',
        gain: 0.34,
        targetGain: this.trackGain,
      })
      return
    }
    if (!this.noiseBuffer) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer

    const filter = this.ctx.createBiquadFilter()
    filter.type = kind === 'h' ? 'highpass' : 'bandpass'
    filter.frequency.setValueAtTime(kind === 'h' ? 5200 : 1800, startTime)

    const env = this.ctx.createGain()
    const dur = kind === 'h' ? 0.035 : 0.11
    env.gain.setValueAtTime(kind === 'h' ? 0.08 : 0.16, startTime)
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur)

    src.connect(filter)
    filter.connect(env)
    env.connect(this.trackGain)

    src.start(startTime)
    src.stop(startTime + dur + 0.01)
  }

  _triggerStep(track, stepNum) {
    const ctx = this._ensureContext()
    if (!ctx || this.muted) return
    const idx = stepNum % track.stepsPerPattern
    const now = ctx.currentTime
    const durSec = Math.max(0.04, (track.stepMs / 1000) * 0.85)

    const leadNote = track.lead[idx]
    if (leadNote) {
      this._playTone({
        freq: midiToFreq(leadNote),
        startTime: now,
        duration: durSec,
        wave: track.leadWave || 'square',
        gain: 0.16,
        targetGain: this.trackGain,
      })
    }

    const bassNote = track.bass[idx]
    if (bassNote) {
      this._playTone({
        freq: midiToFreq(bassNote),
        startTime: now,
        duration: durSec * 1.05,
        wave: track.bassWave || 'triangle',
        gain: 0.22,
        targetGain: this.trackGain,
      })
    }

    const drum = track.drums?.[idx]
    if (drum) {
      this._playDrum(drum, now)
    }
  }

  _startLoop() {
    clearInterval(this.stepTimer)
    const track = CHIPTUNE_TRACKS[this.trackIndex] || CHIPTUNE_TRACKS[0]
    this._triggerStep(track, this.step)
    this._emitState()

    this.stepTimer = setInterval(() => {
      if (!this.playing) return
      const activeTrack = CHIPTUNE_TRACKS[this.trackIndex] || CHIPTUNE_TRACKS[0]
      this.step += 1

      if (this.step >= activeTrack.totalSteps) {
        if (this.repeat) {
          this.step = 0
        } else {
          const nextIdx = this.shuffle
            ? Math.floor(Math.random() * CHIPTUNE_TRACKS.length)
            : (this.trackIndex + 1) % CHIPTUNE_TRACKS.length
          this.trackIndex = nextIdx
          this.step = 0
          if (typeof this.onTrackEnded === 'function') {
            this.onTrackEnded(nextIdx)
          }
          clearInterval(this.stepTimer)
          this._startLoop()
          return
        }
      }

      this._triggerStep(activeTrack, this.step)
      this._emitState()
    }, track.stepMs)
  }

  setTrack(indexOrId, { autoPlay = this.playing } = {}) {
    const foundIdx = typeof indexOrId === 'number'
      ? ((indexOrId % CHIPTUNE_TRACKS.length) + CHIPTUNE_TRACKS.length) % CHIPTUNE_TRACKS.length
      : Math.max(0, CHIPTUNE_TRACKS.findIndex((t) => t.id === indexOrId))

    this.trackIndex = foundIdx
    this.step = 0
    if (autoPlay) {
      this.playing = true
      this._ensureContext()
      this._startLoop()
    } else {
      clearInterval(this.stepTimer)
      this._emitState()
    }
  }

  playTrack(indexOrId = this.trackIndex) {
    this.setTrack(indexOrId, { autoPlay: true })
  }

  resume() {
    this._ensureContext()
    if (!this.playing) {
      this.playing = true
      this._startLoop()
    }
  }

  pause() {
    this.playing = false
    clearInterval(this.stepTimer)
    this._emitState()
  }

  stop() {
    this.playing = false
    this.step = 0
    clearInterval(this.stepTimer)
    this._emitState()
  }

  seek(progress0to100) {
    const track = CHIPTUNE_TRACKS[this.trackIndex] || CHIPTUNE_TRACKS[0]
    const ratio = Math.max(0, Math.min(1, Number(progress0to100) / 100))
    this.step = Math.min(track.totalSteps - 1, Math.floor(ratio * track.totalSteps))
    if (this.playing) {
      this._startLoop()
    } else {
      this._emitState()
    }
  }

  getFrequencyData() {
    if (!this.analyser || !this.freqBuffer || !this.playing || this.muted) {
      return new Uint8Array(32)
    }
    this.analyser.getByteFrequencyData(this.freqBuffer)
    return this.freqBuffer
  }

  getVisualizerBars(barCount = 20, maxHeight = 28) {
    if (!this.playing || this.muted || !this.analyser || !this.freqBuffer) {
      return Array(barCount).fill(2)
    }
    this.analyser.getByteFrequencyData(this.freqBuffer)
    const bars = []
    const binLen = this.freqBuffer.length
    for (let i = 0; i < barCount; i++) {
      const binIdx = Math.min(binLen - 1, Math.floor((i / barCount) * Math.min(binLen, 24)))
      const val = this.freqBuffer[binIdx] || 0
      const height = Math.max(2, Math.round((val / 255) * maxHeight))
      bars.push(height)
    }
    return bars
  }

  playSfx(type = 'click', { force = false } = {}) {
    if (!force) {
      if (this.muted) return false
      if (Object.prototype.hasOwnProperty.call(this.soundScheme, type) && !this.soundScheme[type]) {
        return false
      }
    }

    const ctx = this._ensureContext()
    if (!ctx || !this.sfxGain) return false

    // Temporarily bypass master mute only if force=true (e.g. Settings preview button)
    const target = force ? ctx.destination : this.sfxGain
    const gainScale = force ? 0.16 : 0.24
    const now = ctx.currentTime

    switch (type) {
      case 'startup': {
        const notes = [523.25, 659.25, 783.99, 1046.5]
        notes.forEach((freq, i) => {
          this._playTone({
            freq,
            startTime: now + i * 0.11,
            duration: i === notes.length - 1 ? 0.36 : 0.14,
            wave: i % 2 === 0 ? 'triangle' : 'square',
            gain: gainScale * 0.85,
            targetGain: target,
          })
        })
        break
      }
      case 'error': {
        this._playTone({
          freq: 175,
          startTime: now,
          duration: 0.14,
          wave: 'sawtooth',
          gain: gainScale,
          targetGain: target,
        })
        this._playTone({
          freq: 140,
          startTime: now + 0.13,
          duration: 0.22,
          wave: 'square',
          gain: gainScale,
          targetGain: target,
        })
        break
      }
      case 'notify': {
        this._playTone({
          freq: 880,
          startTime: now,
          duration: 0.08,
          wave: 'triangle',
          gain: gainScale * 0.9,
          targetGain: target,
        })
        this._playTone({
          freq: 1318.5,
          startTime: now + 0.08,
          duration: 0.14,
          wave: 'triangle',
          gain: gainScale * 0.85,
          targetGain: target,
        })
        break
      }
      case 'minimize': {
        this._playTone({
          freq: 640,
          slideTo: 220,
          startTime: now,
          duration: 0.09,
          wave: 'triangle',
          gain: gainScale * 0.7,
          targetGain: target,
        })
        break
      }
      case 'maximize': {
        this._playTone({
          freq: 260,
          slideTo: 720,
          startTime: now,
          duration: 0.09,
          wave: 'triangle',
          gain: gainScale * 0.7,
          targetGain: target,
        })
        break
      }
      case 'win': {
        ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          this._playTone({
            freq,
            startTime: now + i * 0.08,
            duration: 0.16,
            wave: 'square',
            gain: gainScale * 0.8,
            targetGain: target,
          })
        })
        break
      }
      case 'click':
      default: {
        this._playTone({
          freq: 920,
          slideTo: 420,
          startTime: now,
          duration: 0.025,
          wave: 'square',
          gain: gainScale * 0.55,
          targetGain: target,
        })
        break
      }
    }
    return true
  }

  dispose() {
    this.stop()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
  }
}

export const audioEngine = new AudioEngine()
export default audioEngine
