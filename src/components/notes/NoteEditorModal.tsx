import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Archive,
  Bell,
  Bold,
  Copy,
  FileDown,
  History,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Lock,
  MapPin,
  Paperclip,
  Pin,
  Redo2,
  RotateCcw,
  Save,
  Share2,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import { AttachmentMeta, Note, NoteVersion, PaletteColor } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { getContrastText, PALETTE, PALETTE_LABELS } from '../../lib/palette';
import {
  downloadTextFile,
  formatDisplayDateTime,
  safeId,
  sanitizeHtmlBasic,
  stripHtml,
  todayISO,
} from '../../lib/utils';
import { getMediaUrl, saveMediaData } from '../../lib/mediaStore';
import { Modal } from '../ui/Modal';

interface NoteEditorModalProps {
  note: Note | null;
  onClose: () => void;
}

const DEFAULT_FOLDERS = ['General', 'Personal', 'Work', 'Study', 'Finance', 'Ideas', 'Journal'];

function AttachmentPreview({ att, onRemove }: { att: AttachmentMeta; onRemove: () => void }) {
  const [url, setUrl] = useState<string | null>(att.url || null);

  useEffect(() => {
    let active = true;
    if (!att.url && att.mediaKey) {
      getMediaUrl(att.mediaKey).then((u) => {
        if (active) setUrl(u);
      });
    }
    return () => {
      active = false;
    };
  }, [att.mediaKey, att.url]);

  return (
    <div className="rounded-xl border border-[#4CA771]/30 p-2.5 flex items-center gap-3 bg-[#EAF9E7]/70 dark:bg-[#013237]/45">
      {att.type === 'image' || att.type === 'drawing' || att.type === 'scan' ? (
        url ? (
          <img
            src={url}
            alt={att.name}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#4CA771]/35"
          />
        ) : (
          <div className="w-12 h-12 rounded-lg nb-icon-badge flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5" />
          </div>
        )
      ) : att.type === 'audio' && url ? (
        <audio controls src={url} className="h-8 max-w-[180px]" />
      ) : (
        <div className="w-10 h-10 rounded-lg nb-icon-badge flex items-center justify-center shrink-0">
          {att.type === 'link' ? <Link2 className="w-4 h-4" /> : <Paperclip className="w-4 h-4" />}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium truncate">{att.name}</div>
        {att.type === 'link' && att.url ? (
          <a
            href={att.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] opacity-75 underline truncate block"
          >
            {att.url}
          </a>
        ) : att.ocrText ? (
          <div className="text-[11px] opacity-70 truncate">{att.ocrText}</div>
        ) : (
          <div className="text-[11px] opacity-60 capitalize">{att.type}</div>
        )}
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove attachment"
        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center hover:bg-[#C0E6BA]/60 dark:hover:bg-[#4CA771]/25 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function NoteEditorModal({ note, onClose }: NoteEditorModalProps) {
  const { updateNote, duplicateNote, createReminder, getNoteVersions, restoreNoteVersion, showToast } = useNotebook();
  const [title, setTitle] = useState('');
  const [color, setColor] = useState<PaletteColor>('#FFFFFF');
  const [folder, setFolder] = useState('General');
  const [labels, setLabels] = useState<string[]>([]);
  const [labelInput, setLabelInput] = useState('');
  const [pinned, setPinned] = useState(false);
  const [archived, setArchived] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [locationName, setLocationName] = useState('');
  const [locationLat, setLocationLat] = useState<number | undefined>();
  const [locationLng, setLocationLng] = useState<number | undefined>();
  const [arrivalReminder, setArrivalReminder] = useState(false);
  const [savedLabel, setSavedLabel] = useState('Saved');

  const [showColors, setShowColors] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<NoteVersion[]>([]);
  const [remDate, setRemDate] = useState(todayISO());
  const [remTime, setRemTime] = useState('09:00');
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const activeNoteIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!note) {
      activeNoteIdRef.current = null;
      return;
    }
    if (activeNoteIdRef.current === note.id) return;
    activeNoteIdRef.current = note.id;
    setTitle(note.title);
    setColor(note.color);
    setFolder(note.folder || 'General');
    setLabels(note.labels || []);
    setPinned(note.pinned);
    setArchived(note.archived);
    setIsPrivate(note.isPrivate);
    setAttachments(note.attachments || []);
    setLocationName(note.locationName || '');
    setLocationLat(note.locationLat);
    setLocationLng(note.locationLng);
    setArrivalReminder(Boolean(note.arrivalReminder));
    setSavedLabel(`Edited ${formatDisplayDateTime(note.updatedAt)}`);
    if (editorRef.current) {
      editorRef.current.innerHTML = sanitizeHtmlBasic(note.content || '');
    }
  }, [note]);

  const commitSave = async (withVersion = false): Promise<boolean> => {
    if (!note) return false;
    const html = sanitizeHtmlBasic(editorRef.current?.innerHTML || '');
    setSavedLabel('Saving...');
    try {
      await updateNote(
        note.id,
        {
          title,
          content: html,
          color,
          folder,
          labels,
          pinned,
          archived,
          isPrivate,
          attachments,
          locationName: locationName.trim() || undefined,
          locationLat,
          locationLng,
          arrivalReminder,
        },
        withVersion
      );
      setSavedLabel(`Saved ${formatDisplayDateTime(new Date().toISOString())}`);
      return true;
    } catch {
      setSavedLabel('Saved locally');
      showToast('Could not sync note to cloud; changes remain saved locally.');
      return false;
    }
  };

  const scheduleSave = () => {
    setSavedLabel('Unsaved changes');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      commitSave(false);
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  if (!note) return null;

  const palettePair = getContrastText(color);

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    scheduleSave();
  };

  const handleAddLabel = () => {
    const clean = labelInput.trim().slice(0, 40);
    if (!clean || labels.includes(clean) || labels.length >= 10) return;
    const next = [...labels, clean];
    setLabels(next);
    setLabelInput('');
    updateNote(note.id, { labels: next });
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const added: AttachmentMeta[] = [];
    for (const file of Array.from(files)) {
      const key = safeId('att');
      await saveMediaData(key, file);
      const attType: AttachmentMeta['type'] = file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('audio/')
          ? 'audio'
          : 'document';
      added.push({
        id: safeId('meta'),
        name: file.name.slice(0, 120),
        type: attType,
        mimeType: file.type,
        mediaKey: key,
        createdAt: new Date().toISOString(),
      });
    }
    const next = [...attachments, ...added];
    setAttachments(next);
    updateNote(note.id, { attachments: next });
    showToast(`Attached ${added.length} file${added.length > 1 ? 's' : ''}`);
    e.target.value = '';
  };

  const handleInsertLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) return;
    const safeUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    exec('createLink', safeUrl);
    const nextAtt: AttachmentMeta[] = [
      ...attachments,
      {
        id: safeId('lnk'),
        name: safeUrl.replace(/^https?:\/\//i, '').slice(0, 60),
        type: 'link',
        url: safeUrl,
        createdAt: new Date().toISOString(),
      },
    ];
    setAttachments(nextAtt);
    updateNote(note.id, { attachments: nextAtt });
    setLinkUrl('');
    setLinkModalOpen(false);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      showToast('Location is not available on this device');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setLocationLat(lat);
        setLocationLng(lng);
        if (!locationName) setLocationName(`Pinned (${lat}, ${lng})`);
        showToast('Current location attached');
        scheduleSave();
      },
      () => showToast('Location permission denied')
    );
  };

  const handleOpenVersions = async () => {
    setShowVersions(true);
    const list = await getNoteVersions(note.id);
    setVersions(list);
  };

  const handleShare = async () => {
    const plain = `${title}\n\n${stripHtml(editorRef.current?.innerHTML || '')}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: title || 'Note', text: plain });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        // fallback to clipboard
      }
    }
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(plain);
      showToast('Note copied to clipboard');
    } catch {
      showToast('Sharing is unavailable here. Use Export to download this note.');
    }
  };

  const handleCloseAndSave = async () => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    await commitSave(true);
    onClose();
  };

  return (
    <Modal
      open={Boolean(note)}
      onClose={handleCloseAndSave}
      size="lg"
      headerActions={
        <div className="flex items-center gap-1">
          <button
            type="button"
            title={pinned ? 'Unpin note' : 'Pin note'}
            aria-label={pinned ? 'Unpin note' : 'Pin note'}
            onClick={() => {
              const next = !pinned;
              setPinned(next);
              updateNote(note.id, { pinned: next });
            }}
            className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 cursor-pointer"
          >
            <Pin className={`w-4 h-4 ${pinned ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            title="Save version snapshot"
            aria-label="Save note"
            onClick={async () => {
              const ok = await commitSave(true);
              if (ok) showToast('Note saved');
            }}
            className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 cursor-pointer"
          >
            <Save className="w-4 h-4" />
          </button>
        </div>
      }
      title={note.noteType === 'journal' ? 'Journal Entry' : 'Edit Note'}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono-num opacity-70">{savedLabel}</span>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setShowColors((s) => !s)}
              aria-label="Change note color"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1.5 cursor-pointer"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-[#013237]/30 dark:border-[#C0E6BA]/40"
                style={{ backgroundColor: color }}
              />
              <span className="hidden sm:inline">Color</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReminder((s) => !s)}
              aria-label="Add reminder"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowLocation((s) => !s)}
              aria-label="Attach location"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleOpenVersions}
              aria-label="Version history"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <History className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !isPrivate;
                setIsPrivate(next);
                updateNote(note.id, { isPrivate: next });
                showToast(next ? 'Marked as private' : 'Privacy lock removed');
              }}
              aria-label="Toggle private note"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              {isPrivate ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share note"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `${(title || 'note').replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`,
                  `${title}\n\n${stripHtml(editorRef.current?.innerHTML || '')}`
                )
              }
              aria-label="Export note"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => duplicateNote(note.id)}
              aria-label="Duplicate note"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={async () => {
                const next = !archived;
                setArchived(next);
                try {
                  await updateNote(note.id, { archived: next });
                  showToast(next ? 'Archived note' : 'Unarchived note');
                } catch {
                  showToast('Archived locally; cloud sync pending.');
                }
                onClose();
              }}
              aria-label="Archive note"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <Archive className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await updateNote(note.id, { deleted: true, deletedAt: new Date().toISOString() });
                  showToast('Moved to Recently Deleted');
                } catch {
                  showToast('Deleted locally; cloud sync pending.');
                }
                onClose();
              }}
              aria-label="Delete note"
              className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      }
    >
      <div
        className="rounded-2xl p-4 md:p-5 space-y-4 transition-colors"
        style={{
          backgroundColor: color,
          color: palettePair.primary,
          border: `1px solid ${palettePair.border}`,
        }}
      >
        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            scheduleSave();
          }}
          placeholder="Note title"
          maxLength={200}
          className="w-full bg-transparent font-display text-xl md:text-2xl font-bold focus:outline-none placeholder:opacity-50"
          style={{ color: palettePair.primary }}
        />

        {/* Rich Text Formatting Toolbar */}
        <div
          className="flex items-center gap-1 overflow-x-auto pb-2 border-b"
          style={{ borderColor: palettePair.border }}
        >
          {[
            { icon: Bold, cmd: 'bold', label: 'Bold' },
            { icon: Italic, cmd: 'italic', label: 'Italic' },
            { icon: Underline, cmd: 'underline', label: 'Underline' },
            { icon: Strikethrough, cmd: 'strikeThrough', label: 'Strikethrough' },
            { icon: List, cmd: 'insertUnorderedList', label: 'Bullet list' },
            { icon: ListOrdered, cmd: 'insertOrderedList', label: 'Numbered list' },
            { icon: AlignLeft, cmd: 'justifyLeft', label: 'Align left' },
            { icon: AlignCenter, cmd: 'justifyCenter', label: 'Align center' },
            { icon: AlignRight, cmd: 'justifyRight', label: 'Align right' },
            { icon: Undo2, cmd: 'undo', label: 'Undo' },
            { icon: Redo2, cmd: 'redo', label: 'Redo' },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.cmd}
                type="button"
                title={btn.label}
                aria-label={btn.label}
                onMouseDown={(e) => {
                  e.preventDefault();
                  exec(btn.cmd);
                }}
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center hover:opacity-100 opacity-80 cursor-pointer shrink-0"
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('formatBlock', 'H1');
            }}
            className="min-h-[36px] px-2 rounded-lg text-xs font-bold opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            H1
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('formatBlock', 'H2');
            }}
            className="min-h-[36px] px-2 rounded-lg text-xs font-bold opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(true)}
            title="Insert link"
            aria-label="Insert link"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach file or image"
            aria-label="Attach file"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,audio/*,.pdf,.doc,.docx,.txt"
            onChange={handleFileAttach}
            className="hidden"
          />
        </div>

        {/* Rich Text Editor Body */}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={scheduleSave}
          data-placeholder="Start writing your thoughts..."
          className="nb-rte text-[15px]"
          style={{ color: palettePair.primary }}
        />

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
            {attachments.map((att) => (
              <AttachmentPreview
                key={att.id}
                att={att}
                onRemove={() => {
                  const next = attachments.filter((a) => a.id !== att.id);
                  setAttachments(next);
                  updateNote(note.id, { attachments: next });
                }}
              />
            ))}
          </div>
        )}

        {/* Color Swatches (Strictly 6 attached colors) */}
        {showColors && (
          <div className="pt-3 border-t flex flex-wrap items-center gap-2.5" style={{ borderColor: palettePair.border }}>
            <span className="text-xs opacity-75">Surface color:</span>
            {PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                title={PALETTE_LABELS[hex]}
                aria-label={`Set color ${PALETTE_LABELS[hex]}`}
                onClick={() => {
                  setColor(hex);
                  updateNote(note.id, { color: hex });
                }}
                className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                  color === hex ? 'scale-110' : 'opacity-80'
                }`}
                style={{
                  backgroundColor: hex,
                  borderColor: color === hex ? palettePair.primary : palettePair.border,
                }}
              />
            ))}
          </div>
        )}

        {/* Folder & Labels */}
        <div className="pt-3 border-t flex flex-wrap items-center gap-2 text-xs" style={{ borderColor: palettePair.border }}>
          <select
            value={folder}
            onChange={(e) => {
              setFolder(e.target.value);
              updateNote(note.id, { folder: e.target.value });
            }}
            aria-label="Folder"
            className="px-2.5 py-1.5 rounded-lg bg-transparent border text-xs cursor-pointer"
            style={{ borderColor: palettePair.border, color: palettePair.primary }}
          >
            {DEFAULT_FOLDERS.map((f) => (
              <option key={f} value={f} style={{ backgroundColor: '#013237', color: '#EAF9E7' }}>
                {f}
              </option>
            ))}
          </select>

          {labels.map((lbl) => (
            <span key={lbl} className="inline-flex items-center gap-1 opacity-85">
              <span>#{lbl}</span>
              <button
                type="button"
                onClick={() => {
                  const next = labels.filter((l) => l !== lbl);
                  setLabels(next);
                  updateNote(note.id, { labels: next });
                }}
                aria-label={`Remove label ${lbl}`}
                className="cursor-pointer opacity-70 hover:opacity-100"
              >
                ×
              </button>
            </span>
          ))}

          <div className="flex items-center gap-1">
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddLabel();
                }
              }}
              placeholder="+ Add label"
              className="w-24 bg-transparent border-b px-1 py-1 text-xs focus:outline-none placeholder:opacity-50"
              style={{ borderColor: palettePair.border, color: palettePair.primary }}
            />
            {labelInput.trim() && (
              <button
                type="button"
                onClick={handleAddLabel}
                className="px-2 py-0.5 rounded-md border text-[11px] font-medium cursor-pointer"
                style={{ borderColor: palettePair.border, color: palettePair.primary }}
              >
                Add
              </button>
            )}
          </div>
        </div>

        {/* Location Section */}
        {(showLocation || locationName) && (
          <div className="pt-3 border-t space-y-2.5 text-xs" style={{ borderColor: palettePair.border }}>
            <div className="flex flex-wrap items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" />
              <input
                type="text"
                value={locationName}
                onChange={(e) => {
                  setLocationName(e.target.value);
                  scheduleSave();
                }}
                placeholder="Place name (e.g. Campus Library, Supermarket)"
                className="flex-1 min-w-[160px] bg-transparent border-b px-1 py-1 focus:outline-none"
                style={{ borderColor: palettePair.border, color: palettePair.primary }}
              />
              <button
                type="button"
                onClick={handleDetectLocation}
                className="px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                style={{ borderColor: palettePair.border }}
              >
                Use GPS
              </button>
              {locationName && (
                <button
                  type="button"
                  onClick={() => {
                    setLocationName('');
                    setLocationLat(undefined);
                    setLocationLng(undefined);
                    setArrivalReminder(false);
                    updateNote(note.id, { locationName: '', locationLat: undefined, locationLng: undefined, arrivalReminder: false });
                  }}
                  className="underline cursor-pointer opacity-75"
                >
                  Remove
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 cursor-pointer opacity-85">
                <input
                  type="checkbox"
                  checked={arrivalReminder}
                  onChange={(e) => {
                    setArrivalReminder(e.target.checked);
                    updateNote(note.id, { arrivalReminder: e.target.checked });
                  }}
                />
                <span>Notify me when near this location</span>
              </label>
              {locationLat !== undefined && locationLng !== undefined && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${locationLat}&mlon=${locationLng}#map=15/${locationLat}/${locationLng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  View map ({locationLat}, {locationLng})
                </a>
              )}
            </div>
          </div>
        )}

        {/* Quick Reminder Drawer */}
        {showReminder && (
          <div className="pt-3 border-t flex flex-wrap items-center gap-2 text-xs" style={{ borderColor: palettePair.border }}>
            <Bell className="w-4 h-4 shrink-0" />
            <input
              type="date"
              value={remDate}
              onChange={(e) => setRemDate(e.target.value)}
              className="px-2 py-1.5 rounded-lg border bg-transparent"
              style={{ borderColor: palettePair.border, color: palettePair.primary }}
            />
            <input
              type="time"
              value={remTime}
              onChange={(e) => setRemTime(e.target.value)}
              className="px-2 py-1.5 rounded-lg border bg-transparent"
              style={{ borderColor: palettePair.border, color: palettePair.primary }}
            />
            <button
              type="button"
              onClick={async () => {
                await createReminder({
                  noteId: note.id,
                  title: title || 'Note reminder',
                  reminderDate: remDate,
                  reminderTime: remTime,
                  repeatType: 'none',
                  status: 'pending',
                });
                setShowReminder(false);
                showToast('Reminder added');
              }}
              className="px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
              style={{ backgroundColor: palettePair.primary, color }}
            >
              Set reminder
            </button>
          </div>
        )}
      </div>

      {/* Inline Link Dialog */}
      {linkModalOpen && (
        <div className="mt-4 p-4 rounded-xl nb-elevated flex flex-wrap items-center gap-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="nb-input flex-1 min-w-[200px] min-h-[40px] px-3 rounded-lg text-sm"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="nb-btn-primary px-4 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(false)}
            className="nb-btn-secondary px-3 min-h-[40px] rounded-lg text-xs cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Version History Drawer */}
      {showVersions && (
        <div className="mt-4 pt-4 border-t space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-sm">Version History</h3>
            <button
              type="button"
              onClick={() => setShowVersions(false)}
              className="text-xs underline cursor-pointer"
            >
              Hide
            </button>
          </div>
          {versions.length === 0 ? (
            <p className="text-xs opacity-70">No earlier revisions saved yet. Save a snapshot to start tracking history.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {versions.map((ver) => (
                <div key={ver.id} className="nb-elevated rounded-xl p-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{ver.title || 'Untitled'}</div>
                    <div className="text-[11px] opacity-65 font-mono-num">{formatDisplayDateTime(ver.savedAt)}</div>
                    <div className="text-xs opacity-75 line-clamp-2 mt-1">{stripHtml(ver.content)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await restoreNoteVersion(note.id, ver);
                      setTitle(ver.title);
                      if (editorRef.current) editorRef.current.innerHTML = sanitizeHtmlBasic(ver.content);
                      setShowVersions(false);
                    }}
                    className="nb-btn-secondary px-3 min-h-[36px] rounded-lg text-xs font-medium flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
