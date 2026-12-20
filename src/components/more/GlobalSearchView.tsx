import { useMemo, useState } from 'react';
import { Bell, CheckSquare, ClipboardList, FileText, Search, Wallet } from 'lucide-react';
import { MainTab, MoreSection, Note, PaletteColor } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { PALETTE } from '../../lib/palette';
import { formatDisplayDate } from '../../lib/utils';

type SearchEntity = 'all' | 'note' | 'task' | 'reminder' | 'expense' | 'clip';

interface GlobalSearchViewProps {
  onOpenNote: (note: Note) => void;
  onNavigateTab: (tab: MainTab) => void;
  onNavigateMore: (section: MoreSection) => void;
}

interface SearchHit {
  id: string;
  kind: Exclude<SearchEntity, 'all'>;
  title: string;
  preview: string;
  meta: string;
  onOpen: () => void;
}

export function GlobalSearchView({ onOpenNote, onNavigateTab, onNavigateMore }: GlobalSearchViewProps) {
  const { notes, tasks, reminders, expenses, clips } = useNotebook();
  const [queryText, setQueryText] = useState('');
  const [exactMatch, setExactMatch] = useState(false);
  const [kindFilter, setKindFilter] = useState<SearchEntity>('all');
  const [colorFilter, setColorFilter] = useState<'All' | PaletteColor>('All');
  const [dateFrom, setDateFrom] = useState('');

  const results = useMemo(() => {
    const raw = queryText.trim();
    const q = raw.toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

    const matches = (haystack: string): boolean => {
      if (!q) return true;
      const h = haystack.toLowerCase();
      if (exactMatch) return h.includes(q);
      return tokens.every((tk) => h.includes(tk));
    };

    const hits: SearchHit[] = [];

    if (kindFilter === 'all' || kindFilter === 'note') {
      notes
        .filter((n) => !n.deleted)
        .filter((n) => (colorFilter === 'All' ? true : n.color === colorFilter))
        .filter((n) => (!dateFrom ? true : n.updatedAt.slice(0, 10) >= dateFrom))
        .forEach((n) => {
          const attText = n.attachments.map((a) => `${a.name} ${a.ocrText || ''}`).join(' ');
          if (matches(`${n.title} ${n.plainText} ${n.folder} ${n.labels.join(' ')} ${n.locationName || ''} ${attText}`)) {
            hits.push({
              id: `note_${n.id}`,
              kind: 'note',
              title: n.title || 'Untitled',
              preview: n.isPrivate ? 'Private note' : n.plainText || 'No additional text',
              meta: `Note · ${n.noteType} · ${formatDisplayDate(n.updatedAt)}`,
              onOpen: () => onOpenNote(n),
            });
          }
        });
    }

    if ((kindFilter === 'all' || kindFilter === 'task') && colorFilter === 'All') {
      tasks
        .filter((t) => (!dateFrom ? true : (t.dueDate || t.createdAt).slice(0, 10) >= dateFrom))
        .forEach((t) => {
          const subText = t.subtasks.map((s) => s.title).join(' ');
          if (matches(`${t.title} ${t.description || ''} ${t.labels.join(' ')} ${subText}`)) {
            hits.push({
              id: `task_${t.id}`,
              kind: 'task',
              title: t.title,
              preview: t.description || `Priority: ${t.priority}`,
              meta: `Task · ${t.completed ? 'Completed' : 'Pending'}`,
              onOpen: () => onNavigateTab('tasks'),
            });
          }
        });
    }

    if ((kindFilter === 'all' || kindFilter === 'reminder') && colorFilter === 'All') {
      reminders
        .filter((r) => (!dateFrom ? true : r.reminderDate >= dateFrom))
        .forEach((r) => {
          if (matches(`${r.title} ${r.reminderDate}`)) {
            hits.push({
              id: `rem_${r.id}`,
              kind: 'reminder',
              title: r.title,
              preview: `${formatDisplayDate(r.reminderDate)} at ${r.reminderTime}`,
              meta: `Reminder · ${r.status}`,
              onOpen: () => onNavigateTab('reminders'),
            });
          }
        });
    }

    if ((kindFilter === 'all' || kindFilter === 'expense') && colorFilter === 'All') {
      expenses
        .filter((e) => (!dateFrom ? true : e.date >= dateFrom))
        .forEach((e) => {
          if (matches(`${e.title} ${e.category} ${e.paymentMethod} ${e.description || ''}`)) {
            hits.push({
              id: `exp_${e.id}`,
              kind: 'expense',
              title: `${e.title} (₹${e.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`,
              preview: e.description || `${e.category} via ${e.paymentMethod}`,
              meta: `Expense · ${formatDisplayDate(e.date)}`,
              onOpen: () => onNavigateMore('expenses'),
            });
          }
        });
    }

    if ((kindFilter === 'all' || kindFilter === 'clip') && colorFilter === 'All') {
      clips.forEach((c) => {
        if (matches(`${c.title || ''} ${c.content} ${c.labels.join(' ')}`)) {
          hits.push({
            id: `clip_${c.id}`,
            kind: 'clip',
            title: c.title || c.content.slice(0, 60),
            preview: c.content.slice(0, 140),
            meta: `Clipboard · ${c.clipType}`,
            onOpen: () => onNavigateMore('clipboard'),
          });
        }
      });
    }

    return hits.slice(0, 60);
  }, [
    clips,
    colorFilter,
    dateFrom,
    exactMatch,
    expenses,
    kindFilter,
    notes,
    onNavigateMore,
    onNavigateTab,
    onOpenNote,
    queryText,
    reminders,
    tasks,
  ]);

  const iconFor = (k: SearchHit['kind']) => {
    if (k === 'task') return CheckSquare;
    if (k === 'reminder') return Bell;
    if (k === 'expense') return Wallet;
    if (k === 'clip') return ClipboardList;
    return FileText;
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Global Search</h1>
        <p className="text-xs opacity-65 mt-1">Search notes, checklists, transcripts, documents, labels, expenses, and clips</p>
      </div>

      <div className="nb-surface rounded-3xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#4CA771] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder='Try searching "college project", labels, or expense categories...'
            className="nb-input w-full min-h-[48px] pl-11 pr-4 rounded-full text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'note', 'task', 'reminder', 'expense', 'clip'] as SearchEntity[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`min-h-[34px] px-3.5 rounded-full text-xs capitalize transition-all cursor-pointer ${
                kindFilter === k ? 'nb-pill-active font-semibold' : 'nb-elevated font-medium opacity-75'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <label className="flex items-center gap-2 cursor-pointer opacity-85">
            <input
              type="checkbox"
              checked={exactMatch}
              onChange={(e) => setExactMatch(e.target.checked)}
              className="accent-[#4CA771]"
            />
            <span>Exact phrase match</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Filter from date"
              className="nb-input px-2.5 py-1.5 rounded-xl text-xs"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setColorFilter('All')}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${colorFilter === 'All' ? 'nb-pill-active font-semibold' : 'opacity-65'}`}
              >
                All
              </button>
              {PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColorFilter(hex)}
                  aria-label={`Color filter ${hex}`}
                  className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                    colorFilter === hex ? 'ring-2 ring-[#4CA771] scale-110' : 'opacity-85'
                  }`}
                  style={{ backgroundColor: hex, borderColor: '#4CA771' }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="text-xs font-mono-num opacity-65 px-1">
          {results.length} result{results.length === 1 ? '' : 's'}
        </div>
        {results.length === 0 ? (
          <div className="nb-surface rounded-3xl p-10 text-center text-sm opacity-70">
            No matching items found.
          </div>
        ) : (
          results.map((hit) => {
            const Icon = iconFor(hit.kind);
            return (
              <button
                key={hit.id}
                type="button"
                onClick={hit.onOpen}
                className="nb-surface nb-card-lift w-full rounded-3xl p-4 text-left flex items-start gap-3.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-2xl nb-icon-badge flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display font-semibold text-sm truncate">{hit.title}</div>
                  <p className="text-xs opacity-70 line-clamp-2 mt-0.5">{hit.preview}</p>
                  <div className="text-[11px] font-mono-num opacity-55 mt-1">{hit.meta}</div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
