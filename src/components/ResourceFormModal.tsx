import { useState } from 'react'
import { Paperclip, X } from 'lucide-react'
import type { ResourceItem, ResourceSection, ResourceType } from '../types'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import {
  extractGoogleDriveId,
  formatFileSize,
  isGoogleDriveUrl,
  isValidHttpUrl,
  normalizeUrl,
  parseTagsInput,
} from '../lib/utils'
import { Modal, PrimaryButton, SectionCategorySelect, SoftButton } from './ui'

const SECTION_TYPES: Record<ResourceSection, { value: ResourceType; label: string }[]> = {
  study: [
    { value: 'website', label: 'Website' },
    { value: 'drive', label: 'Google Drive Link' },
    { value: 'pdf', label: 'PDF' },
    { value: 'course', label: 'Course / Tutorial' },
    { value: 'video', label: 'Video' },
    { value: 'book', label: 'Book' },
    { value: 'other', label: 'Other' },
  ],
  reading: [
    { value: 'website', label: 'Reading Website' },
    { value: 'book', label: 'Online Book' },
    { value: 'article', label: 'Article' },
    { value: 'blog', label: 'Blog' },
    { value: 'pdf', label: 'PDF' },
    { value: 'other', label: 'Other' },
  ],
  websites: [
    { value: 'website', label: 'Website' },
    { value: 'video', label: 'Movie / Streaming' },
    { value: 'course', label: 'Educational' },
    { value: 'other', label: 'Tool / Other' },
  ],
  drive: [
    { value: 'folder', label: 'Shared Folder' },
    { value: 'pdf', label: 'PDF' },
    { value: 'document', label: 'Document / Slides / Sheet' },
    { value: 'video', label: 'Video / Recording' },
    { value: 'drive', label: 'Other Drive File' },
  ],
}

