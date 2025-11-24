/**
 * Text-to-Speech utility using Web Speech API
 */

export interface TTSOptions {
  lang?: string
  rate?: number
  pitch?: number
  volume?: number
  voiceName?: string
  onEnd?: () => void
}

export class TTSPlayer {
  private synth: SpeechSynthesis | null
  private utterance: SpeechSynthesisUtterance | null
  private isPlaying: boolean
  private onStateChange: ((isPlaying: boolean) => void) | null

  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null
    this.utterance = null
    this.isPlaying = false
    this.onStateChange = null
  }

  /**
   * Play text using TTS
   * @param text - The text to speak
   * @param options - TTS options
   */
  play(text: string, options: TTSOptions = {}) {
    if (!text || !this.synth) return

    // If already playing, stop it first
    if (this.isPlaying) {
      this.stop()
      // Removed the early return to allow playing the new text immediately
    }

    const {
      lang = 'en-US',
      rate = 0.9,
      pitch = 1,
      volume = 1,
      voiceName = null,
      onEnd = null,
    } = options

    // Create new utterance
    this.utterance = new SpeechSynthesisUtterance(text)
    this.utterance.lang = lang
    this.utterance.rate = rate
    this.utterance.pitch = pitch
    this.utterance.volume = volume

    // Select voice
    const voices = this.synth.getVoices()
    if (voiceName) {
      // Select by name
      const voice = voices.find((v) => v.name === voiceName)
      if (voice) this.utterance.voice = voice
    } else {
      // Select first matching language voice
      const voice = voices.find((v) => v.lang === lang)
      if (voice) this.utterance.voice = voice
    }

    this.utterance.onstart = () => {
      this.isPlaying = true
      this._notifyStateChange()
    }

    this.utterance.onend = () => {
      this.isPlaying = false
      this._notifyStateChange()
      if (onEnd) onEnd()
    }

    this.utterance.onerror = (event) => {
      console.error('TTS Error:', event)
      this.isPlaying = false
      this._notifyStateChange()
      if (onEnd) onEnd()
    }

    this.synth.speak(this.utterance)
  }

  /**
   * Stop current playback
   */
  stop() {
    if (this.synth) {
      this.synth.cancel()
      this.isPlaying = false
      this._notifyStateChange()
    }
  }

  /**
   * Pause current playback
   */
  pause() {
    if (this.synth && this.isPlaying) {
      this.synth.pause()
    }
  }

  /**
   * Resume paused playback
   */
  resume() {
    if (this.synth && this.isPlaying) {
      this.synth.resume()
    }
  }

  /**
   * Check if TTS is currently playing
   * @returns boolean
   */
  getIsPlaying() {
    return this.isPlaying
  }

  /**
   * Set callback for state changes
   * @param callback - Called when playing state changes
   */
  setStateChangeCallback(callback: (isPlaying: boolean) => void) {
    this.onStateChange = callback
  }

  /**
   * Notify state change
   * @private
   */
  private _notifyStateChange() {
    if (this.onStateChange) {
      this.onStateChange(this.isPlaying)
    }
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    this.stop()
    this.utterance = null
    this.onStateChange = null
  }
}

/**
 * Create a singleton instance for simple usage
 */
export const ttsPlayer = new TTSPlayer()

