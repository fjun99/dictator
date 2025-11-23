<script setup lang="ts">
import { computed } from 'vue'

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
</script>

<template>
  <div class="slidev-layout dictate-layout">
    <div class="dictate-content">
      <template v-for="(block, index) in parsedContent" :key="index">
        <p v-if="block.type === 'paragraph'" class="dictate-paragraph">
          {{ block.content.join(' ') }}
        </p>
        <ul v-else-if="block.type === 'list'" class="dictate-list">
          <li v-for="(item, itemIndex) in block.content" :key="itemIndex">
            {{ item }}
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>

<style scoped>
.dictate-content {
  padding: 2rem;
  max-width: 100%;
}

.dictate-paragraph {
  margin-bottom: 1.5rem;
  line-height: 1.6;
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
</style>
