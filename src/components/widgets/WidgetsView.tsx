import { Pin } from 'lucide-react';
import { MainTab, MoreSection, Note, WidgetId, WidgetSize } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { WidgetCard } from './WidgetCard';
import { QuickCreateType } from '../layout/AppShell';

const WIDGET_META: Partial<Record<WidgetId, { title: string; desc: string }>> = {
  clock: { title: 'Clock Widget', desc: 'Live time, date, and NOTEBOOK branding' },
  reminder: { title: 'Reminder Widget', desc: 'Next upcoming reminder at a glance' },
  todayTasks: { title: "Today's Tasks Widget", desc: 'Check off tasks and track progress' },
  quickNote: { title: 'Quick Note Widget', desc: 'Preview and jump directly to a note' },
  recentNotes: { title: 'Recent Notes Widget', desc: 'Open recently edited notes quickly' },
  quickActions: { title: 'Quick Actions Widget', desc: 'One-tap note, checklist, voice, or drawing' },
  expenseSummary: { title: 'Expense Summary Widget', desc: 'Monthly spend in ₹ and budget progress' },
  calendar: { title: 'Calendar Widget', desc: 'Current month grid with today highlighted' },
};

interface WidgetsViewProps {
  onOpenNote: (note: Note) => void;
  onNavigateTab: (tab: MainTab) => void;
  onNavigateMore: (section: MoreSection) => void;
  onQuickCreate: (type: QuickCreateType) => void;
}

export function WidgetsView({ onOpenNote, onNavigateTab, onNavigateMore, onQuickCreate }: WidgetsViewProps) {
  const { prefs, updatePrefs } = useNotebook();

  const visibleWidgets = prefs.widgets.filter((w) => w.id !== 'habitTracker' && WIDGET_META[w.id]);

  const updateWidget = (id: WidgetId, patch: Partial<{ pinnedToHome: boolean; size: WidgetSize; style: 'dark' | 'light' }>) => {
    const next = prefs.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w));
    updatePrefs({ widgets: next });
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Quick Access Widgets</h1>
        <p className="text-xs opacity-65 mt-1">
          Customize size, light or forest style, and pin widgets to your Home Dashboard
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {visibleWidgets.map((w) => {
          const meta = WIDGET_META[w.id]!;
          return (
            <div key={w.id} className="nb-surface rounded-3xl p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display font-semibold text-sm">{meta.title}</h2>
                  <p className="text-xs opacity-65 mt-0.5">{meta.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateWidget(w.id, { pinnedToHome: !w.pinnedToHome })}
                  className={`min-h-[34px] px-3.5 rounded-full text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    w.pinnedToHome ? 'nb-btn-primary' : 'nb-btn-secondary'
                  }`}
                >
                  <Pin className={`w-3.5 h-3.5 ${w.pinnedToHome ? 'fill-current' : ''}`} />
                  <span>{w.pinnedToHome ? 'Pinned' : 'Pin'}</span>
                </button>
              </div>

              <WidgetCard
                config={w}
                onOpenNote={onOpenNote}
                onNavigateTab={onNavigateTab}
                onNavigateMore={onNavigateMore}
                onQuickCreate={onQuickCreate}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs">
                <div className="flex items-center gap-1">
                  {(['small', 'medium', 'large'] as WidgetSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateWidget(w.id, { size: sz })}
                      className={`px-3 py-1 rounded-full capitalize cursor-pointer transition-colors ${
                        w.size === sz ? 'nb-pill-active font-semibold' : 'opacity-65'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {(['light', 'dark'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateWidget(w.id, { style: st })}
                      className={`px-3 py-1 rounded-full capitalize cursor-pointer transition-colors ${
                        w.style === st ? 'nb-pill-active font-semibold' : 'opacity-65'
                      }`}
                    >
                      {st === 'dark' ? 'Forest' : 'Light'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
