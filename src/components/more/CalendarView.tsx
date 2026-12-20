import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Note } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDate, getMonthDaysGrid, getStartOfWeekISO, todayISO } from '../../lib/utils';

type CalView = 'month' | 'week' | 'day';

interface CalendarViewProps {
  onOpenNote: (note: Note) => void;
}

export function CalendarView({ onOpenNote }: CalendarViewProps) {
  const { notes, tasks, reminders, activity, createReminder, showToast } = useNotebook();
  const [view, setView] = useState<CalView>('month');
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [newRemTitle, setNewRemTitle] = useState('');
  const [newRemTime, setNewRemTime] = useState('09:00');

  const today = todayISO();
  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const monthGrid = useMemo(() => getMonthDaysGrid(year, month), [year, month]);
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(cursorDate);

  const weekDates = useMemo(() => {
    const start = new Date(`${getStartOfWeekISO(selectedDate)}T12:00:00`);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
  }, [selectedDate]);

  const countForDate = (iso: string) => {
    const tCount = tasks.filter((t) => t.dueDate === iso).length;
    const rCount = reminders.filter((r) => r.reminderDate === iso).length;
    const nCount = notes.filter((n) => !n.deleted && n.createdAt.startsWith(iso)).length;
    return tCount + rCount + nCount;
  };

  const dayTasks = tasks.filter((t) => t.dueDate === selectedDate);
  const dayReminders = reminders.filter((r) => r.reminderDate === selectedDate);
  const dayNotes = notes.filter((n) => !n.deleted && n.createdAt.startsWith(selectedDate));
  const dayActivity = activity.filter((a) => a.timestamp.startsWith(selectedDate));

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemTitle.trim()) return;
    await createReminder({
      title: newRemTitle.trim(),
      reminderDate: selectedDate,
      reminderTime: newRemTime,
      repeatType: 'none',
      status: 'pending',
    });
    setNewRemTitle('');
    showToast(`Reminder added for ${formatDisplayDate(selectedDate)}`);
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Calendar & Planner</h1>
          <p className="text-xs opacity-70 mt-1">Tasks, notes, reminders, and completed activity by date</p>
        </div>
        <div className="flex items-center p-1 rounded-xl nb-surface">
          {(['month', 'week', 'day'] as CalView[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold capitalize cursor-pointer transition-colors ${
                view === v ? 'nb-pill-active' : 'opacity-70 hover:opacity-100'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Month View */}
      {view === 'month' && (
        <div className="nb-surface rounded-2xl p-4 md:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCursorDate(new Date(year, month - 1, 1))}
                aria-label="Previous month"
                className="nb-btn-secondary min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCursorDate(new Date());
                  setSelectedDate(today);
                }}
                className="nb-btn-secondary min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(new Date(year, month + 1, 1))}
                aria-label="Next month"
                className="nb-btn-secondary min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium opacity-65">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthGrid.map((cell) => {
              const count = countForDate(cell.dateISO);
              const isSelected = cell.dateISO === selectedDate;
              const isToday = cell.dateISO === today;
              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateISO)}
                  className={`min-h-[48px] md:min-h-[58px] rounded-2xl p-1.5 flex flex-col items-center justify-between border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#4CA771] text-[#FFFFFF] border-[#4CA771] shadow-sm'
                      : isToday
                        ? 'nb-pill-active border-[#4CA771]/50'
                        : 'border-transparent hover:bg-[#EAF9E7] dark:hover:bg-[#4CA771]/20'
                  } ${!cell.inMonth ? 'opacity-35' : ''}`}
                >
                  <span className="font-mono-num text-xs font-semibold">{cell.day}</span>
                  {count > 0 && (
                    <span className="text-[10px] font-mono-num opacity-80">{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {view === 'week' && (
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
          {weekDates.map((iso) => {
            const d = new Date(`${iso}T12:00:00`);
            const count = countForDate(iso);
            const selected = iso === selectedDate;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDate(iso)}
                className={`rounded-2xl p-3 text-center border cursor-pointer ${
                  selected ? 'nb-btn-primary border-transparent' : 'nb-surface'
                }`}
              >
                <div className="text-[11px] opacity-75">
                  {new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(d)}
                </div>
                <div className="font-mono-num font-bold text-lg mt-0.5">{d.getDate()}</div>
                <div className="text-[10px] font-mono-num opacity-70 mt-1">{count} items</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Day Schedule */}
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <div className="nb-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">
              {selectedDate === today ? 'Today' : formatDisplayDate(selectedDate)}
            </h2>
            <span className="text-xs font-mono-num opacity-70">{selectedDate}</span>
          </div>

          <form onSubmit={handleAddReminder} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newRemTitle}
              onChange={(e) => setNewRemTitle(e.target.value)}
              placeholder="Add reminder on this date..."
              className="nb-input flex-1 min-w-[160px] min-h-[40px] px-3 rounded-xl text-xs"
            />
            <input
              type="time"
              value={newRemTime}
              onChange={(e) => setNewRemTime(e.target.value)}
              className="nb-input min-h-[40px] px-2 rounded-xl text-xs"
            />
            <button
              type="submit"
              className="nb-btn-primary min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs opacity-65 mb-1.5">Reminders ({dayReminders.length})</div>
              {dayReminders.length === 0 ? (
                <p className="text-xs opacity-55">None scheduled.</p>
              ) : (
                <div className="space-y-1.5">
                  {dayReminders.map((r) => (
                    <div key={r.id} className="nb-elevated rounded-xl px-3 py-2 flex justify-between text-xs">
                      <span className={r.status === 'completed' ? 'line-through opacity-55' : ''}>{r.title}</span>
                      <span className="font-mono-num opacity-70">{r.reminderTime}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs opacity-65 mb-1.5">Tasks ({dayTasks.length})</div>
              {dayTasks.length === 0 ? (
                <p className="text-xs opacity-55">No tasks due.</p>
              ) : (
                <div className="space-y-1.5">
                  {dayTasks.map((t) => (
                    <div key={t.id} className="nb-elevated rounded-xl px-3 py-2 flex justify-between text-xs">
                      <span className={t.completed ? 'line-through opacity-55' : ''}>{t.title}</span>
                      <span className="capitalize opacity-70">{t.priority}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="nb-surface rounded-2xl p-5 space-y-4">
          <h3 className="font-display font-semibold text-base">Notes & Completed Activity</h3>
          <div>
            <div className="text-xs opacity-65 mb-1.5">Notes created ({dayNotes.length})</div>
            {dayNotes.length === 0 ? (
              <p className="text-xs opacity-55">No notes created on this date.</p>
            ) : (
              <div className="space-y-1.5">
                {dayNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onOpenNote(n)}
                    className="nb-elevated w-full rounded-xl px-3 py-2 text-left text-xs font-medium cursor-pointer"
                  >
                    {n.title || 'Untitled'}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <div className="text-xs opacity-65 mb-1.5">Activity log ({dayActivity.length})</div>
            {dayActivity.length === 0 ? (
              <p className="text-xs opacity-55">No recorded activity.</p>
            ) : (
              <div className="space-y-1.5">
                {dayActivity.slice(0, 8).map((a) => (
                  <div key={a.id} className="text-xs opacity-80 flex justify-between gap-2 py-1 border-b last:border-b-0">
                    <span className="truncate">{a.title}</span>
                    <span className="capitalize opacity-60 shrink-0">{a.activityType}</span>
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
