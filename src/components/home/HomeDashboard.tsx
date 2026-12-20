import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  Grid2x2,
  List,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  User,
  Wallet,
  Zap,
} from 'lucide-react';
import { DashboardSections, MainTab, MoreSection, Note } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDate, formatGreeting, todayISO } from '../../lib/utils';
import { getContrastText } from '../../lib/palette';
import { WidgetCard } from '../widgets/WidgetCard';
import { Modal } from '../ui/Modal';
import { QuickCreateType } from '../layout/AppShell';
import calmHeroImg from '../../assets/images/character_calm_hero_1797757538466.jpg';
import notesIdeaImg from '../../assets/images/character_notes_idea_1797757538471.jpg';
import tasksFlowImg from '../../assets/images/character_tasks_flow_1797757539581.jpg';
import remindersBellImg from '../../assets/images/character_reminders_bell_1797757539037.jpg';

interface HomeDashboardProps {
  onOpenNote: (note: Note) => void;
  onNavigateTab: (tab: MainTab) => void;
  onNavigateMore: (section: MoreSection) => void;
  onQuickCreate: (type: QuickCreateType) => void;
}

type HomeFilter = 'all' | 'notes' | 'tasks' | 'reminders';

export function HomeDashboard({
  onOpenNote,
  onNavigateTab,
  onNavigateMore,
  onQuickCreate,
}: HomeDashboardProps) {
  const {
    notes,
    tasks,
    reminders,
    expenses,
    prefs,
    updatePrefs,
    updateTask,
    createNote,
    showToast,
  } = useNotebook();
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [quickCaptureText, setQuickCaptureText] = useState('');
  const [homeFilter, setHomeFilter] = useState<HomeFilter>('all');

  const today = todayISO();
  const monthPrefix = today.slice(0, 7);
  const activeNotes = useMemo(() => notes.filter((n) => !n.deleted && !n.archived), [notes]);
  const recentNotes = activeNotes.slice(0, 6);
  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 5);
  const upcomingReminders = reminders.filter((r) => r.status === 'pending').slice(0, 4);
  const pinnedWidgets = prefs.widgets.filter((w) => w.pinnedToHome && w.id !== 'habitTracker');
  const monthSpend = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith(monthPrefix))
        .reduce((s, e) => s + e.amount, 0),
    [expenses, monthPrefix]
  );
  const completedTasksCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const taskProgressPct = tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference - (taskProgressPct / 100) * ringCircumference;

  const dateLine = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = quickCaptureText.trim();
    if (!text) return;
    await createNote({
      title: text.slice(0, 60),
      content: `<p>${text.replace(/\n/g, '<br/>')}</p>`,
      noteType: 'text',
      folder: 'General',
    });
    setQuickCaptureText('');
    showToast('Saved to Notes');
  };

  const toggleSection = (key: keyof DashboardSections) => {
    updatePrefs({
      dashboardSections: {
        ...prefs.dashboardSections,
        [key]: !prefs.dashboardSections[key],
      },
    });
  };

  const showNotes = prefs.dashboardSections.recentNotes && (homeFilter === 'all' || homeFilter === 'notes');
  const showTasks = prefs.dashboardSections.pendingTasks && (homeFilter === 'all' || homeFilter === 'tasks');
  const showReminders =
    prefs.dashboardSections.upcomingReminders && (homeFilter === 'all' || homeFilter === 'reminders');

  return (
    <div className="space-y-6 nb-animate-in">
      {/* Calm Header mirroring the attached design */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
            {formatGreeting(prefs.name)}
          </h1>
          <p className="text-xs opacity-65 mt-1.5 font-mono-num">{dateLine}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => updatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })}
            aria-label="Toggle theme"
            className="lg:hidden nb-surface min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center cursor-pointer"
          >
            {prefs.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            title="Customize dashboard"
            aria-label="Customize dashboard"
            className="relative z-10 nb-surface min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center cursor-pointer touch-manipulation"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateMore('settings')}
            aria-label="Profile and settings"
            className="nb-surface min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center overflow-hidden cursor-pointer border-2 border-[#C0E6BA]"
          >
            {prefs.photoUrl ? (
              <img src={prefs.photoUrl} alt="Profile" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-[#4CA771] dark:text-[#C0E6BA]" />
            )}
          </button>
        </div>
      </div>

      {/* Serene Pill Filter Tabs (mirroring "For you / Featured / Older" in the reference) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['all', 'For you'],
              ['notes', 'Notes'],
              ['tasks', 'Tasks'],
              ['reminders', 'Reminders'],
            ] as [HomeFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setHomeFilter(key)}
              className={`min-h-[36px] px-4 rounded-full text-xs transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                homeFilter === key
                  ? 'nb-pill-active font-semibold'
                  : 'opacity-60 hover:opacity-100 font-medium'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-mono-num">
          <button
            type="button"
            onClick={() => onNavigateMore('expenses')}
            className="nb-surface rounded-full px-3.5 py-1.5 flex items-center gap-1.5 cursor-pointer nb-card-lift"
          >
            <Wallet className="w-3.5 h-3.5 text-[#4CA771]" />
            <span className="font-semibold">₹{monthSpend.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
            <span className="opacity-55">this month</span>
          </button>
        </div>
      </div>

      {/* Illustrated Character Space Cards (mirroring the attached mobile mockup) */}
      {homeFilter === 'all' && (
        <section className="space-y-3.5 nb-animate-in nb-d1" aria-label="Featured spaces">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => onNavigateTab('notes')}
              className="group rounded-[2rem] overflow-hidden bg-[#EAF9E7] text-[#013237] border border-[#C0E6BA] text-left relative flex flex-col justify-between min-h-[218px] p-5 nb-card-lift cursor-pointer"
              style={{ boxShadow: 'var(--shadow-card)' }}
            >
              <div className="relative z-10 space-y-1.5 max-w-[58%]">
                <span className="inline-block rounded-full bg-[#FFFFFF]/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#4CA771]">
                  Workspace
                </span>
                <div className="font-display font-bold text-xl leading-snug">Notes &amp; Ideas</div>
                <div className="text-[11px] font-mono-num opacity-70">
                  {activeNotes.length} active note{activeNotes.length === 1 ? '' : 's'}
                </div>
              </div>
              <img
                src={notesIdeaImg}
                alt=""
                aria-hidden="true"
                className="absolute right-0 bottom-0 h-[194px] w-auto object-contain object-bottom pointer-events-none transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-translate-y-1"
              />
              <span className="relative z-10 inline-flex items-center gap-1.5 self-start rounded-full bg-[#FFFFFF] text-[#013237] px-3.5 py-1.5 text-[11px] font-semibold shadow-sm mt-auto">
                <span>Open</span>
                <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('tasks')}
              className="group rounded-[2rem] overflow-hidden bg-[#C0E6BA] text-[#013237] border border-[#4CA771]/30 text-left relative flex flex-col justify-between min-h-[218px] p-5 nb-card-lift cursor-pointer"
              style={{ boxShadow: 'var(--shadow-card)' }}
            >
              <div className="relative z-10 space-y-1.5 max-w-[58%]">
                <span className="inline-block rounded-full bg-[#FFFFFF]/75 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#013237]">
                  Checklist
                </span>
                <div className="font-display font-bold text-xl leading-snug">Daily Flow</div>
                <div className="text-[11px] font-mono-num opacity-75">
                  {pendingTasks.length} pending task{pendingTasks.length === 1 ? '' : 's'}
                </div>
              </div>
              <img
                src={tasksFlowImg}
                alt=""
                aria-hidden="true"
                className="absolute right-0 bottom-0 h-[194px] w-auto object-contain object-bottom pointer-events-none transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-translate-y-1"
              />
              <span className="relative z-10 inline-flex items-center gap-1.5 self-start rounded-full bg-[#FFFFFF] text-[#013237] px-3.5 py-1.5 text-[11px] font-semibold shadow-sm mt-auto">
                <span>View</span>
                <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('reminders')}
              className="group rounded-[2rem] overflow-hidden bg-[#EAF9E7] text-[#013237] border border-[#C0E6BA] text-left relative flex flex-col justify-between min-h-[218px] p-5 nb-card-lift cursor-pointer"
              style={{ boxShadow: 'var(--shadow-card)' }}
            >
              <div className="relative z-10 space-y-1.5 max-w-[58%]">
                <span className="inline-block rounded-full bg-[#FFFFFF]/80 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#4CA771]">
                  Schedule
                </span>
                <div className="font-display font-bold text-xl leading-snug">On Time</div>
                <div className="text-[11px] font-mono-num opacity-70">
                  {upcomingReminders.length} upcoming alert{upcomingReminders.length === 1 ? '' : 's'}
                </div>
              </div>
              <img
                src={remindersBellImg}
                alt=""
                aria-hidden="true"
                className="absolute right-0 bottom-0 h-[194px] w-auto object-contain object-bottom pointer-events-none transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-translate-y-1"
              />
              <span className="relative z-10 inline-flex items-center gap-1.5 self-start rounded-full bg-[#FFFFFF] text-[#013237] px-3.5 py-1.5 text-[11px] font-semibold shadow-sm mt-auto">
                <span>Alerts</span>
                <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </button>
          </div>

          {/* Calm Daily Progress Strip */}
          <div className="nb-surface rounded-[1.75rem] p-4 md:px-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90" aria-hidden="true">
                  <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(192,230,186,0.6)" strokeWidth="5.5" />
                  <circle
                    cx="28"
                    cy="28"
                    r="22"
                    fill="none"
                    stroke="#4CA771"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                </svg>
                <span className="absolute text-xs font-bold font-mono-num">{taskProgressPct}%</span>
              </div>
              <div>
                <div className="font-display font-semibold text-sm">Daily Progress</div>
                <div className="text-xs opacity-65 mt-0.5">
                  {completedTasksCount} of {tasks.length} tasks completed
                </div>
              </div>
            </div>

            <div className="flex items-center gap-5 sm:gap-7 text-xs">
              <button
                type="button"
                onClick={() => onNavigateTab('notes')}
                className="text-left cursor-pointer hover:opacity-80 transition-opacity"
              >
                <div className="font-mono-num font-bold text-lg leading-none">{activeNotes.length}</div>
                <div className="opacity-60 mt-1">Notes</div>
              </button>
              <div className="w-px h-7 bg-[#C0E6BA]/70 dark:bg-[#C0E6BA]/20" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onNavigateTab('reminders')}
                className="text-left cursor-pointer hover:opacity-80 transition-opacity"
              >
                <div className="font-mono-num font-bold text-lg leading-none">{upcomingReminders.length}</div>
                <div className="opacity-60 mt-1">Reminders</div>
              </button>
              <div className="w-px h-7 bg-[#C0E6BA]/70 dark:bg-[#C0E6BA]/20" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onNavigateMore('expenses')}
                className="text-left cursor-pointer hover:opacity-80 transition-opacity"
              >
                <div className="font-mono-num font-bold text-lg leading-none text-[#4CA771] dark:text-[#C0E6BA]">
                  ₹{monthSpend.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
                <div className="opacity-60 mt-1">Month spend</div>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Search & View Switcher */}
      <div className="flex items-center gap-2.5 nb-animate-in nb-d1">
        <button
          type="button"
          onClick={() => onNavigateMore('search')}
          className="nb-surface nb-card-lift flex-1 min-h-[48px] px-4 rounded-full flex items-center gap-3 text-sm opacity-80 hover:opacity-100 cursor-pointer text-left"
        >
          <Search className="w-4 h-4 shrink-0 text-[#4CA771]" />
          <span className="truncate opacity-70">Search notes, tasks, expenses...</span>
        </button>
        <div className="hidden sm:flex items-center p-1 rounded-full nb-surface shrink-0">
          <button
            type="button"
            onClick={() => updatePrefs({ viewMode: 'grid' })}
            aria-label="Grid view"
            className={`min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              prefs.viewMode === 'grid' ? 'nb-pill-active' : 'opacity-55'
            }`}
          >
            <Grid2x2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updatePrefs({ viewMode: 'list' })}
            aria-label="List view"
            className={`min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              prefs.viewMode === 'list' ? 'nb-pill-active' : 'opacity-55'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Note Capture Bar */}
      {prefs.dashboardSections.quickCapture && (
        <form onSubmit={handleQuickCapture} className="nb-surface rounded-3xl p-2.5 pl-3 flex items-center gap-2.5 nb-animate-in nb-d2">
          <span className="w-9 h-9 rounded-2xl bg-[#C0E6BA] text-[#013237] flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={quickCaptureText}
            onChange={(e) => setQuickCaptureText(e.target.value)}
            placeholder="Jot down a quick note..."
            className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none placeholder:opacity-50"
          />
          <button
            type="submit"
            className="nb-btn-primary min-h-[40px] px-5 rounded-full text-xs font-semibold shrink-0 cursor-pointer"
          >
            Save
          </button>
        </form>
      )}

      {/* Quick Widgets Section */}
      {homeFilter === 'all' && prefs.dashboardSections.quickWidgets && pinnedWidgets.length > 0 && (
        <section className="space-y-3 nb-animate-in nb-d2">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display font-semibold text-base">Quick Widgets</h2>
            <button
              type="button"
              onClick={() => onNavigateMore('widgets')}
              className="text-xs font-medium text-[#4CA771] dark:text-[#C0E6BA] hover:underline underline-offset-4 cursor-pointer"
            >
              Customize
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {pinnedWidgets.map((w) => (
              <WidgetCard
                key={w.id}
                config={{ ...w, size: 'small' }}
                onOpenNote={onOpenNote}
                onNavigateTab={onNavigateTab}
                onNavigateMore={onNavigateMore}
                onQuickCreate={onQuickCreate}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recent Notes */}
      {showNotes && (
        <section className="space-y-3 nb-animate-in nb-d3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display font-semibold text-base">Recent Notes</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('notes')}
              className="text-xs font-medium text-[#4CA771] dark:text-[#C0E6BA] hover:underline underline-offset-4 cursor-pointer"
            >
              View all ({activeNotes.length})
            </button>
          </div>
          {recentNotes.length === 0 ? (
            <div className="rounded-[2rem] p-6 md:p-7 flex flex-col sm:flex-row items-center justify-between gap-5 bg-[#C0E6BA] text-[#013237] relative overflow-hidden" style={{ boxShadow: 'var(--shadow-card)' }}>
              <div className="flex items-center gap-4">
                <img
                  src={calmHeroImg}
                  alt="Calm character"
                  className="w-24 h-28 object-cover rounded-2xl shrink-0 nb-float"
                />
                <div>
                  <div className="font-display font-bold text-lg">Start your calm notebook</div>
                  <div className="text-xs opacity-75 mt-1 max-w-xs">
                    Create a rich note, checklist, voice memo, or pick from 24 templates.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigateMore('templates')}
                  className="min-h-[42px] px-4 rounded-full text-xs font-semibold bg-[#FFFFFF] text-[#013237] hover:bg-[#EAF9E7] transition-colors cursor-pointer"
                >
                  Templates
                </button>
                <button
                  type="button"
                  onClick={() => onQuickCreate('text')}
                  className="nb-btn-primary min-h-[42px] px-5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Note</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              className={
                prefs.viewMode === 'grid'
                  ? 'grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5'
                  : 'space-y-2.5'
              }
            >
              {recentNotes.map((n) => {
                const pair = getContrastText(n.color);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onOpenNote(n)}
                    className="rounded-3xl p-5 text-left space-y-2 nb-card-lift active:scale-[0.98] cursor-pointer"
                    style={{
                      backgroundColor: n.color,
                      color: pair.primary,
                      border: `1px solid ${pair.border}`,
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="font-display font-semibold text-sm truncate">
                      {n.title || 'Untitled'}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${prefs.viewMode === 'list' ? 'line-clamp-1' : 'line-clamp-3'}`}
                      style={{ color: pair.secondary }}
                    >
                      {n.isPrivate ? 'Private note' : n.plainText || 'Tap to edit...'}
                    </p>
                    <div className="text-[11px] font-mono-num pt-1 opacity-75" style={{ color: pair.secondary }}>
                      {n.folder} · {formatDisplayDate(n.updatedAt)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Two-Column Split: Pending Tasks & Upcoming Reminders */}
      {(showTasks || showReminders) && (
        <div className={`grid ${showTasks && showReminders ? 'lg:grid-cols-2' : 'grid-cols-1'} gap-5 items-stretch nb-animate-in nb-d4`}>
          {showTasks && (
            <section className="nb-surface rounded-3xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-base">Pending Tasks</h2>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tasks')}
                  className="text-xs font-medium text-[#4CA771] dark:text-[#C0E6BA] hover:underline underline-offset-4 cursor-pointer"
                >
                  Open tasks
                </button>
              </div>
              {pendingTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-4 gap-2 my-auto">
                  <img src={tasksFlowImg} alt="" aria-hidden="true" className="w-24 h-28 rounded-2xl object-cover" />
                  <p className="text-xs opacity-65">No pending tasks right now.</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {pendingTasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateTask(t.id, { completed: true })}
                      className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[#EAF9E7] dark:hover:bg-[#4CA771]/20 transition-colors text-left cursor-pointer"
                    >
                      <span className="w-5 h-5 rounded-full border-2 border-[#4CA771] flex items-center justify-center shrink-0">
                        {t.completed && <Check className="w-3 h-3 text-[#4CA771]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{t.title}</div>
                        <div className="text-[11px] font-mono-num opacity-60 capitalize">
                          {t.priority} {t.dueDate ? `· ${t.dueDate === today ? 'Today' : formatDisplayDate(t.dueDate)}` : ''}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {showReminders && (
            <section className="nb-surface rounded-3xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-base">Upcoming Reminders</h2>
                <button
                  type="button"
                  onClick={() => onNavigateTab('reminders')}
                  className="text-xs font-medium text-[#4CA771] dark:text-[#C0E6BA] hover:underline underline-offset-4 cursor-pointer"
                >
                  Open reminders
                </button>
              </div>
              {upcomingReminders.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-4 gap-2 my-auto">
                  <img src={remindersBellImg} alt="" aria-hidden="true" className="w-24 h-28 rounded-2xl object-cover" />
                  <p className="text-xs opacity-65">Nothing scheduled yet.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {upcomingReminders.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-2xl nb-elevated flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#C0E6BA] text-[#013237] flex items-center justify-center shrink-0">
                          <Bell className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{r.title}</div>
                          <div className="text-[11px] font-mono-num opacity-65 mt-0.5">
                            {formatDisplayDate(r.reminderDate)} · {r.reminderTime}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] capitalize opacity-65 shrink-0">{r.repeatType}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Customize Dashboard Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Dashboard"
        size="sm"
      >
        <div className="space-y-2">
          {(
            [
              ['quickCapture', 'Quick Note Bar'],
              ['quickWidgets', 'Quick Widgets Section'],
              ['recentNotes', 'Recent Notes'],
              ['pendingTasks', 'Pending Tasks'],
              ['upcomingReminders', 'Upcoming Reminders'],
            ] as [keyof DashboardSections, string][]
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between p-3.5 rounded-2xl nb-elevated cursor-pointer"
            >
              <span className="text-sm font-medium">{label}</span>
              <input
                type="checkbox"
                checked={prefs.dashboardSections[key]}
                onChange={() => toggleSection(key)}
                className="w-4 h-4 accent-[#4CA771]"
              />
            </label>
          ))}
        </div>
      </Modal>
    </div>
  );
}
