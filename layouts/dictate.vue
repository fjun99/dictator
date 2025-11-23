<script setup lang="ts">
import { computed, ref, onUnmounted } from 'vue'
import { TTSPlayer } from '../utils/tts.js'
import { ChevronLeft, Play, Pause, ChevronRight, RotateCcw, Volume2 } from 'lucide-vue-next'

const props = defineProps<{
  content?: string
}>()

// Parse the content to support blank line paragraphs and "-" lists
const parsedContent = computed(() => {
  if (!props.content) return []
  
  const lines = props.content.split('\n')
  const blocks: Array<{ type: 'paragraph' | 'list', content: string[] }> = []
  let currentBlock: { type: 'paragraph' | 'list', content: string[] } | null = null
  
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

// Smart sentence splitting function for a single text block
function splitIntoSentences(text: string): string[] {
  if (!text) return []
  
  // Common abbreviations that shouldn't trigger sentence breaks
  const abbreviations = ['Mr.', 'Mrs.', 'Ms.', 'Dr.', 'Prof.', 'Sr.', 'Jr.', 
                         'etc.', 'e.g.', 'i.e.', 'U.S.', 'U.K.', 'vs.', 'Inc.', 'Ltd.']
  
  // Replace abbreviations with placeholders
  let processed = text
  abbreviations.forEach((abbr, idx) => {
    const regex = new RegExp(abbr.replace('.', '\\.'), 'gi')
    processed = processed.replace(regex, `__ABBR${idx}__`)
  })
  
  // Split by sentence-ending punctuation (English and Chinese)
  // Match: any characters followed by .!?。！？； and optional quotes
  const sentenceRegex = /[^.!?。！？；]+[.!?。！？；]+["']?/g
  const matches = processed.match(sentenceRegex) || []
  
  // Restore abbreviations and clean up
  const sentences = matches.map(sent => {
    let restored = sent
    abbreviations.forEach((abbr, idx) => {
      restored = restored.replace(`__ABBR${idx}__`, abbr)
    })
    return restored.trim()
  }).filter(s => s.length > 0)
  
  // Handle remaining text without ending punctuation
  const lastMatch = matches.join('')
  const remaining = processed.substring(lastMatch.length).trim()
  if (remaining) {
    let restored = remaining
    abbreviations.forEach((abbr, idx) => {
      restored = restored.replace(`__ABBR${idx}__`, abbr)
    })
    sentences.push(restored)
  }
  
  return sentences
}

// Parse content into paragraphs with sentences for sentence mode
const paragraphsWithSentences = computed(() => {
  let globalIndex = 0
  return parsedContent.value.map(block => {
    if (block.type === 'paragraph') {
      const fullText = block.content.join(' ')
      const sentences = splitIntoSentences(fullText)
      const sentencesWithIndex = sentences.map(text => ({
        text,
        globalIndex: globalIndex++
      }))
      return {
        type: 'paragraph' as const,
        sentences: sentencesWithIndex
      }
    } else {
      // For lists, each item is treated as a sentence
      const sentencesWithIndex = block.content.map(text => ({
        text,
        globalIndex: globalIndex++
      }))
      return {
        type: 'list' as const,
        sentences: sentencesWithIndex
      }
    }
  })
})

// Flatten all sentences for navigation (with paragraph info)
const allSentences = computed(() => {
  const result: Array<{ text: string, paragraphIndex: number, sentenceIndex: number }> = []
  paragraphsWithSentences.value.forEach((para, pIndex) => {
    para.sentences.forEach((sent, sIndex) => {
      result.push({
        text: sent.text,
        paragraphIndex: pIndex,
        sentenceIndex: sIndex
      })
    })
  })
  return result
})

// Sentence-by-sentence playback state (always in sentence mode now)
const currentSentenceIndex = ref(0)
const autoRepeatCount = ref(2) // Default to 2 repeats
const currentRepeatIndex = ref(0)
const isSentencePlaying = ref(true) // Show underline on first sentence by default
const isContinuousPlay = ref(false) // Continuous playback mode
const playbackTimer = ref<any>(null) // Timer for delays
const shouldContinue = ref(true) // Flag to control auto-progression

// TTS functionality
const ttsPlayer = new TTSPlayer()
const isPlaying = ref(false)

ttsPlayer.setStateChangeCallback((playing) => {
  // We manage isPlaying manually to keep button state consistent during repeats
  // isPlaying.value = playing
})

// Play full text (will be a button in the control bar)
function playFullText() {
  if (!props.content) return
  
  isPlaying.value = true
  ttsPlayer.play(props.content, {
    lang: 'en-US',
    rate: 0.9,
    voiceName: 'Google US English',
    onEnd: () => {
      isPlaying.value = false
    }
  })
}

// Play a specific sentence with auto-repeat
function playSentenceWithRepeat(index: number) {
  if (playbackTimer.value) {
    clearTimeout(playbackTimer.value)
    playbackTimer.value = null
  }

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
  if (currentRepeatIndex.value >= autoRepeatCount.value) {
    // Don't reset isSentencePlaying - keep underline on current sentence
    return
  }
  
  const sentence = allSentences.value[currentSentenceIndex.value].text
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
    }
  })
}

