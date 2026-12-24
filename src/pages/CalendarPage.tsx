import { useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import type { CalendarEvent, EventType } from '../types'
import { EVENT_TYPES, TONE_STYLES } from '../lib/defaults'
import { cn, daysUntil, formatNiceDate, getNextOccurrence } from '../lib/utils'
import {
  ConfirmDialog,
  FavouriteButton,
  Modal,
  PrimaryButton,
  SectionHeader,
  SoftButton,
} from '../components/ui'
import { AuthorPill } from '../components/AuthorPill'

export function CalendarPage() {
  const { calendarEvents, saveEvent, deleteEvent, isFavourite, toggleFavourite } = useData()
  const { notify } = useToast()

  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()))
  const [selectedDay, setSelectedDay] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [toDelete, setToDelete] = useState<CalendarEvent | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [eventType, setEventType] = useState<EventType>('event')
  const [eventDate, setEventDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [eventTime, setEventTime] = useState('')
  const [isAllDay, setIsAllDay] = useState(true)
  const [isRecurring, setIsRecurring] = useState(false)
  const [location, setLocation] = useState('')
  const [color, setColor] = useState<CalendarEvent['color']>('rose')
  const [reminderDays, setReminderDays] = useState(3)
  const [busy, setBusy] = useState(false)

  function openNew(dateStr?: string) {
    setEditing(null)
    setTitle('')
    setDescription('')
    setEventType('plan')
    setEventDate(dateStr || selectedDay)
    setEventTime('')
    setIsAllDay(true)
    setIsRecurring(false)
    setLocation('')
    setColor('rose')
    setReminderDays(3)
    setModalOpen(true)
  }

  function openEdit(ev: CalendarEvent) {
    setEditing(ev)
    setTitle(ev.title)
    setDescription(ev.description)
    setEventType(ev.event_type)
    setEventDate(ev.event_date)
    setEventTime(ev.event_time || '')
    setIsAllDay(ev.is_all_day)
    setIsRecurring(ev.is_recurring_yearly)
    setLocation(ev.location)
    setColor(ev.color)
    setReminderDays(ev.reminder_days_before)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    try {
      await saveEvent(
        {
          title: title.trim(),
          description: description.trim(),
          event_type: eventType,
          event_date: eventDate,
          end_date: null,
          event_time: isAllDay ? null : eventTime || null,
          is_all_day: isAllDay,
          is_recurring_yearly: isRecurring,
          location: location.trim(),
          color,
          reminder_days_before: reminderDays,
        },
        editing?.id,
      )
      notify(editing ? 'Updated date 📅' : 'Added to our calendar ♡')
      setSelectedDay(eventDate)
      setModalOpen(false)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save event', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteEvent(toDelete.id)
      notify('Removed event')
      setToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const gridDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth))
    const end = endOfWeek(endOfMonth(currentMonth))
    return eachDayOfInterval({ start, end })
  }, [currentMonth])

  function eventsForDay(day: Date): CalendarEvent[] {
    const key = format(day, 'yyyy-MM-dd')
    const mmdd = format(day, 'MM-dd')
    return calendarEvents.filter(
      (ev) => ev.event_date === key || (ev.is_recurring_yearly && ev.event_date.slice(5) === mmdd),
    )
  }

  const selectedDayDate = useMemo(
    () => new Date(`${selectedDay}T12:00:00`),
    [selectedDay],
  )
  const dayEvents = useMemo(
    () => eventsForDay(selectedDayDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDayDate, calendarEvents],
  )

  // Active in-app reminders
  const reminders = useMemo(() => {
    return calendarEvents
      .map((ev) => {
        const next = getNextOccurrence(ev.event_date, ev.is_recurring_yearly)
        const d = daysUntil(next)
        return { event: ev, next, days: d }
      })
      .filter((x) => x.days >= 0 && x.days <= x.event.reminder_days_before)
      .sort((a, b) => a.days - b.days)
  }, [calendarEvents])

  const upcomingList = useMemo(() => {
    return calendarEvents
      .map((ev) => {
        const next = getNextOccurrence(ev.event_date, ev.is_recurring_yearly)
        return { event: ev, next, days: daysUntil(next) }
      })
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, 6)
  }, [calendarEvents])

  return (
    <div>
      <SectionHeader
        emoji="📅"
        title="Calendar"
        subtitle="Birthdays, anniversaries, plans, adventures, and every important date worth celebrating."
        accentTone="rose"
        action={
          <PrimaryButton onClick={() => openNew(selectedDay)}>
            <Plus className="h-4 w-4" />
            Add date
          </PrimaryButton>
        }
      />

      {/* Upcoming Reminders Banner */}
      {reminders.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#ead5a1] bg-[#fcf4df] px-4 py-3 text-xs text-[#755723]">
          <Bell className="h-4 w-4 shrink-0 text-[#b88b3a]" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {reminders.map(({ event, days }) => (
              <span key={event.id} className="font-semibold">
                {EVENT_TYPES.find((t) => t.value === event.event_type)?.icon} <strong>{event.title}</strong>{' '}
                — {days === 0 ? 'today!' : days === 1 ? 'tomorrow!' : `in ${days} days`}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Monthly Calendar Grid */}
        <section className="scrap-card p-4 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-hand text-3xl font-bold text-[#4a3f3a]">
              {format(currentMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentMonth(startOfMonth(new Date()))}
                className="rounded-full border border-[#e6d9c7] bg-[#fdf8f1] px-3 py-1 text-xs font-bold text-[#6d5e57] hover:bg-[#efe4d3]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fffdf9] hover:bg-[#f4dfde]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fffdf9] hover:bg-[#f4dfde]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-bold uppercase tracking-wider text-[#9b897f]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {gridDays.map((day) => {
              const key = format(day, 'yyyy-MM-dd')
              const inMonth = isSameMonth(day, currentMonth)
              const selected = key === selectedDay
              const today = isToday(day)
              const evs = eventsForDay(day)

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDay(key)}
                  className={cn(
                    'flex min-h-[58px] flex-col items-center justify-start rounded-2xl border p-1.5 text-xs transition sm:min-h-[72px] sm:items-start sm:p-2',
                    selected
                      ? 'border-[#c98289] bg-[#f4dfde]/75 shadow-sm'
                      : today
                        ? 'border-[#e3bc6e] bg-[#faf0d7]/65'
                        : inMonth
                          ? 'border-[#f0e6d8] bg-[#fffdf9] hover:border-[#e6c2c0] hover:bg-[#fdf8f1]'
                          : 'border-transparent bg-[#f7f0e6]/45 text-[#b5a399]',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
                      today && 'bg-[#c98289] text-white',
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                  {evs.length > 0 && (
                    <div className="mt-1 flex flex-wrap justify-center gap-1 sm:justify-start">
                      {evs.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={cn(
                            'h-2 w-2 rounded-full sm:hidden',
                            TONE_STYLES[ev.color].dot,
                          )}
                        />
                      ))}
                      {evs.slice(0, 2).map((ev) => (
                        <span
                          key={`lbl-${ev.id}`}
                          className={cn(
                            'hidden max-w-full truncate rounded px-1 py-0.5 text-[9.5px] font-bold sm:inline',
                            TONE_STYLES[ev.color].bg,
                            TONE_STYLES[ev.color].text,
                          )}
                        >
                          {ev.title}
                        </span>
                      ))}
                      {evs.length > 2 && (
                        <span className="hidden text-[9px] font-bold text-[#8c786e] sm:inline">
                          +{evs.length - 2}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* Side Panel: Selected Day + Upcoming */}
        <div className="space-y-5">
          <section className="scrap-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#9b897f]">
                  Selected day
                </p>
                <h3 className="font-hand text-2xl font-bold text-[#4a3f3a]">
                  {formatNiceDate(selectedDay)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openNew(selectedDay)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4dfde] text-[#84454c] transition hover:bg-[#ecd0ce]"
                title="Add event on this day"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {dayEvents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#e3d2bc] bg-[#fdf8f1] p-4 text-center text-xs text-[#87766e]">
                Nothing planned on this day yet.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {dayEvents.map((ev) => {
                  const meta = EVENT_TYPES.find((t) => t.value === ev.event_type)
                  const s = TONE_STYLES[ev.color]
                  return (
                    <li
                      key={ev.id}
                      className={cn('rounded-2xl border p-3.5', s.bg, s.border)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className={cn('text-[10.5px] font-bold uppercase tracking-wider', s.text)}>
                            {meta?.icon} {meta?.label}
                            {ev.is_recurring_yearly && ' · Yearly'}
                          </p>
                          <h4 className="mt-0.5 text-sm font-bold text-[#4a3f3a]">{ev.title}</h4>
                        </div>
                        <FavouriteButton
                          active={isFavourite('calendar_event', ev.id)}
                          onClick={() => void toggleFavourite('calendar_event', ev.id)}
                        />
                      </div>
                      {ev.description && (
                        <p className="mt-1.5 text-xs text-[#5f5048]">{ev.description}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6d5e57]">
                        {!ev.is_all_day && ev.event_time && <span>🕒 {ev.event_time.slice(0, 5)}</span>}
                        {ev.location && (
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" /> {ev.location}
                          </span>
                        )}
                        {ev.is_recurring_yearly && (
                          <span className="inline-flex items-center gap-0.5">
                            <Repeat className="h-3 w-3" /> Repeats yearly
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <AuthorPill authorId={ev.created_by} prefix="by" className="bg-white/75 border-black/10" />
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(ev)}
                            className="rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-bold text-[#5b4d46] hover:bg-white"
                          >
                            <Pencil className="inline h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(ev)}
                            className="rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-bold text-[#9e4f56] hover:bg-white"
                          >
                            <Trash2 className="inline h-3 w-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="scrap-card p-5">
            <h3 className="mb-3 font-hand text-2xl font-bold text-[#4a3f3a]">Coming up next</h3>
            {upcomingList.length === 0 ? (
              <p className="text-xs text-[#87766e]">Add a birthday, anniversary, or weekend plan.</p>
            ) : (
              <ul className="space-y-2">
                {upcomingList.map(({ event, next, days }) => (
                  <li
                    key={event.id}
                    onClick={() => {
                      const dStr = format(next, 'yyyy-MM-dd')
                      setSelectedDay(dStr)
                      setCurrentMonth(startOfMonth(next))
                    }}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#f0e6d8] bg-[#fffdf9] px-3 py-2 text-xs transition hover:border-[#e6c2c0]"
                  >
                    <span className="truncate font-bold text-[#4a3f3a]">
                      {EVENT_TYPES.find((t) => t.value === event.event_type)?.icon} {event.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#faf0d7] px-2 py-0.5 text-[10px] font-bold text-[#8c6724]">
                      {days === 0 ? 'Today' : `${days}d`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Date' : 'Save a Special Date 📅'}
        subtitle="Birthdays, anniversaries, cozy plans & reminders."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Our Anniversary, Café Date, Birthday..."
              className="scrap-input"
              required
              autoFocus
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Type
              </label>
              <select
                value={eventType}
                onChange={(e) => {
                  const val = e.target.value as EventType
                  setEventType(val)
                  const meta = EVENT_TYPES.find((t) => t.value === val)
                  if (meta) setColor(meta.color)
                  if (val === 'birthday' || val === 'anniversary') setIsRecurring(true)
                }}
                className="scrap-input"
              >
                {EVENT_TYPES.map((ev) => (
                  <option key={ev.value} value={ev.value}>
                    {ev.icon} {ev.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Date *
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="scrap-input"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#6d5e57]">
              <input
                type="checkbox"
                checked={isAllDay}
                onChange={(e) => setIsAllDay(e.target.checked)}
                className="h-4 w-4 accent-[#c98289]"
              />
              All day
            </label>
            {!isAllDay && (
              <input
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className="scrap-input w-36"
              />
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#6d5e57]">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="h-4 w-4 accent-[#c98289]"
              />
              Repeats every year
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Location (optional)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Where?"
                className="scrap-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Remind me (days before)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={reminderDays}
                onChange={(e) => setReminderDays(Number(e.target.value))}
                className="scrap-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Gift ideas, reservations, or little reminders..."
              className="scrap-input resize-none"
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Sticker color
            </p>
            <div className="flex gap-2">
              {(['rose', 'sage', 'honey', 'lavender', 'terracotta', 'sky'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    'h-7 w-7 rounded-full border-2 transition',
                    TONE_STYLES[c].dot,
                    color === c ? 'scale-110 border-[#4a3f3a]' : 'border-white shadow-sm',
                  )}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <SoftButton onClick={() => setModalOpen(false)}>Cancel</SoftButton>
            <PrimaryButton type="submit" disabled={busy}>
              {busy ? 'Saving...' : editing ? 'Save changes' : 'Save date 📅'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this date?"
        message={`Remove "${toDelete?.title}" from the calendar?`}
        isBusy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
