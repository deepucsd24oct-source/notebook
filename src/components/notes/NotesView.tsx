import { useMemo, useState } from 'react';
import {
  Grid2x2,
  List,
  Lock,
  MapPin,
  Mic,
  Paperclip,
  PenTool,
  Pin,
  Plus,
  Search,
  Image as ImageIcon,
} from 'lucide-react';
import { Note, PaletteColor } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { getContrastText, PALETTE } from '../../lib/palette';
import { formatDisplayDate } from '../../lib/utils';
import notesIdeaImg from '../../assets/images/character_notes_idea_1797757538471.jpg';

interface NotesViewProps {
  onOpenNote: (note: Note) => void;
  onCreateNote: (type?: Note['noteType']) => void;
}

export function NotesView({ onOpenNote, onCreateNote }: NotesViewProps) {
  const { notes, prefs, updatePrefs } = useNotebook();
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('All');
  const [colorFilter, setColorFilter] = useState<PaletteColor | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<'all' | Note['noteType']>('all');

  const activeNotes = useMemo(
    () => notes.filter((n) => !n.archived && !n.deleted),
    [notes]
  );

  const folders = useMemo(() => {
    const set = new Set<string>(['All', 'General', 'Personal', 'Work', 'Study', 'Finance', 'Ideas', 'Journal']);
    activeNotes.forEach((n) => {
      if (n.folder) set.add(n.folder);
    });
    return Array.from(set);
  }, [activeNotes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeNotes.filter((n) => {
      if (folderFilter !== 'All' && n.folder !== folderFilter) return false;
      if (colorFilter !== 'All' && n.color !== colorFilter) return false;
      if (typeFilter !== 'all' && n.noteType !== typeFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.plainText.toLowerCase().includes(q) ||
        n.labels.some((l) => l.toLowerCase().includes(q)) ||
        (n.locationName || '').toLowerCase().includes(q)
      );
    });
  }, [activeNotes, colorFilter, folderFilter, search, typeFilter]);

  const pinnedNotes = filtered.filter((n) => n.pinned);
  const otherNotes = filtered.filter((n) => !n.pinned);

  const renderCard = (n: Note) => {
    const pair = getContrastText(n.color);
    return (
      <button
        key={n.id}
        type="button"
        onClick={() => onOpenNote(n)}
        className={`nb-card-lift rounded-2xl p-4 text-left flex flex-col gap-2.5 transition-all active:scale-[0.99] cursor-pointer w-full ${
          prefs.viewMode === 'list' ? 'sm:flex-row sm:items-center sm:justify-between' : ''
        }`}
        style={{
          backgroundColor: n.color,
          color: pair.primary,
          border: `1px solid ${pair.border}`,
        }}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-semibold text-base leading-snug line-clamp-2">
              {n.title || 'Untitled'}
            </h3>
            <div className="flex items-center gap-1 shrink-0 opacity-80">
              {n.pinned && <Pin className="w-3.5 h-3.5 fill-current" />}
              {n.isPrivate && <Lock className="w-3.5 h-3.5" />}
              {n.noteType === 'voice' && <Mic className="w-3.5 h-3.5" />}
              {n.noteType === 'drawing' && <PenTool className="w-3.5 h-3.5" />}
              {(n.noteType === 'image' || n.noteType === 'scan') && <ImageIcon className="w-3.5 h-3.5" />}
            </div>
          </div>
          <p
            className={`text-sm leading-relaxed ${prefs.viewMode === 'list' ? 'line-clamp-1' : 'line-clamp-4'}`}
            style={{ color: pair.secondary }}
          >
            {n.isPrivate ? 'Private note — tap to view' : n.plainText || 'No additional text'}
          </p>
        </div>

        <div
          className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono-num shrink-0 ${
            prefs.viewMode === 'list' ? '' : 'pt-2 border-t'
          }`}
          style={{ color: pair.secondary, borderColor: pair.border }}
        >
          <span>{n.folder}</span>
          <span>·</span>
          <span>{formatDisplayDate(n.updatedAt)}</span>
          {n.attachmentsCount > 0 && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5">
                <Paperclip className="w-3 h-3" />
                {n.attachmentsCount}
              </span>
            </>
          )}
          {n.locationName && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 max-w-[120px] truncate">
                <MapPin className="w-3 h-3" />
                {n.locationName}
              </span>
            </>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-6 nb-animate-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Notes</h1>
          <p className="text-xs opacity-70 mt-1 font-mono-num">
            {activeNotes.length} active note{activeNotes.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl nb-surface">
            <button
              type="button"
              onClick={() => updatePrefs({ viewMode: 'grid' })}
              aria-label="Grid view"
              className={`min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                prefs.viewMode === 'grid' ? 'nb-pill-active' : 'opacity-65 hover:opacity-100'
              }`}
            >
              <Grid2x2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => updatePrefs({ viewMode: 'list' })}
              aria-label="List view"
              className={`min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                prefs.viewMode === 'list' ? 'nb-pill-active' : 'opacity-65 hover:opacity-100'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onCreateNote('text')}
            className="nb-btn-primary min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="nb-surface rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 opacity-60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, labels, or locations..."
            className="nb-input w-full min-h-[44px] pl-10 pr-4 rounded-xl text-sm"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {folders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                folderFilter === f
                  ? 'nb-btn-primary'
                  : 'nb-elevated opacity-80 hover:opacity-100'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-xs opacity-65">Color:</span>
            <button
              type="button"
              onClick={() => setColorFilter('All')}
              className={`text-xs px-3 py-1 rounded-full font-medium cursor-pointer transition-colors ${
                colorFilter === 'All' ? 'nb-pill-active' : 'opacity-70 hover:opacity-100'
              }`}
            >
              All
            </button>
            {PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColorFilter(hex)}
                aria-label={`Filter color ${hex}`}
                className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                  colorFilter === hex ? 'ring-2 ring-[#4CA771] scale-110' : 'opacity-85 hover:scale-105'
                }`}
                style={{ backgroundColor: hex, borderColor: 'rgba(1, 50, 55, 0.25)' }}
              />
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | Note['noteType'])}
            aria-label="Filter note type"
            className="nb-input px-3 py-1.5 rounded-lg text-xs cursor-pointer"
          >
            <option value="all">All types</option>
            <option value="text">Text</option>
            <option value="journal">Journal</option>
            <option value="voice">Voice</option>
            <option value="drawing">Drawing</option>
            <option value="image">Image</option>
            <option value="scan">Scan</option>
          </select>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="nb-surface rounded-3xl p-8 md:p-10 text-center space-y-4 flex flex-col items-center">
          <img src={notesIdeaImg} alt="Notes illustration" className="w-36 h-44 object-contain rounded-2xl nb-float" />
          <p className="font-display text-lg font-semibold">
            {activeNotes.length === 0 ? 'Your notebook is ready' : 'No matching notes'}
          </p>
          <p className="text-sm opacity-75 max-w-sm mx-auto">
            {activeNotes.length === 0
              ? 'Create your first text note, journal entry, voice memo, or sketch.'
              : 'Try clearing your filters or searching with a different keyword.'}
          </p>
          <button
            type="button"
            onClick={() => onCreateNote('text')}
            className="nb-btn-primary min-h-[44px] px-5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Create Note
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {pinnedNotes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-medium opacity-70">Pinned</h2>
              <div
                className={
                  prefs.viewMode === 'grid'
                    ? 'grid sm:grid-cols-2 xl:grid-cols-3 gap-4'
                    : 'space-y-3'
                }
              >
                {pinnedNotes.map(renderCard)}
              </div>
            </section>
          )}
          {otherNotes.length > 0 && (
            <section className="space-y-3">
              {pinnedNotes.length > 0 && <h2 className="text-xs font-medium opacity-70">Others</h2>}
              <div
                className={
                  prefs.viewMode === 'grid'
                    ? 'grid sm:grid-cols-2 xl:grid-cols-3 gap-4'
                    : 'space-y-3'
                }
              >
                {otherNotes.map(renderCard)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
