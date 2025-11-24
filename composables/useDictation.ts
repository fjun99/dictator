import { ref, computed, onUnmounted, type Ref } from 'vue'
import { ttsPlayer } from '../utils/tts'
import { splitIntoSentences } from '../utils/textSplitter'

export interface DictationSentence {
  text: string
  globalIndex: number
}

export interface DictationBlock {
  type: 'paragraph' | 'list'
  sentences: DictationSentence[]
}

export function useDictation(content: Ref<string | undefined>) {
  // Parse the content to support blank line paragraphs and "-" lists
  const parsedContent = computed(() => {
    if (!content.value) return []

    const lines = content.value.split('\n')
    const blocks: Array<{ type: 'paragraph' | 'list'; content: string[] }> = []
    let currentBlock: { type: 'paragraph' | 'list'; content: string[] } | null = null

    for (const line of lines) {
      const trimmedLine = line.trim()

      // Check if it's a list item
      if (trimmedLine.startsWith('-')) {
        if (currentBlock?.type !== 'list') {
          // Start a new list block
          if (currentBlock) blocks.push(currentBlock)
          currentBlock = { type: 'list', content: [] }
        }
        currentBlock.content.push(trimmedLine.substring(1).trim())
      }
      // Check if it's an empty line
      else if (trimmedLine === '') {
        if (currentBlock) {
          blocks.push(currentBlock)
          currentBlock = null
        }
      }
      // Regular text line
      else {
        if (currentBlock?.type !== 'paragraph') {
          // Start a new paragraph block
          if (currentBlock) blocks.push(currentBlock)
          currentBlock = { type: 'paragraph', content: [] }
        }
        currentBlock.content.push(trimmedLine)
      }
    }

    // Don't forget the last block
    if (currentBlock) {
      blocks.push(currentBlock)
    }

    return blocks
  })

  // Parse content into paragraphs with sentences for sentence mode
  const paragraphsWithSentences = computed<DictationBlock[]>(() => {
    let globalIndex = 0
    return parsedContent.value.map((block) => {
      if (block.type === 'paragraph') {
        const fullText = block.content.join(' ')
        const sentences = splitIntoSentences(fullText)
        const sentencesWithIndex = sentences.map((text) => ({
          text,
          globalIndex: globalIndex++,
        }))
        return {
          type: 'paragraph',
          sentences: sentencesWithIndex,
        }
      } else {
        // For lists, each item is treated as a sentence
        const sentencesWithIndex = block.content.map((text) => ({
          text,
          globalIndex: globalIndex++,
        }))
        return {
          type: 'list',
          sentences: sentencesWithIndex,
        }
      }
    })
  })

  // Flatten all sentences for navigation (with paragraph info)
  const allSentences = computed(() => {
    const result: Array<{
      text: string
      paragraphIndex: number
      sentenceIndex: number
    }> = []
    paragraphsWithSentences.value.forEach((para, pIndex) => {
      para.sentences.forEach((sent, sIndex) => {
        result.push({
          text: sent.text,
          paragraphIndex: pIndex,
          sentenceIndex: sIndex,
        })
      })
    })
    return result
  })

  // Sentence-by-sentence playback state
  const currentSentenceIndex = ref(0)
  const autoRepeatCount = ref(2) // Default to 2 repeats
  const currentRepeatIndex = ref(0)
  const isSentencePlaying = ref(true) // Show underline on first sentence by default
  const isContinuousPlay = ref(false) // Continuous playback mode
  const playbackTimer = ref<any>(null) // Timer for delays
  const shouldContinue = ref(true) // Flag to control auto-progression
  const isPlaying = ref(false)

  // Sync TTS state
  ttsPlayer.setStateChangeCallback((playing) => {
    // We manage isPlaying manually to keep button state consistent during repeats
    // But we might want to know if it stopped unexpectedly
  })

  function clearTimer() {
    if (playbackTimer.value) {
      clearTimeout(playbackTimer.value)
      playbackTimer.value = null
    }
  }

  // Play full text
  function playFullText() {
    if (!content.value) return

    isPlaying.value = true
    ttsPlayer.play(content.value, {
      lang: 'en-US',
      rate: 0.9,
      voiceName: 'Google US English',
      onEnd: () => {
        isPlaying.value = false
      },
    })
  }

  // Play a specific sentence with auto-repeat
  function playSentenceWithRepeat(index: number) {
    clearTimer()

    if (index < 0 || index >= allSentences.value.length) return

    currentSentenceIndex.value = index
    currentRepeatIndex.value = 0
    isSentencePlaying.value = true
    shouldContinue.value = true
    isPlaying.value = true

    playCurrentRepeat()
  }

  // Play current repeat iteration
  function playCurrentRepeat() {
    // Check boundaries
    if (currentRepeatIndex.value >= autoRepeatCount.value) {
       // This shouldn't happen if logic is correct, but safety check
       return
    }

    const sentenceObj = allSentences.value[currentSentenceIndex.value]
    if (!sentenceObj) return
    
    const sentence = sentenceObj.text
    currentRepeatIndex.value++
    const startTime = Date.now()

    ttsPlayer.play(sentence, {
      lang: 'en-US',
      rate: 0.9,
      voiceName: 'Google US English',
      onEnd: () => {
        if (!shouldContinue.value) {
          isPlaying.value = false
          return
        }

        const duration = Date.now() - startTime

        if (currentRepeatIndex.value < autoRepeatCount.value) {
          // Wait 500ms before next repeat
          playbackTimer.value = setTimeout(() => {
            playCurrentRepeat()
          }, 500)
        } else if (isContinuousPlay.value) {
          // Finished repeats, check continuous play
          // Wait sentence duration * 2
          const delay = duration * 2
          playbackTimer.value = setTimeout(() => {
            playNextSentence()
          }, delay)
        } else {
          isPlaying.value = false
        }
      },
    })
  }

  // Navigation controls
  function playNextSentence() {
    if (currentSentenceIndex.value < allSentences.value.length - 1) {
      playSentenceWithRepeat(currentSentenceIndex.value + 1)
    } else {
      isPlaying.value = false
    }
  }

  function playPreviousSentence() {
    if (currentSentenceIndex.value > 0) {
      playSentenceWithRepeat(currentSentenceIndex.value - 1)
    }
  }

  function repeatCurrentSentence() {
    playSentenceWithRepeat(currentSentenceIndex.value)
  }

  function togglePlayPause() {
    if (isPlaying.value) {
      // Stop current playback but keep the underline
      shouldContinue.value = false
      clearTimer()
      ttsPlayer.stop()
      isPlaying.value = false
    } else {
      playSentenceWithRepeat(currentSentenceIndex.value)
    }
  }

  // Cleanup
  onUnmounted(() => {
    shouldContinue.value = false
    clearTimer()
    ttsPlayer.cleanup()
  })

  return {
    // State
    paragraphsWithSentences,
    allSentences,
    currentSentenceIndex,
    autoRepeatCount,
    currentRepeatIndex,
    isSentencePlaying,
    isContinuousPlay,
    isPlaying,
    
    // Methods
    playFullText,
    playSentenceWithRepeat,
    playNextSentence,
    playPreviousSentence,
    repeatCurrentSentence,
    togglePlayPause,
  }
}

