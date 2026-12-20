import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { Note } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDateTime } from '../../lib/utils';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface ArchiveTrashViewProps {
  mode: 'archive' | 'trash';
  onOpenNote: (note: Note) => void;
}

export function ArchiveTrashView({ mode, onOpenNote }: ArchiveTrashViewProps) {
  const { notes, prefs, updatePrefs, updateNote, deleteNotePermanent, emptyTrash, showToast } = useNotebook();
  const [confirmDelete, setConfirmDelete] = useState<Note | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const items =
    mode === 'archive'
      ? notes.filter((n) => n.archived && !n.deleted)
      : notes.filter((n) => n.deleted);

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {mode === 'archive' ? 'Archive' : 'Recently Deleted'}
          </h1>
          <p className="text-xs opacity-70 mt-1">
            {mode === 'archive'
              ? 'Stored notes hidden from your main workspace'
              : `Items retained for ${prefs.retentionDays} days before permanent removal`}
          </p>
        </div>

        {mode === 'trash' && (
          <div className="flex items-center gap-2">
            <select
              value={prefs.retentionDays}
              onChange={(e) => updatePrefs({ retentionDays: Number(e.target.value) })}
              aria-label="Retention period"
              className="nb-input min-h-[40px] px-3 rounded-xl text-xs"
            >
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
            </select>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmEmpty(true)}
                className="nb-btn-primary min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Empty Trash
              </button>
            )}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="nb-surface rounded-3xl p-10 text-center space-y-2">
          <p className="font-display text-lg font-semibold">
            {mode === 'archive' ? 'No archived notes' : 'Trash is empty'}
          </p>
          <p className="text-sm opacity-75">
            {mode === 'archive'
              ? 'Archive older notes to keep your workspace focused.'
              : 'Deleted notes appear here so you can recover them anytime.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.id} className="nb-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenNote(n)}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="font-display font-semibold text-sm truncate">{n.title || 'Untitled'}</div>
                <p className="text-xs opacity-70 line-clamp-1 mt-0.5">{n.plainText || 'No text content'}</p>
                <div className="text-[11px] font-mono-num opacity-60 mt-1">
                  {mode === 'trash' && n.deletedAt
                    ? `Deleted ${formatDisplayDateTime(n.deletedAt)}`
                    : `Updated ${formatDisplayDateTime(n.updatedAt)}`}
                </div>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    updateNote(
                      n.id,
                      mode === 'archive'
                        ? { archived: false }
                        : { deleted: false, deletedAt: undefined }
                    );
                    showToast('Note restored');
                  }}
                  className="nb-btn-secondary min-h-[38px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(n)}
                  aria-label="Delete permanently"
                  className="nb-btn-secondary min-h-[38px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete permanently"
        description={`"${confirmDelete?.title || 'Untitled'}" cannot be recovered after permanent deletion.`}
        confirmLabel="Delete Forever"
        onConfirm={() => {
          if (confirmDelete) deleteNotePermanent(confirmDelete.id);
        }}
        onCancel={() => setConfirmDelete(null)}
      />

      <ConfirmDialog
        open={confirmEmpty}
        title="Empty Recently Deleted"
        description={`Permanently delete all ${items.length} note${items.length === 1 ? '' : 's'} in Trash?`}
        confirmLabel="Empty Trash"
        onConfirm={emptyTrash}
        onCancel={() => setConfirmEmpty(false)}
      />
    </div>
  );
}