// Navigation controls
function playNextSentence() {
  if (currentSentenceIndex.value < allSentences.value.length - 1) {
    playSentenceWithRepeat(currentSentenceIndex.value + 1)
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
    if (playbackTimer.value) {
      clearTimeout(playbackTimer.value)
      playbackTimer.value = null
    }
    ttsPlayer.stop()
    isPlaying.value = false
  } else {
    playSentenceWithRepeat(currentSentenceIndex.value)
  }
}

// Click on sentence to play it
function onSentenceClick(index: number) {
  playSentenceWithRepeat(index)
}

// Cleanup
onUnmounted(() => {
  shouldContinue.value = false
  if (playbackTimer.value) {
    clearTimeout(playbackTimer.value)
  }
  ttsPlayer.cleanup()
})
</script>

<template>
  <div class="slidev-layout dictate-layout">
    <!-- Content Area with Sentence Highlighting -->
    <div class="dictate-content-wrapper">
      <div class="dictate-content sentence-mode">
        <!-- Sentence-by-sentence view with paragraph structure -->
        <template v-for="(para, pIndex) in paragraphsWithSentences" :key="pIndex">
          <p v-if="para.type === 'paragraph'" class="dictate-paragraph">
            <span 
              v-for="sent in para.sentences" 
              :key="sent.globalIndex"
              class="sentence"
              :class="{
                'current': sent.globalIndex === currentSentenceIndex && isSentencePlaying,
                'playing': sent.globalIndex === currentSentenceIndex && isSentencePlaying && isPlaying,
                'clickable': true
              }"
              @click="onSentenceClick(sent.globalIndex)"
            >
              {{ sent.text }}
            </span>
          </p>
          <ul v-else-if="para.type === 'list'" class="dictate-list">
            <li 
              v-for="sent in para.sentences" 
              :key="sent.globalIndex"
              class="sentence"
              :class="{
                'current': sent.globalIndex === currentSentenceIndex && isSentencePlaying,
                'playing': sent.globalIndex === currentSentenceIndex && isSentencePlaying && isPlaying,
                'clickable': true
              }"
              @click="onSentenceClick(sent.globalIndex)"
            >
              {{ sent.text }}
            </li>
          </ul>
        </template>
      </div>
      
      <!-- Info Overlays -->
      <div class="content-info-overlay left">
        句子 {{ currentSentenceIndex + 1 }} / {{ allSentences.length }}
      </div>
      <div class="content-info-overlay right">
        第 {{ isPlaying ? currentRepeatIndex : 0 }} / {{ autoRepeatCount }} 遍
      </div>
    </div>
    
    <!-- Bottom Control Bar -->
    <div class="bottom-controls">
      <div class="bottom-controls-layout">
        <!-- Left: Switch -->
        <div class="left-controls">
          <div class="switch-wrapper">
            <label class="switch">
              <input type="checkbox" v-model="isContinuousPlay">
              <span class="slider round"></span>
            </label>
            <span class="switch-text">连续播放</span>
          </div>
        </div>
        
        <!-- Center: Navigation buttons -->
        <div class="navigation-controls">
          <button 
            @click="playPreviousSentence"
            :disabled="currentSentenceIndex === 0 || isPlaying"
            class="nav-btn"
            title="上一句"
          >
            <ChevronLeft :size="18" />
            上一句
          </button>
          
          <button 
            @click="togglePlayPause"
            class="nav-btn play-btn"
            :class="{ 'playing': isPlaying }"
            :title="isPlaying ? '停止' : '播放'"
          >
            <component :is="isPlaying ? Pause : Play" :size="18" />
            {{ isPlaying ? '停止' : '播放' }}
          </button>
          
          <button 
            @click="playNextSentence"
            :disabled="currentSentenceIndex === allSentences.length - 1 || isPlaying"
            class="nav-btn"
            title="下一句"
          >
            下一句
            <ChevronRight :size="18" />
          </button>
          
          <button 
            @click="repeatCurrentSentence"
            :disabled="isPlaying"
            class="nav-btn repeat-btn-control"
            title="重复当前句"
          >
            <RotateCcw :size="18" />
            重复
          </button>
          
          <button 
            @click="playFullText"
            :disabled="isPlaying"
            class="nav-btn full-text-btn"
            title="播放全文"
          >
            <Volume2 :size="18" />
            播放全文
          </button>
        </div>
        
        <!-- Right: Auto-repeat settings -->
        <div class="right-controls">
          <!-- Auto-repeat selector -->
          <div class="auto-repeat-compact">
            <span class="repeat-label">重复:</span>
            <button 
              v-for="count in [1, 2, 3]" 
              :key="count"
              @click="autoRepeatCount = count"
              class="repeat-btn-compact"
              :class="{ 'active': autoRepeatCount === count }"
              :title="`重复 ${count} 次`"
            >
              {{ count }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped src="./dictate.css"></style>
