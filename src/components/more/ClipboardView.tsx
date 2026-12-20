import React, { useState } from 'react';
import { ClipboardPaste, Copy, FileText, Trash2 } from 'lucide-react';
import { Note } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDateTime } from '../../lib/utils';

export function ClipboardView({ onOpenNote }: { onOpenNote: (note: Note) => void }) {
  const { clips, createClip, deleteClip, createNote, showToast } = useNotebook();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [labels, setLabels] = useState('');

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setContent(text);
        showToast('Pasted from clipboard');
      }
    } catch {
      showToast('Clipboard access requires permission. Paste manually into the box.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const isLink = /^https?:\/\/\S+$/i.test(content.trim());
    await createClip({
      title: title.trim() || undefined,
      content: content.trim(),
      clipType: isLink ? 'link' : title.trim() ? 'snippet' : 'text',
      labels: labels
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 10),
    });
    setTitle('');
    setContent('');
    setLabels('');
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Universal Clipboard</h1>
          <p className="text-xs opacity-70 mt-1">Saves copied content only when you explicitly paste or submit</p>
        </div>
        <button
          type="button"
          onClick={handlePasteFromClipboard}
          className="nb-btn-primary min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <ClipboardPaste className="w-4 h-4" />
          <span>Paste from Clipboard</span>
        </button>
      </div>

      <form onSubmit={handleSave} className="nb-surface rounded-2xl p-5 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional)"
            className="nb-input min-h-[42px] px-3.5 rounded-xl text-sm"
          />
          <input
            type="text"
            value={labels}
            onChange={(e) => setLabels(e.target.value)}
            placeholder="Labels separated by commas"
            className="nb-input min-h-[42px] px-3.5 rounded-xl text-sm"
          />
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste text, links, or code snippets here..."
          rows={3}
          required
          className="nb-input w-full p-3.5 rounded-xl text-sm resize-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="nb-btn-primary min-h-[42px] px-5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            Save Snippet
          </button>
        </div>
      </form>

      {clips.length === 0 ? (
        <div className="nb-surface rounded-3xl p-10 text-center text-sm opacity-75">
          No saved snippets yet.
        </div>
      ) : (
        <div className="space-y-3">
          {clips.map((c) => (
            <div key={c.id} className="nb-surface rounded-2xl p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {c.title && <div className="font-display font-semibold text-sm">{c.title}</div>}
                  <p className="text-sm opacity-85 whitespace-pre-wrap break-words mt-0.5">{c.content}</p>
                  <div className="text-[11px] font-mono-num opacity-60 mt-1.5">
                    {c.clipType}
                    {c.labels.length > 0 ? ` · ${c.labels.map((l) => `#${l}`).join(' ')}` : ''} ·{' '}
                    {formatDisplayDateTime(c.createdAt)}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t text-xs">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      if (!navigator.clipboard?.writeText) {
                        throw new Error('Clipboard unavailable');
                      }
                      await navigator.clipboard.writeText(c.content);
                      showToast('Copied to clipboard');
                    } catch {
                      showToast('Copy blocked in this browser. Select the text and copy manually.');
                    }
                  }}
                  className="nb-btn-secondary min-h-[36px] px-3 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const note = await createNote({
                      title: c.title || c.content.slice(0, 60),
                      content: `<p>${c.content.replace(/\n/g, '<br/>')}</p>`,
                      labels: c.labels,
                    });
                    onOpenNote(note);
                  }}
                  className="nb-btn-secondary min-h-[36px] px-3 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Save to note
                </button>
                <button
                  type="button"
                  onClick={() => deleteClip(c.id)}
                  aria-label="Delete snippet"
                  className="nb-btn-secondary min-h-[36px] px-3 rounded-lg ml-auto cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
