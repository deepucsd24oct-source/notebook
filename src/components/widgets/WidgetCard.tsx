import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  CheckSquare,
  FileText,
  Mic,
  PenTool,
  Wallet,
} from 'lucide-react';
import { MainTab, MoreSection, Note, WidgetConfig } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDate, getMonthDaysGrid, todayISO } from '../../lib/utils';
import { QuickCreateType } from '../layout/AppShell';

interface WidgetCardProps {
  config: WidgetConfig;
  onOpenNote: (note: Note) => void;
  onNavigateTab: (tab: MainTab) => void;
  onNavigateMore: (section: MoreSection) => void;
  onQuickCreate: (type: QuickCreateType) => void;
}

export function WidgetCard({
  config,
  onOpenNote,
  onNavigateTab,
  onNavigateMore,
  onQuickCreate,
}: WidgetCardProps) {
  const { notes, tasks, reminders, expenses, prefs, updateTask } = useNotebook();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    if (config.id !== 'clock') return;
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, [config.id]);

  if (config.id === 'habitTracker') return null;

  const today = todayISO();
  const isDark = config.style === 'dark';
  const surfaceStyle = isDark
    ? { backgroundColor: '#013237', color: '#EAF9E7', borderColor: '#4CA771' }
    : { backgroundColor: '#FFFFFF', color: '#013237', borderColor: '#C0E6BA' };
  const subStyle = { color: isDark ? '#C0E6BA' : '#4CA771' };
  const softBg = isDark ? 'rgba(192, 230, 186, 0.14)' : '#EAF9E7';

  const sizeSpan =
    config.size === 'large'
      ? 'md:col-span-2'
      : config.size === 'medium'
        ? 'sm:col-span-1'
        : 'sm:col-span-1';

  const renderInner = () => {
    switch (config.id) {
      case 'clock': {
        const timeStr = new Intl.DateTimeFormat(undefined, {
          hour: '2-digit',
          minute: '2-digit',
        }).format(now);
        const dateStr = new Intl.DateTimeFormat(undefined, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        }).format(now);
        return (
          <button
            type="button"
            onClick={() => onNavigateMore('calendar')}
            className="w-full h-full text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-medium" style={subStyle}>
              <span>NOTEBOOK</span>
              <span>Clock</span>
            </div>
            <div>
              <div className="font-mono-num font-bold text-3xl md:text-4xl tracking-tight leading-none">
                {timeStr}
              </div>
              <div className="text-xs mt-2 opacity-75">
                {dateStr}
              </div>
            </div>
          </button>
        );
      }

      case 'reminder': {
        const nextRem = reminders.find((r) => r.status === 'pending');
        return (
          <button
            type="button"
            onClick={() => onNavigateTab('reminders')}
            className="w-full h-full text-left flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium" style={subStyle}>
              <span>Next Reminder</span>
              <Bell className="w-4 h-4" />
            </div>
            {nextRem ? (
              <div>
                <div className="font-display font-semibold text-base line-clamp-2">{nextRem.title}</div>
                <div className="text-xs font-mono-num mt-1 opacity-75">
                  {formatDisplayDate(nextRem.reminderDate)} · {nextRem.reminderTime}
                </div>
              </div>
            ) : (
              <div className="text-xs opacity-70">
                All caught up. Tap to schedule a reminder.
              </div>
            )}
          </button>
        );
      }

      case 'todayTasks': {
        const todayTasks = tasks.filter((t) => !t.dueDate || t.dueDate === today);
        const doneCount = todayTasks.filter((t) => t.completed).length;
        const pct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0;
        return (
          <div className="flex flex-col justify-between gap-3 h-full">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigateTab('tasks')}
                className="text-xs font-medium cursor-pointer"
                style={subStyle}
              >
                Today's Tasks
              </button>
              <span className="text-xs font-mono-num opacity-70">
                {doneCount}/{todayTasks.length}
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: softBg }}>
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${pct}%`, backgroundColor: '#4CA771' }}
              />
            </div>
            <div className="space-y-1.5">
              {todayTasks.slice(0, config.size === 'large' ? 5 : 3).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateTask(t.id, { completed: !t.completed })}
                  className="w-full flex items-center gap-2 text-left text-xs cursor-pointer py-0.5"
                >
                  <span
                    className="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      borderColor: '#4CA771',
                      backgroundColor: t.completed ? '#4CA771' : 'transparent',
                      color: '#FFFFFF',
                    }}
                  >
                    {t.completed && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                  </span>
                  <span className={`truncate ${t.completed ? 'line-through opacity-55' : ''}`}>
                    {t.title}
                  </span>
                </button>
              ))}
              {todayTasks.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('tasks')}
                  className="text-xs cursor-pointer opacity-70"
                >
                  No tasks scheduled today.
                </button>
              )}
            </div>
          </div>
        );
      }

      case 'quickNote': {
        const target =
          notes.find((n) => n.id === prefs.quickNoteId && !n.deleted) ||
          notes.find((n) => !n.deleted && !n.archived);
        return (
          <button
            type="button"
            onClick={() => (target ? onOpenNote(target) : onQuickCreate('text'))}
            className="w-full h-full text-left flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium" style={subStyle}>
              <span>Quick Note</span>
              <FileText className="w-4 h-4" />
            </div>
            {target ? (
              <div>
                <div className="font-display font-semibold text-sm truncate">
                  {target.title || 'Untitled'}
                </div>
                <p className="text-xs line-clamp-2 mt-1 opacity-75">
                  {target.plainText || 'Tap to continue writing...'}
                </p>
              </div>
            ) : (
              <div className="text-xs opacity-70">
                Tap to create your first quick note.
              </div>
            )}
          </button>
        );
      }

      case 'recentNotes': {
        const recent = notes.filter((n) => !n.deleted && !n.archived).slice(0, config.size === 'large' ? 4 : 3);
        return (
          <div className="flex flex-col gap-2.5 h-full">
            <div className="flex items-center justify-between text-xs font-medium" style={subStyle}>
              <span>Recent Notes</span>
              <button
                type="button"
                onClick={() => onNavigateTab('notes')}
                className="underline cursor-pointer"
              >
                All
              </button>
            </div>
            {recent.length === 0 ? (
              <div className="text-xs opacity-70">
                No notes yet.
              </div>
            ) : (
              <div className="space-y-1.5">
                {recent.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onOpenNote(n)}
                    className="w-full text-left px-3 py-2 rounded-2xl flex items-center justify-between gap-2 cursor-pointer"
                    style={{ backgroundColor: softBg }}
                  >
                    <span className="text-xs font-medium truncate">{n.title || 'Untitled'}</span>
                    <span className="text-[10px] font-mono-num shrink-0 opacity-65">
                      {formatDisplayDate(n.updatedAt)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'quickActions': {
        return (
          <div className="flex flex-col gap-3 h-full">
            <div className="text-xs font-medium" style={subStyle}>
              Quick Actions
            </div>
            <div className="grid grid-cols-2 gap-2 flex-1">
              {[
                { label: 'Note', icon: FileText, type: 'text' as QuickCreateType },
                { label: 'Checklist', icon: CheckSquare, type: 'checklist' as QuickCreateType },
                { label: 'Voice', icon: Mic, type: 'voice' as QuickCreateType },
                { label: 'Drawing', icon: PenTool, type: 'drawing' as QuickCreateType },
              ].map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.label}
                    type="button"
                    onClick={() => onQuickCreate(act.type)}
                    className="min-h-[42px] rounded-2xl px-2.5 flex items-center gap-2 text-xs font-medium cursor-pointer transition-transform active:scale-[0.97]"
                    style={{ backgroundColor: softBg }}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0 text-[#4CA771]" />
                    <span className="truncate">{act.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'expenseSummary': {
        const monthPrefix = today.slice(0, 7);
        const monthlyTotal = expenses
          .filter((e) => e.date.startsWith(monthPrefix))
          .reduce((sum, e) => sum + e.amount, 0);
        const budget = prefs.monthlyBudget || 1;
        const pct = Math.min(100, Math.round((monthlyTotal / budget) * 100));
        return (
          <button
            type="button"
            onClick={() => onNavigateMore('expenses')}
            className="w-full h-full text-left flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium" style={subStyle}>
              <span>Monthly Spend</span>
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <div className="font-mono-num font-bold text-2xl">
                ₹{monthlyTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[11px] font-mono-num mt-0.5 opacity-70">
                {pct}% of ₹{prefs.monthlyBudget.toLocaleString('en-IN')} budget
              </div>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: softBg }}>
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${pct}%`, backgroundColor: '#4CA771' }}
              />
            </div>
          </button>
        );
      }

      case 'calendar': {
        const d = new Date();
        const grid = getMonthDaysGrid(d.getFullYear(), d.getMonth()).slice(0, 35);
        const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' }).format(d);
        return (
          <button
            type="button"
            onClick={() => onNavigateMore('calendar')}
            className="w-full h-full text-left flex flex-col gap-2 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium" style={subStyle}>
              <span>{monthLabel}</span>
              <span className="font-mono-num opacity-75">{reminders.filter((r) => r.status === 'pending').length} upcoming</span>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono-num">
              {grid.map((cell) => {
                const isToday = cell.dateISO === today;
                return (
                  <span
                    key={cell.dateISO}
                    className={`py-0.5 rounded-full ${!cell.inMonth ? 'opacity-30' : ''}`}
                    style={
                      isToday
                        ? {
                            backgroundColor: '#4CA771',
                            color: '#FFFFFF',
                            fontWeight: 700,
                          }
                        : undefined
                    }
                  >
                    {cell.day}
                  </span>
                );
              })}
            </div>
          </button>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      className={`rounded-3xl p-4 border min-h-[140px] flex flex-col nb-card-lift ${sizeSpan}`}
      style={{ ...surfaceStyle, boxShadow: 'var(--shadow-card)' }}
    >
      {renderInner()}
    </div>
  );
}
