import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Note, TemplateCategory, TemplateItem } from '../../types';
import { BUILT_IN_TEMPLATES } from '../../lib/templates';
import { useNotebook } from '../../context/NotebookContext';
import { sanitizeHtmlBasic, stripHtml } from '../../lib/utils';
import { Modal } from '../ui/Modal';

const CATEGORIES: ('All' | TemplateCategory)[] = [
  'All',
  'Personal',
  'Education',
  'Professional',
  'Finance',
  'Lifestyle',
];

interface TemplatesViewProps {
  onUseTemplate: (note: Note) => void;
}

export function TemplatesView({ onUseTemplate }: TemplatesViewProps) {
  const { customTemplates, createTemplate, deleteTemplate, createNote, showToast } = useNotebook();
  const [cat, setCat] = useState<'All' | TemplateCategory>('All');
  const [preview, setPreview] = useState<TemplateItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<TemplateCategory>('Personal');
  const [newDesc, setNewDesc] = useState('');
  const [newContent, setNewContent] = useState('');

  const allTemplates = useMemo(
    () => [...customTemplates, ...BUILT_IN_TEMPLATES],
    [customTemplates]
  );

  const filtered = useMemo(
    () => (cat === 'All' ? allTemplates : allTemplates.filter((t) => t.category === cat)),
    [allTemplates, cat]
  );

  const handleUse = async (tpl: TemplateItem) => {
    const note = await createNote({
      title: tpl.title,
      content: tpl.content,
      folder: tpl.category,
      noteType: tpl.title.toLowerCase().includes('journal') ? 'journal' : 'text',
    });
    setPreview(null);
    showToast('Created note from template');
    onUseTemplate(note);
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    await createTemplate({
      title: newTitle.trim(),
      category: newCat,
      description: newDesc.trim() || 'Custom workspace template',
      content: `<p>${newContent.replace(/\n/g, '<br/>')}</p>`,
    });
    setNewTitle('');
    setNewDesc('');
    setNewContent('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Templates Gallery</h1>
          <p className="text-xs opacity-70 mt-1 font-mono-num">
            {allTemplates.length} templates ready to use or customize
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="nb-btn-primary min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Template</span>
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              cat === c ? 'nb-btn-primary' : 'nb-surface opacity-80'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((tpl) => (
          <div key={tpl.id} className="nb-surface rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] opacity-65 font-mono-num">
                <span>
                  {tpl.category}
                  {tpl.isCustom ? ' · Custom' : ''}
                </span>
                {tpl.isCustom && (
                  <button
                    type="button"
                    onClick={() => deleteTemplate(tpl.id)}
                    aria-label="Delete template"
                    className="opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <h2 className="font-display font-semibold text-base">{tpl.title}</h2>
              <p className="text-xs opacity-75 line-clamp-2">{tpl.description}</p>
              <p className="text-[11px] opacity-55 line-clamp-2 pt-1">{stripHtml(tpl.content)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreview(tpl)}
                className="nb-btn-secondary flex-1 min-h-[38px] rounded-xl text-xs font-medium cursor-pointer"
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => handleUse(tpl)}
                className="nb-btn-primary flex-1 min-h-[38px] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Use Template
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title || 'Template Preview'}
        footer={
          preview ? (
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="nb-btn-secondary min-h-[40px] px-4 rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleUse(preview)}
                className="nb-btn-primary min-h-[40px] px-5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Use Template
              </button>
            </div>
          ) : null
        }
      >
        {preview && (
          <div className="space-y-3">
            <p className="text-xs opacity-70">{preview.category} · {preview.description}</p>
            <div
              className="nb-elevated rounded-2xl p-4 text-sm leading-relaxed nb-rte"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlBasic(preview.content) }}
            />
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Custom Template">
        <form onSubmit={handleCreateCustom} className="space-y-3.5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Template title"
            required
            className="nb-input w-full min-h-[44px] px-3.5 rounded-xl text-sm"
          />
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as TemplateCategory)}
            className="nb-input w-full min-h-[44px] px-3 rounded-xl text-sm"
          >
            {CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description"
            className="nb-input w-full min-h-[44px] px-3.5 rounded-xl text-sm"
          />
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Template outline and prompts..."
            rows={6}
            required
            className="nb-input w-full p-3.5 rounded-xl text-sm resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="nb-btn-secondary min-h-[42px] px-4 rounded-xl text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="nb-btn-primary min-h-[42px] px-5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Save Template
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
