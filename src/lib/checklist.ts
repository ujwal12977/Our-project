export interface ChecklistEntry {
  id: string
  text: string
  done: boolean
}

const CHECKBOX_LINE_RE = /^\s*[-*]\s*\[([ xX])\]\s+(.*)$/

export function parseDescriptionWithChecklist(raw: string | null | undefined): {
  note: string
  items: ChecklistEntry[]
} {
  if (!raw) return { note: '', items: [] }
  const lines = raw.replace(/\r\n/g, '\n').split('\n')
  const noteLines: string[] = []
  const items: ChecklistEntry[] = []

  lines.forEach((line, idx) => {
    const m = line.match(CHECKBOX_LINE_RE)
    if (m) {
      const text = m[2].trim()
      if (text) {
        items.push({
          id: `chk-${idx}-${text.slice(0, 12)}`,
          done: m[1].toLowerCase() === 'x',
          text,
        })
      }
    } else {
      noteLines.push(line)
    }
  })

  return {
    note: noteLines.join('\n').trim(),
    items,
  }
}

export function serializeDescriptionWithChecklist(
  note: string,
  items: ChecklistEntry[],
): string {
  const cleanNote = note.trim()
  const cleanItems = items
    .map((it) => ({ ...it, text: it.text.trim() }))
    .filter((it) => it.text.length > 0)
    .map((it) => `- [${it.done ? 'x' : ' '}] ${it.text}`)

  if (cleanNote && cleanItems.length > 0) {
    return `${cleanNote}\n\n${cleanItems.join('\n')}`
  }
  if (cleanItems.length > 0) {
    return cleanItems.join('\n')
  }
  return cleanNote
}
