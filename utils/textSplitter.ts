/**
 * Split text into sentences based on punctuation.
 * Handles common abbreviations to avoid incorrect splits.
 * 
 * @param text The text to split
 * @returns Array of sentences
 */
export function splitIntoSentences(text: string): string[] {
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

