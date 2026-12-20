import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardList,
  FileText,
  FolderArchive,
  Home,
  LayoutGrid,
  Mic,
  Moon,
  MoreHorizontal,
  PenTool,
  Plus,
  ScanLine,
  Search,
  Settings,
  Sun,
  Trash2,
  Wallet,
  Image as ImageIcon,
} from 'lucide-react';
import { MainTab, MoreSection } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { BrandMark } from '../ui/BrandMark';
import { Modal } from '../ui/Modal';

export type QuickCreateType =
  | 'text'
  | 'checklist'
  | 'voice'
  | 'drawing'
  | 'image'
  | 'reminder'
  | 'expense'
  | 'journal';

interface AppShellProps {
  activeTab: MainTab;
  moreSection: MoreSection;
  onNavigateTab: (tab: MainTab) => void;
  onNavigateMore: (section: MoreSection) => void;
  onQuickCreate: (type: QuickCreateType) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { key: MainTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'notes', label: 'Notes', icon: FileText },
  { key: 'tasks', label: 'Tasks', icon: CheckSquare },
  { key: 'reminders', label: 'Reminders', icon: Bell },
  { key: 'more', label: 'More', icon: MoreHorizontal },
];

const QUICK_CREATE_OPTIONS: { type: QuickCreateType; label: string; sub: string; icon: React.FC<{ className?: string }> }[] = [
  { type: 'text', label: 'Text note', sub: 'Rich text & attachments', icon: FileText },
  { type: 'checklist', label: 'Checklist', sub: 'Tasks with priority & subtasks', icon: CheckSquare },
  { type: 'voice', label: 'Voice note', sub: 'Record audio & transcript', icon: Mic },
  { type: 'drawing', label: 'Drawing', sub: 'Handwriting & sketch pad', icon: PenTool },
  { type: 'image', label: 'Image note', sub: 'Photo or document scan', icon: ImageIcon },
  { type: 'reminder', label: 'Reminder', sub: 'Date, time & repeat', icon: Bell },
  { type: 'expense', label: 'Expense', sub: 'Track spending in ₹', icon: Wallet },
  { type: 'journal', label: 'Journal entry', sub: 'Daily reflection note', icon: BookOpen },
];

