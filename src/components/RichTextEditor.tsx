import { useEffect } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Highlight from '@tiptap/extension-highlight'
import Placeholder from '@tiptap/extension-placeholder'
import {
  Bold,
  Heading2,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react'
import { cn } from '../lib/utils'

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write something from the heart...',
}: {
  value: string
  onChange: (html: string, plainText: string) => void
  placeholder?: string
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Highlight,
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'tiptap-editor px-4 py-3.5',
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML(), ed.getText())
    },
  })

  // Sync external reset/edit selection cleanly
  useEffect(() => {
    if (!editor) return
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false })
    }
  }, [value, editor])

  if (!editor) return null

  const tools = [
    {
      label: 'Bold',
      icon: Bold,
      active: editor.isActive('bold'),
      action: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: 'Italic',
      icon: Italic,
      active: editor.isActive('italic'),
      action: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: 'Underline',
      icon: UnderlineIcon,
      active: editor.isActive('underline'),
      action: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      label: 'Strikethrough',
      icon: Strikethrough,
      active: editor.isActive('strike'),
      action: () => editor.chain().focus().toggleStrike().run(),
    },
    {
      label: 'Highlight',
      icon: Highlighter,
      active: editor.isActive('highlight'),
      action: () => editor.chain().focus().toggleHighlight().run(),
    },
    {
      label: 'Heading',
      icon: Heading2,
      active: editor.isActive('heading', { level: 2 }),
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: 'Bullet List',
      icon: List,
      active: editor.isActive('bulletList'),
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: 'Numbered List',
      icon: ListOrdered,
      active: editor.isActive('orderedList'),
      action: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: 'Quote',
      icon: Quote,
      active: editor.isActive('blockquote'),
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
  ]

  return (
    <div className="overflow-hidden rounded-2xl border-[1.5px] border-[#e6d9c7] bg-[#fffdf9] focus-within:border-[#d99b9b] focus-within:ring-3 focus-within:ring-[#d99b9b]/20">
      <div className="flex flex-wrap items-center gap-1 border-b border-[#efe4d3] bg-[#faf3e8] px-2.5 py-2">
        {tools.map(({ label, icon: Icon, active, action }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            onClick={action}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg transition',
              active
                ? 'bg-[#f4dfde] text-[#8e4b52] shadow-inner'
                : 'text-[#6d5e57] hover:bg-[#efe4d3] hover:text-[#4a3f3a]',
            )}
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
        <div className="mx-1 h-5 w-px bg-[#dfd0ba]" />
        <button
          type="button"
          title="Undo"
          aria-label="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6d5e57] transition hover:bg-[#efe4d3] disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Redo"
          aria-label="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6d5e57] transition hover:bg-[#efe4d3] disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>
      </div>
      <div className="paper-lined max-h-[340px] overflow-y-auto">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
