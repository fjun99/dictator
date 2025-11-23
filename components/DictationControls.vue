<script setup lang="ts">
import { ChevronLeft, Play, Pause, ChevronRight, RotateCcw, Volume2 } from 'lucide-vue-next'

defineProps<{
  isPlaying: boolean
  canPrev: boolean
  canNext: boolean
  autoRepeatCount: number
  isContinuousPlay: boolean
}>()

defineEmits<{
  (e: 'prev'): void
  (e: 'toggle'): void
  (e: 'next'): void
  (e: 'repeat'): void
  (e: 'playFull'): void
  (e: 'update:autoRepeatCount', value: number): void
  (e: 'update:isContinuousPlay', value: boolean): void
}>()
</script>

<template>
  <div class="bottom-controls">
    <div class="bottom-controls-layout">
      <!-- Left: Switch -->
      <div class="left-controls">
        <div class="switch-wrapper">
          <label class="switch">
            <input 
              type="checkbox" 
              :checked="isContinuousPlay"
              @change="$emit('update:isContinuousPlay', ($event.target as HTMLInputElement).checked)"
            >
            <span class="slider round"></span>
          </label>
          <span class="switch-text">连续播放</span>
        </div>
      </div>
      
      <!-- Center: Navigation buttons -->
      <div class="navigation-controls">
        <button 
          @click="$emit('prev')"
          :disabled="!canPrev || isPlaying"
          class="nav-btn"
        >
          <ChevronLeft :size="18" />
          上一句
        </button>
        
        <button 
          @click="$emit('toggle')"
          class="nav-btn play-btn"
          :class="{ 'playing': isPlaying }"
        >
          <component :is="isPlaying ? Pause : Play" :size="18" />
          {{ isPlaying ? '停止' : '播放' }}
        </button>
        
        <button 
          @click="$emit('next')"
          :disabled="!canNext || isPlaying"
          class="nav-btn"
        >
          下一句
          <ChevronRight :size="18" />
        </button>
        
        <button 
          @click="$emit('repeat')"
          :disabled="isPlaying"
          class="nav-btn repeat-btn-control"
        >
          <RotateCcw :size="18" />
          重复
        </button>
        
        <button 
          @click="$emit('playFull')"
          :disabled="isPlaying"
          class="nav-btn full-text-btn"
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
            @click="$emit('update:autoRepeatCount', count)"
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
</template>

<style scoped>
/* Bottom Controls */
.bottom-controls {
    /* margin-top: 1.5rem; */
    padding: 1.5rem 1rem 2.5rem 1rem;
    background-color: #374151;
    color: #ffffff;
    /* border-top: 2px solid #e5e7eb; */
}

.bottom-controls-layout {
    display: grid;
    grid-template-columns: 1fr auto 1fr; /* Left, Center, Right */
    align-items: center;
    gap: 1rem;
}

.left-controls {
    display: flex;
    justify-content: flex-start;
}

.right-controls {
    display: flex;
    justify-content: flex-end;
    gap: 0.3rem;
    min-width: 100px;
}

.navigation-controls {
    display: flex;
    justify-content: center;
    gap: 0.75rem;
    flex-wrap: nowrap;
}

/* Switch Styles */

.auto-repeat-compact {
    display: flex;
    gap: 0.3rem;
    align-items: center;
}

.repeat-label {
    font-size: 0.75rem;
    font-weight: 500;
    color: #ffffff;
    margin-right: 0.2rem;
}

.repeat-btn-compact {
    width: 28px;
    height: 28px;
    padding: 0;
    background: #4b5563;
    border: 1px solid #667eea;
    border-radius: 0.35rem;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
}



.repeat-btn-compact.active {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border-color: #667eea;
}

.repeat-info-display {
    /* Removed or hidden */
    display: none;
}

/* Removed unused styles: navigation-controls-wrapper, control-options, continuous-play-label */

.navigation-controls {
    display: flex;
    justify-content: center;
    gap: 0.75rem;
    flex-wrap: wrap;
}

/* Switch Styles */
.switch-wrapper {
    display: flex;
    align-items: center;
    gap: 0.6rem;
}

.switch {
    position: relative;
    display: inline-block;
    width: 44px;
    height: 24px;
    flex-shrink: 0;
}

.switch input {
    opacity: 0;
    width: 0;
    height: 0;
}

.slider {
    position: absolute;
    cursor: pointer;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: #4b5563;
    transition: .4s;
    border-radius: 24px;
    border: 1px solid #6b7280;
}

.slider:before {
    position: absolute;
    content: "";
    height: 18px;
    width: 18px;
    left: 2px;
    bottom: 2px;
    background-color: white;
    transition: .4s;
    border-radius: 50%;
}

input:checked + .slider {
    background-color: #10b981;
    border-color: #10b981;
}

input:checked + .slider:before {
    transform: translateX(20px);
}

.switch-text {
    font-size: 0.75rem;
    color: #ffffff;
    font-weight: 500;
    white-space: nowrap;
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

/* Navigation buttons (prev, next, repeat, full-text) - consistent dark style */
.nav-btn:not(.play-btn) {
    background: #4b5563;
    color: #ffffff;
    border-color: #6b7280;
}

.nav-btn:not(.play-btn):hover:not(:disabled) {
    background: #6b7280;
    border-color: #9ca3af;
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

    0%,
    100% {
        opacity: 1;
    }

    50% {
        opacity: 0.8;
    }
}
</style>

