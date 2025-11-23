/**
 * Text-to-Speech utility using Web Speech API
 */

export class TTSPlayer {
    constructor() {
        this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null
        this.utterance = null
        this.isPlaying = false
        this.onStateChange = null
    }

    /**
     * Play text using TTS
     * @param {string} text - The text to speak
     * @param {Object} options - TTS options
     * @param {string} [options.lang] - Language code (default: 'en-US')
     * @param {number} [options.rate] - Speech rate (default: 0.9)
     * @param {number} [options.pitch] - Speech pitch (default: 1)
     * @param {number} [options.volume] - Speech volume (default: 1)
     * @param {string} [options.voiceName] - Specific voice name to use
     * @param {Function} [options.onEnd] - Callback when playback ends
     */
    play(text, options = {}) {
        if (!text || !this.synth) return

        // If already playing, stop it first
        if (this.isPlaying) {
            this.stop()
            return
        }

        const {
            lang = 'en-US',
            rate = 0.9,
            pitch = 1,
            volume = 1,
            voiceName = null, // 可以指定具体的语音名称，如 'Google US English'
            onEnd = null
        } = options

        // Create new utterance
        this.utterance = new SpeechSynthesisUtterance(text)
        this.utterance.lang = lang
        this.utterance.rate = rate
        this.utterance.pitch = pitch
        this.utterance.volume = volume

        // 选择语音
        const voices = this.synth.getVoices()
        if (voiceName) {
            // 按名称选择
            const voice = voices.find(v => v.name === voiceName)
            if (voice) this.utterance.voice = voice
        } else {
            // 选择第一个匹配语言的语音
            const voice = voices.find(v => v.lang === lang)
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
     * @returns {boolean}
     */
    getIsPlaying() {
        return this.isPlaying
    }

    /**
     * Set callback for state changes
     * @param {Function} callback - Called when playing state changes
     */
    setStateChangeCallback(callback) {
        this.onStateChange = callback
    }

    /**
     * Notify state change
     * @private
     */
    _notifyStateChange() {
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
