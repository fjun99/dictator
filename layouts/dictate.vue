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

// TTS functionality
const ttsPlayer = new TTSPlayer()
const isPlaying = ref(false)

ttsPlayer.setStateChangeCallback((playing) => {
  isPlaying.value = playing
  // Don't reset isSentencePlaying here - let playCurrentRepeat handle it
  // This keeps the highlight visible during all repeats
})

// Play full text (will be a button in the control bar)
function playFullText() {
  if (!props.content) return
  
  ttsPlayer.play(props.content, {
    lang: 'en-US',
    rate: 0.9
  })
}

// Play a specific sentence with auto-repeat
function playSentenceWithRepeat(index: number) {
  if (index < 0 || index >= allSentences.value.length) return
  
  currentSentenceIndex.value = index
  currentRepeatIndex.value = 0
  isSentencePlaying.value = true
  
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
  
  ttsPlayer.play(sentence, {
    lang: 'en-US',
    rate: 0.9,
    onEnd: () => {
      // Wait 500ms before next repeat
      setTimeout(() => {
        if (currentRepeatIndex.value < autoRepeatCount.value) {
          playCurrentRepeat()
        }
        // Don't reset isSentencePlaying - keep underline visible
      }, 500)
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
    ttsPlayer.stop()
  } else {
    playSentenceWithRepeat(currentSentenceIndex.value)
  }
}

// Click on sentence to play it
function onSentenceClick(index: number) {
  if (playMode.value === 'sentence') {
    playSentenceWithRepeat(index)
  }
}

// Cleanup
onUnmounted(() => {
  ttsPlayer.cleanup()
})
</script>

<template>
  <div class="slidev-layout dictate-layout">
    <!-- Content Area with Sentence Highlighting -->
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
            :title="`点击播放第 ${sent.globalIndex + 1} 句`"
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
    
    <!-- Bottom Control Bar -->
    <div class="bottom-controls">
      <div class="bottom-controls-layout">
        <!-- Left: Sentence count -->
        <div class="sentence-info">
          句子 {{ currentSentenceIndex + 1 }} / {{ allSentences.length }}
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
        
        <!-- Right: Auto-repeat settings and progress -->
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
          
          <!-- Repeat progress (always visible) -->
          <div class="repeat-info-display">
            第 {{ isPlaying ? currentRepeatIndex : 0 }} / {{ autoRepeatCount }} 遍
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dictate-layout {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1rem;
}

/* Content Area */
.dictate-content {
  flex: 1;
  padding: 1.5rem;
  overflow-y: auto;
  line-height: 1.8;
  font-size: 1.1rem;
}

.dictate-content.sentence-mode {
  padding: 2rem;
  background: #fafafa;
  border-radius: 0.5rem;
}

/* Sentence Highlighting */
.sentence {
  display: inline;
  padding: 0.1rem 0.2rem;
  margin: 0;
  transition: all 0.3s ease;
  cursor: pointer;
  text-decoration: none;
}

.sentence.clickable:hover {
  background-color: #f3f4f6;
  border-radius: 0.25rem;
}

/* Current sentence - default thin underline (paused/between repeats) */
.sentence.current {
  text-decoration: underline;
  text-decoration-color: #f59e0b; /* orange */
  text-decoration-thickness: 1.5px;
  text-underline-offset: 4px;
}

/* Current sentence when actively playing - thick underline */
.sentence.current.playing {
  text-decoration-thickness: 3px;
}

/* Original paragraph and list styles */
.dictate-paragraph {
  margin-bottom: 1.5rem;
  line-height: 1.8;
  text-align: justify;
}

.dictate-list {
  margin-bottom: 1.5rem;
  padding-left: 2rem;
}

.dictate-list li {
  margin-bottom: 0.5rem;
  line-height: 1.6;
}

/* Bottom Controls */
.bottom-controls {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 2px solid #e5e7eb;
}

.bottom-controls-layout {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.sentence-info {
  flex: 0 0 auto;
  font-size: 0.9rem;
  font-weight: 600;
  color: #4b5563;
  white-space: nowrap;
  min-width: 80px;
}

.right-controls {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.3rem;
  min-width: 100px;
}

.auto-repeat-compact {
  display: flex;
  gap: 0.3rem;
  align-items: center;
}

.repeat-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
  margin-right: 0.2rem;
}

.repeat-btn-compact {
  width: 28px;
  height: 28px;
  padding: 0;
  background: #f3f4f6;
  border: 1.5px solid #e5e7eb;
  border-radius: 0.35rem;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.repeat-btn-compact:hover {
  background: #e5e7eb;
  border-color: #d1d5db;
}

.repeat-btn-compact.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: #667eea;
}

.repeat-info-display {
  font-size: 0.8rem;
  font-weight: 600;
  color: #f59e0b;
  text-align: right;
}

.navigation-controls {
  flex: 1 1 auto;
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.nav-btn {
  padding: 0.5rem 0.8rem;
  background: #f3f4f6;
  border: 2px solid #e5e7eb;
  border-radius: 0.5rem;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #374151;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  min-width: 85px;
}

.nav-btn:hover:not(:disabled) {
  background: #e5e7eb;
  border-color: #d1d5db;
  transform: translateY(-1px);
}

.nav-btn:active:not(:disabled) {
  transform: translateY(0);
}

.nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.nav-btn.play-btn {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  border-color: #10b981;
  min-width: 75px;
}

.nav-btn.play-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #059669 0%, #047857 100%);
  border-color: #059669;
}

.nav-btn.play-btn.playing {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  border-color: #ef4444;
  animation: playing-pulse 1.5s infinite;
}

@keyframes playing-pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
}

.nav-btn.repeat-btn-control {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  border-color: #f59e0b;
}

.nav-btn.repeat-btn-control:hover:not(:disabled) {
  background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
  border-color: #d97706;
}

.nav-btn.full-text-btn {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: white;
  border-color: #8b5cf6;
}

.nav-btn.full-text-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
  border-color: #7c3aed;
}
</style>
