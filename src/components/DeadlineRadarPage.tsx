import {
  Bell,
  Calendar,
  CalendarPlus,
  Check,
  Download,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type {
  AgreementDocument,
  DeadlineItem,
  ReminderItem,
} from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { downloadDeadlineIcs } from '../lib/pdfExport.ts';
import { ClauseEmptyState, TrustLabel } from './RiskUI.tsx';

interface DeadlineRadarPageProps {
  document: AgreementDocument | null;
  reminders: ReminderItem[];
  onRemindersChange: (reminders: ReminderItem[]) => void;
  onNavigateUpload: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function DeadlineRadarPage({
  document,
  reminders,
  onRemindersChange,
  onNavigateUpload,
  onNotify,
}: DeadlineRadarPageProps) {
  const [viewMode, setViewMode] = useState<'timeline' | 'calendar'>('timeline');
  const [timeFilter, setTimeFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);

  const deadlines = document?.analysis.deadlines || [];
  const filteredDeadlines = useMemo(() => {
    return deadlines.filter((d) => {
      if (timeFilter === 'all') return true;
      if (timeFilter === 'past') return Boolean(d.date && d.date < todayStr) || d.isPast;
      return !d.date || d.date >= todayStr;
    });
  }, [deadlines, timeFilter, todayStr]);

  const docReminders = document
    ? reminders.filter((r) => r.documentId === document.id)
    : reminders;

  // Group dated deadlines by YYYY-MM for calendar overview
  const calendarGroups = useMemo(() => {
    const map = new Map<string, DeadlineItem[]>();
    for (const d of deadlines) {
      if (!d.date) continue;
      const key = d.date.slice(0, 7);
      const list = map.get(key) || [];
      list.push(d);
      map.set(key, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [deadlines]);

  function openGoogleCalendarUrl(d: DeadlineItem) {
    if (!d.date || !document) return;
    const compact = d.date.replace(/-/g, '');
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: `${d.title} — ${document.name}`,
      dates: `${compact}/${compact}`,
      details: `${d.relativeRule} (Source: Page ${d.page})`,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  async function handleCreateReminder(e: FormEvent) {
    e.preventDefault();
    if (!document) return;
    if (!title.trim() || !dueDate) {
      onNotify('error', 'Please enter a reminder title and pick a date.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.createReminder({
        documentId: document.id,
        title: title.trim(),
        dueDate,
        note: note.trim(),
      });
      onRemindersChange([...reminders, res.reminder].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
      setTitle('');
      setDueDate('');
      setNote('');
      onNotify('success', 'Reminder saved.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not save reminder.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(rem: ReminderItem) {
    try {
      const res = await api.toggleReminder(rem.id, !rem.completed);
      onRemindersChange(reminders.map((r) => (r.id === rem.id ? res.reminder : r)));
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update reminder.');
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteReminder(id);
      onRemindersChange(reminders.filter((r) => r.id !== id));
      onNotify('info', 'Reminder deleted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not delete reminder.');
    }
  }

  if (!document) {
    return (
      <ClauseEmptyState
        title="Select an agreement for Deadline Radar"
        description="Upload or open a rental agreement to inspect extracted start dates, notice periods, renewal windows, and deposit timelines."
        actionLabel="Upload Agreement"
        onAction={onNavigateUpload}
        icon={<Calendar className="w-5 h-5" />}
      />
    );
  }

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6D28D9] mb-1">
            Deadline Radar · {document.name}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
            Important Dates &amp; Reminders
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Only dates and timelines supported by your agreement appear here. Missing deadlines are marked clearly.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              viewMode === 'timeline'
                ? 'bg-white text-[#0F1D3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F1D3A]'
            }`}
          >
            Timeline
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              viewMode === 'calendar'
                ? 'bg-white text-[#0F1D3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F1D3A]'
            }`}
          >
            Calendar View
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {viewMode === 'timeline' ? (
            <>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['all', 'upcoming', 'past'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTimeFilter(t)}
                    className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      timeFilter === t
                        ? 'bg-white text-[#0F1D3A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0F1D3A]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {filteredDeadlines.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No deadlines match this filter.
                  </p>
                ) : (
                  filteredDeadlines.map((d) => {
                    const isPast = Boolean(d.date && d.date < todayStr) || d.isPast;
                    const gcalUrl = openGoogleCalendarUrl(d);

                    return (
                      <div key={d.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="font-mono text-xs font-semibold text-[#6D28D9] tabular-nums">
                              {d.displayDate}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="text-xs text-slate-500 tabular-nums">
                              Page {d.page}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span
                              className={`text-xs font-medium ${
                                !d.date
                                  ? 'text-slate-500'
                                  : isPast
                                    ? 'text-slate-500'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {!d.date ? 'No fixed date' : isPast ? 'Past' : 'Upcoming'}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-[#0F1D3A]">
                            {d.title}
                          </h3>
                          <p className="text-sm text-slate-600">{d.relativeRule}</p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                            <TrustLabel status={d.trustStatus} />
                            {d.sourceQuote && (
                              <span className="text-xs italic text-slate-500">
                                &ldquo;{d.sourceQuote}&rdquo;
                              </span>
                            )}
                          </div>
                        </div>

                        {d.date && (
                          <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setTitle(d.title);
                                setDueDate(d.date);
                                setNote(d.relativeRule);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                            >
                              <Bell className="w-3.5 h-3.5" />
                              Remind Me
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadDeadlineIcs(d, document.name)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6D28D9] hover:bg-[#F5F3FF] rounded-md cursor-pointer whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Export .ics
                            </button>
                            {gcalUrl && (
                              <a
                                href={gcalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-[#0F1D3A] whitespace-nowrap"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Google Calendar
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {calendarGroups.length === 0 ? (
                <div className="sm:col-span-2 bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                  No explicit calendar dates found in this agreement.
                </div>
              ) : (
                calendarGroups.map(([monthKey, items]) => {
                  const [yr, mo] = monthKey.split('-');
                  const monthLabel = new Date(
                    Number(yr),
                    Number(mo) - 1,
                    1
                  ).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
                  return (
                    <div
                      key={monthKey}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                    >
                      <div className="px-4 py-3 bg-[#0F1D3A] text-white text-sm font-semibold">
                        {monthLabel}
                      </div>
                      <div className="divide-y divide-slate-200">
                        {items.map((d) => (
                          <div key={d.id} className="p-4 flex items-start gap-3">
                            <div className="w-10 text-center shrink-0">
                              <p className="font-mono text-lg font-bold text-[#6D28D9] tabular-nums leading-none">
                                {d.date.slice(8, 10)}
                              </p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0F1D3A]">
                                {d.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {d.relativeRule}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Right: Create Reminder + Saved Reminders */}
        <div className="lg:col-span-4 space-y-5">
          <form
            onSubmit={handleCreateReminder}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <CalendarPlus className="w-4.5 h-4.5 text-[#6D28D9]" />
              <h2 className="text-sm font-semibold text-[#0F1D3A]">
                Create Reminder
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Reminder Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Send renewal notice"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Note (Optional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Extra checklist detail..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Reminder'}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-[#0F1D3A]">
                Saved Reminders ({docReminders.length})
              </h3>
            </div>
            {docReminders.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No reminders saved for this document yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {docReminders.map((rem) => (
                  <div key={rem.id} className="p-4 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggle(rem)}
                      aria-label={rem.completed ? 'Mark incomplete' : 'Mark complete'}
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                        rem.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 hover:border-[#6D28D9]'
                      }`}
                    >
                      {rem.completed && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          rem.completed
                            ? 'line-through text-slate-400'
                            : 'text-[#0F1D3A]'
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="font-mono text-xs text-[#6D28D9] tabular-nums mt-0.5">
                        {rem.dueDate}
                      </p>
                      {rem.note && (
                        <p className="text-xs text-slate-500 mt-1">{rem.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(rem.id)}
                      aria-label="Delete reminder"
                      className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