function ResourceFormInner({
  onClose,
  section,
  editing,
}: {
  onClose: () => void
  section: ResourceSection
  editing?: ResourceItem | null
}) {
  const { categories, saveResource, addCategory, uploadSmallFile } = useData()
  const { notify } = useToast()

  const defaultCat = editing
    ? editing.category_id || ''
    : categories.find((c) => c.section === section)?.id || ''

  const [title, setTitle] = useState(editing?.title || '')
  const [url, setUrl] = useState(editing?.url || '')
  const [resourceType, setResourceType] = useState<ResourceType>(
    editing?.resource_type || (section === 'drive' ? 'folder' : 'website'),
  )
  const [categoryId, setCategoryId] = useState(defaultCat)
  const [description, setDescription] = useState(editing?.description || '')
  const [tagsRaw, setTagsRaw] = useState(editing ? editing.tags.join(', ') : '')
  const [attachmentPath, setAttachmentPath] = useState<string | null>(editing?.attachment_path || null)
  const [attachmentName, setAttachmentName] = useState<string | null>(editing?.attachment_name || null)
  const [attachmentSize, setAttachmentSize] = useState<number | null>(editing?.attachment_size || null)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const uploaded = await uploadSmallFile(file, 'resources')
      setAttachmentPath(uploaded.path || null)
      setAttachmentName(uploaded.name)
      setAttachmentSize(uploaded.size)
      if (!url && uploaded.url && !uploaded.url.startsWith('data:')) {
        setUrl(uploaded.url)
      }
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''))
      notify(`Attached "${file.name}"`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please add a title.')
      return
    }
    if (url.trim() && !isValidHttpUrl(url)) {
      setError('Please enter a valid web link (starting with https:// or a domain name).')
      return
    }
    if (section === 'drive' && url.trim() && !isGoogleDriveUrl(url)) {
      setError('Tip: This looks like a non-Drive link. Paste a drive.google.com or docs.google.com URL.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const normalized = url.trim() ? normalizeUrl(url) : null
      await saveResource(
        {
          section,
          title: title.trim(),
          url: normalized,
          resource_type: resourceType,
          description: description.trim(),
          category_id: categoryId || null,
          drive_file_id: extractGoogleDriveId(normalized),
          attachment_path: attachmentPath,
          attachment_name: attachmentName,
          attachment_size: attachmentSize,
          thumbnail_url: null,
          tags: parseTagsInput(tagsRaw),
        },
        editing?.id,
      )
      notify(editing ? 'Updated resource ♡' : 'Saved to our collection ♡')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save resource.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#e6c2c0] bg-[#fdf2f1] px-3.5 py-2.5 text-sm text-[#8a454c]">
          {error}
        </div>
      )}
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
          Title *
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            section === 'drive'
              ? 'e.g. Semester 5 OS Notes Folder'
              : section === 'reading'
                ? 'e.g. Favorite Essay Collection'
                : 'e.g. Striver A2Z DSA Sheet'
          }
          className="scrap-input"
          required
          autoFocus
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
          {section === 'drive' ? 'Google Drive URL' : 'Website / Drive URL'}
        </label>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={
            section === 'drive'
              ? 'https://drive.google.com/drive/folders/...'
              : 'https://...'
          }
          className="scrap-input"
        />
        {url && isGoogleDriveUrl(url) && (
          <p className="mt-1 text-xs font-semibold text-[#5c7852]">
            ☁️ Google Drive link recognized — opens straight in Drive!
          </p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SectionCategorySelect
          section={section}
          categories={categories}
          value={categoryId}
          onChange={setCategoryId}
          onQuickCreate={async (name) => {
            const cat = await addCategory(section, name, '📌', 'rose')
            setCategoryId(cat.id)
            notify(`Created "${cat.name}"`)
          }}
        />
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
            Type
          </label>
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as ResourceType)}
            className="scrap-input"
          >
            {SECTION_TYPES[section].map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
          Description
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Why is this worth saving? Little thoughts or chapter notes..."
          className="scrap-input resize-none"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
          Tags (comma separated)
        </label>
        <input
          type="text"
          value={tagsRaw}
          onChange={(e) => setTagsRaw(e.target.value)}
          placeholder="e.g. exam, helpful, cozy, favorite"
          className="scrap-input"
        />
      </div>

      {section !== 'drive' && section !== 'websites' && (
        <div className="rounded-2xl border border-dashed border-[#d9c7b2] bg-[#faf4ea] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[#6d5e57]">
              <Paperclip className="h-4 w-4 text-[#b86f76]" />
              <span>Optional small PDF/image upload (max 5 MB). Use Drive for large files.</span>
            </div>
            <label className="cursor-pointer rounded-full border border-[#e6d9c7] bg-[#fffcf7] px-3 py-1 text-xs font-bold text-[#5b4d46] transition hover:bg-[#f4dfde]">
              {uploading ? 'Uploading...' : 'Attach file'}
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
            </label>
          </div>
          {attachmentName && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#e4eae0] px-3 py-1 text-xs font-semibold text-[#4c6044]">
              <span>{attachmentName}</span>
              {attachmentSize ? <span className="opacity-70">({formatFileSize(attachmentSize)})</span> : null}
              <button
                type="button"
                onClick={() => {
                  setAttachmentName(null)
                  setAttachmentPath(null)
                  setAttachmentSize(null)
                }}
                aria-label="Remove attachment"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2.5 pt-2">
        <SoftButton onClick={onClose}>Cancel</SoftButton>
        <PrimaryButton type="submit" disabled={busy || uploading}>
          {busy ? 'Saving...' : editing ? 'Save changes' : 'Save resource ♡'}
        </PrimaryButton>
      </div>
    </form>
  )
}

export function ResourceFormModal({
  open,
  onClose,
  section,
  editing,
}: {
  open: boolean
  onClose: () => void
  section: ResourceSection
  editing?: ResourceItem | null
}) {
  const sectionLabel =
    section === 'study'
      ? 'Study Resource'
      : section === 'reading'
        ? 'Reading Pick'
        : section === 'drive'
          ? 'Google Drive Link'
          : 'Website & Resource'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Edit ${sectionLabel}` : `Add ${sectionLabel}`}
      subtitle={
        section === 'drive'
          ? 'Links stay safely in Google Drive — we never duplicate large files into Supabase.'
          : 'Save the link, add a note, and organize it with tags.'
      }
    >
      {open && (
        <ResourceFormInner
          key={editing?.id || `new-${section}`}
          onClose={onClose}
          section={section}
          editing={editing}
        />
      )}
    </Modal>
  )
}
