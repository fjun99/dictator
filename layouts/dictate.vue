<script setup lang="ts">
import { toRef } from 'vue'
import DictationControls from '../components/DictationControls.vue'
import { useDictation } from '../composables/useDictation'

const props = defineProps<{
  content?: string
}>()

const {
  paragraphsWithSentences,
  allSentences,
  currentSentenceIndex,
  autoRepeatCount,
  currentRepeatIndex,
  isSentencePlaying,
  isContinuousPlay,
  isPlaying,
  playFullText,
  playSentenceWithRepeat,
  playNextSentence,
  playPreviousSentence,
  repeatCurrentSentence,
  togglePlayPause,
} = useDictation(toRef(props, 'content'))

// Click on sentence to play it
function onSentenceClick(index: number) {
  playSentenceWithRepeat(index)
}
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
    <DictationControls
      :is-playing="isPlaying"
      :can-prev="currentSentenceIndex > 0"
      :can-next="currentSentenceIndex < allSentences.length - 1"
      v-model:auto-repeat-count="autoRepeatCount"
      v-model:is-continuous-play="isContinuousPlay"
      @prev="playPreviousSentence"
      @toggle="togglePlayPause"
      @next="playNextSentence"
      @repeat="repeatCurrentSentence"
      @play-full="playFullText"
    />
  </div>
</template>

<style scoped src="./dictate.css"></style>
