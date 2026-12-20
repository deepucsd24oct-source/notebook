import React from 'react';
import {
  Calendar,
  ChevronRight,
  ClipboardList,
  FolderArchive,
  LayoutGrid,
  Mic,
  PenTool,
  ScanLine,
  Search,
  Settings,
  Trash2,
  Wallet,
} from 'lucide-react';
import { MoreSection } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import calmHeroImg from '../../assets/images/character_calm_hero_1797757538466.jpg';

interface MoreHubProps {
  onSelect: (section: MoreSection) => void;
}

export function MoreHub({ onSelect }: MoreHubProps) {
  const { notes, tasks, expenses } = useNotebook();
  const activeNotesCount = notes.filter((n) => !n.archived && !n.deleted).length;
  const archivedCount = notes.filter((n) => n.archived && !n.deleted).length;
  const trashCount = notes.filter((n) => n.deleted).length;

  const sections: {
    key: MoreSection;
    title: string;
    desc: string;
    meta?: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { key: 'search', title: 'Global Search', desc: 'Search notes, tasks, expenses & more', icon: Search },
    { key: 'calendar', title: 'Calendar & Planner', desc: 'Month, week & daily schedule', icon: Calendar },
    { key: 'expenses', title: 'Expenses', desc: 'Track spending in ₹ & monthly budgets', meta: `${expenses.length}`, icon: Wallet },
    { key: 'templates', title: 'Templates Gallery', desc: '24 built-in & custom templates', icon: LayoutGrid },
    { key: 'voice', title: 'Voice Notes', desc: 'Record audio & speech-to-text', icon: Mic },
    { key: 'scanner', title: 'Image & Scanner', desc: 'Document scan, enhance & PDF export', icon: ScanLine },
    { key: 'drawing', title: 'Handwriting & Draw', desc: 'Pen, highlighter, eraser & undo', icon: PenTool },
    { key: 'clipboard', title: 'Universal Clipboard', desc: 'Save snippets & links on demand', icon: ClipboardList },
    { key: 'widgets', title: 'Quick Widgets', desc: 'Customize all 8 home widgets', icon: LayoutGrid },
    { key: 'archive', title: 'Archive', desc: 'Stored notes out of main feed', meta: `${archivedCount}`, icon: FolderArchive },
    { key: 'trash', title: 'Recently Deleted', desc: 'Restore or remove permanently', meta: `${trashCount}`, icon: Trash2 },
    { key: 'settings', title: 'Settings & Security', desc: 'Theme, alerts, PIN lock & sync', icon: Settings },
  ];

  return (
    <div className="space-y-6 nb-animate-in">
      {/* Serene Character Hero Header */}
      <div
        className="rounded-[2rem] p-6 md:p-7 bg-[#C0E6BA] text-[#013237] relative overflow-hidden flex items-center justify-between gap-4"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="space-y-1.5 relative z-10">
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Your Tools</h1>
          <p className="text-xs md:text-sm opacity-75 max-w-sm">
            Everything you need to plan, capture, scan, sketch, and track your day calmly.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-mono-num">
            <span className="rounded-full bg-[#FFFFFF]/80 px-3 py-1 font-semibold">{activeNotesCount} notes</span>
            <span className="rounded-full bg-[#FFFFFF]/80 px-3 py-1 font-semibold">{tasks.length} tasks</span>
            <span className="rounded-full bg-[#FFFFFF]/80 px-3 py-1 font-semibold">{expenses.length} expenses</span>
          </div>
        </div>
        <img
          src={calmHeroImg}
          alt=""
          aria-hidden="true"
          className="hidden sm:block w-32 h-36 object-contain rounded-2xl shrink-0 nb-float"
        />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {sections.map((s, idx) => {
          const Icon = s.icon;
          const delayClass = idx % 4 === 1 ? 'nb-d1' : idx % 4 === 2 ? 'nb-d2' : idx % 4 === 3 ? 'nb-d3' : '';
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onSelect(s.key)}
              className={`group nb-surface nb-card-lift nb-animate-in ${delayClass} rounded-3xl p-4 text-left flex items-center gap-3.5 cursor-pointer`}
            >
              <div className="w-12 h-12 rounded-2xl nb-icon-badge flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-sm truncate">{s.title}</span>
                  {s.meta !== undefined && (
                    <span className="text-[11px] font-mono-num rounded-full bg-[#EAF9E7] dark:bg-[#4CA771]/25 px-2 py-0.5 font-medium">
                      {s.meta}
                    </span>
                  )}
                </div>
                <p className="text-xs opacity-65 truncate mt-0.5">{s.desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 opacity-40 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:opacity-80" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