const SIDEBAR_TOOLS: { key: MoreSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'calendar', label: 'Calendar', icon: Calendar },
  { key: 'expenses', label: 'Expenses', icon: Wallet },
  { key: 'templates', label: 'Templates', icon: LayoutGrid },
  { key: 'voice', label: 'Voice Notes', icon: Mic },
  { key: 'scanner', label: 'Image & Scan', icon: ScanLine },
  { key: 'drawing', label: 'Drawing Pad', icon: PenTool },
  { key: 'clipboard', label: 'Clipboard', icon: ClipboardList },
  { key: 'widgets', label: 'Quick Widgets', icon: LayoutGrid },
  { key: 'archive', label: 'Archive', icon: FolderArchive },
  { key: 'trash', label: 'Deleted', icon: Trash2 },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeTab,
  moreSection,
  onNavigateTab,
  onNavigateMore,
  onQuickCreate,
  children,
}: AppShellProps) {
  const { prefs, updatePrefs, user, isCloudSynced, toast, showToast, refreshVerification } = useNotebook();
  const [quickOpen, setQuickOpen] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);

  const toggleTheme = () => {
    updatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen nb-canvas flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r sticky top-0 h-screen overflow-y-auto px-4 py-6 nb-surface-flat">
        <div className="flex items-center justify-between px-2 mb-6">
          <button
            type="button"
            onClick={() => onNavigateTab('home')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <BrandMark size={34} className="transition-transform duration-200 group-hover:scale-105" />
            <span className="font-display font-bold text-lg tracking-tight">NOTEBOOK</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={prefs.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[38px] min-w-[38px] rounded-2xl flex items-center justify-center hover:bg-[#C0E6BA]/50 dark:hover:bg-[#4CA771]/25 transition-colors cursor-pointer"
          >
            {prefs.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          className="nb-btn-primary w-full min-h-[46px] rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 mb-6 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Item</span>
        </button>

        <nav className="space-y-1 mb-6" aria-label="Primary navigation">
          {NAV_ITEMS.filter((i) => i.key !== 'more').map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigateTab(item.key)}
                className={`w-full min-h-[42px] px-3.5 rounded-2xl text-sm flex items-center gap-3 transition-all duration-150 cursor-pointer ${
                  active
                    ? 'nb-pill-active font-semibold'
                    : 'font-medium opacity-75 hover:opacity-100 hover:bg-[#EAF9E7] dark:hover:bg-[#4CA771]/20'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onNavigateMore('search')}
            className={`w-full min-h-[42px] px-3.5 rounded-2xl text-sm flex items-center gap-3 transition-all duration-150 cursor-pointer ${
              activeTab === 'more' && moreSection === 'search'
                ? 'nb-pill-active font-semibold'
                : 'font-medium opacity-75 hover:opacity-100 hover:bg-[#EAF9E7] dark:hover:bg-[#4CA771]/20'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>Global Search</span>
          </button>
        </nav>

        <div className="pt-4 border-t space-y-0.5 flex-1">
          <div className="px-3.5 pb-2 text-xs font-medium opacity-55">Workspace</div>
          {SIDEBAR_TOOLS.map((tool) => {
            const Icon = tool.icon;
            const active = activeTab === 'more' && moreSection === tool.key;
            return (
              <button
                key={tool.key}
                type="button"
                onClick={() => onNavigateMore(tool.key)}
                className={`w-full min-h-[38px] px-3.5 rounded-2xl text-xs flex items-center gap-3 transition-all duration-150 cursor-pointer ${
                  active
                    ? 'nb-pill-active font-semibold'
                    : 'font-medium opacity-70 hover:opacity-100 hover:bg-[#EAF9E7] dark:hover:bg-[#4CA771]/20'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Calm Workspace Status Mini-Card */}
        <div className="mt-5 pt-4 border-t">
          <div className="rounded-3xl p-3.5 bg-[#EAF9E7] dark:bg-[#4CA771]/20 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <div className="font-display font-semibold truncate">{prefs.name || 'Your Space'}</div>
              <div className="text-[11px] opacity-65 truncate">
                {isCloudSynced ? 'Synced online' : 'Local offline mode'}
              </div>
            </div>
            <span
              className="w-2.5 h-2.5 rounded-full bg-[#4CA771] shrink-0"
              aria-hidden="true"
            />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Email Verification Banner (only when signed in with unverified email) */}
        {user && !user.emailVerified && (
          <div className="px-4 py-2.5 border-b bg-[#C0E6BA] text-[#013237] dark:bg-[#4CA771] dark:text-[#EAF9E7] text-xs flex flex-wrap items-center justify-between gap-2">
            <span>Verify your email ({user.email}) to activate cloud sync. Your notes stay saved locally meanwhile.</span>
            <button
              type="button"
              disabled={checkingVerify}
              onClick={async () => {
                setCheckingVerify(true);
                try {
                  const ok = await refreshVerification();
                  showToast(
                    ok
                      ? 'Email verified! Cloud sync is active.'
                      : 'Not verified yet — click the link sent to your email and try again.'
                  );
                } catch {
                  showToast('Could not check verification status. Please try again.');
                } finally {
                  setCheckingVerify(false);
                }
              }}
              className="underline underline-offset-4 font-semibold cursor-pointer disabled:opacity-60"
            >
              {checkingVerify ? 'Checking...' : 'I verified my email'}
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-7 lg:px-9 pt-5 md:pt-8 pb-28 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Floating Add Button */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        aria-label="Create new item"
        className="nb-btn-primary group fixed right-4 bottom-24 lg:right-8 lg:bottom-8 z-40 w-14 h-14 rounded-full flex items-center justify-center cursor-pointer"
        style={{ boxShadow: 'var(--shadow-fab)' }}
      >
        <Plus className="w-6 h-6 transition-transform duration-300 group-hover:rotate-90" strokeWidth={2.4} />
      </button>

      {/* Mobile Floating Frosted 5-Tab Pill Dock */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-full nb-glass px-2 py-1.5"
      >
        <div className="grid grid-cols-5 items-center h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (item.key === 'more') onNavigateMore('hub');
                  else onNavigateTab(item.key);
                }}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-full transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-[#C0E6BA]/80 dark:bg-[#4CA771] text-[#013237] dark:text-[#EAF9E7] font-semibold'
                    : 'opacity-60 hover:opacity-90'
                }`}
              >
                <Icon className={`w-4 h-4 transition-transform duration-200 ${active ? 'scale-110' : ''}`} />
                <span className="text-[10px] leading-none mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Quick Create Sheet */}
      <Modal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title="Create new"
        size="md"
      >
        <div className="grid grid-cols-2 gap-3">
          {QUICK_CREATE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => {
                  setQuickOpen(false);
                  onQuickCreate(opt.type);
                }}
                className="nb-elevated nb-card-lift rounded-3xl p-4 text-left flex flex-col gap-2.5 min-h-[96px] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-2xl bg-[#4CA771] text-[#FFFFFF] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display font-semibold text-sm">{opt.label}</div>
                  <div className="text-xs opacity-65 mt-0.5">{opt.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 pt-3 border-t text-xs opacity-65 flex items-center justify-between">
          <span>{isCloudSynced ? 'Synced to your cloud account' : 'Saved offline on this device'}</span>
          <button
            type="button"
            onClick={() => {
              setQuickOpen(false);
              onNavigateMore('templates');
            }}
            className="underline underline-offset-4 font-medium text-[#4CA771] dark:text-[#C0E6BA] cursor-pointer"
          >
            Templates
          </button>
        </div>
      </Modal>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] px-5 py-2.5 rounded-full bg-[#013237] text-[#EAF9E7] dark:bg-[#C0E6BA] dark:text-[#013237] text-xs font-medium nb-animate-in"
          style={{ boxShadow: 'var(--shadow-hover)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
