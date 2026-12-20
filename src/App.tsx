import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { MainTab, MoreSection, Note } from './types';
import { NotebookProvider, useNotebook } from './context/NotebookContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { SplashScreen } from './components/auth/SplashScreen';
import { OnboardingFlow } from './components/auth/OnboardingFlow';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppLockOverlay } from './components/auth/AppLockOverlay';
import { AppShell, QuickCreateType } from './components/layout/AppShell';
import { HomeDashboard } from './components/home/HomeDashboard';
import { NotesView } from './components/notes/NotesView';
import { NoteEditorModal } from './components/notes/NoteEditorModal';
import { TasksView } from './components/tasks/TasksView';
import { RemindersView } from './components/reminders/RemindersView';
import { ReminderAlertManager } from './components/reminders/ReminderAlertManager';
import { MoreHub } from './components/more/MoreHub';
import { CalendarView } from './components/more/CalendarView';
import { ExpensesView } from './components/more/ExpensesView';
import { TemplatesView } from './components/more/TemplatesView';
import { VoiceNotesView } from './components/more/VoiceNotesView';
import { ScannerView } from './components/more/ScannerView';
import { DrawingView } from './components/more/DrawingView';
import { ClipboardView } from './components/more/ClipboardView';
import { WidgetsView } from './components/widgets/WidgetsView';
import { ArchiveTrashView } from './components/more/ArchiveTrashView';
import { GlobalSearchView } from './components/more/GlobalSearchView';
import { SettingsView } from './components/more/SettingsView';

function NotebookWorkspace() {
  const {
    authReady,
    user,
    isGuest,
    onboarded,
    completeOnboarding,
    isLocked,
    createNote,
  } = useNotebook();

  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [moreSection, setMoreSection] = useState<MoreSection>('hub');
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  if (showSplash || !authReady) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (!onboarded) {
    return <OnboardingFlow onComplete={completeOnboarding} />;
  }

  if (!user && !isGuest) {
    return <AuthScreen />;
  }

  const handleNavigateTab = (tab: MainTab) => {
    setActiveTab(tab);
    if (tab !== 'more') setMoreSection('hub');
  };

  const handleNavigateMore = (section: MoreSection) => {
    setActiveTab('more');
    setMoreSection(section);
  };

  const handleQuickCreate = async (type: QuickCreateType) => {
    if (type === 'checklist') {
      setActiveTab('tasks');
      return;
    }
    if (type === 'voice') {
      handleNavigateMore('voice');
      return;
    }
    if (type === 'drawing') {
      handleNavigateMore('drawing');
      return;
    }
    if (type === 'image') {
      handleNavigateMore('scanner');
      return;
    }
    if (type === 'reminder') {
      setActiveTab('reminders');
      return;
    }
    if (type === 'expense') {
      handleNavigateMore('expenses');
      return;
    }
    const created = await createNote({
      noteType: type === 'journal' ? 'journal' : 'text',
      title: type === 'journal' ? `Journal — ${new Date().toLocaleDateString()}` : '',
      folder: type === 'journal' ? 'Journal' : 'General',
    });
    setEditingNote(created);
  };

  const renderMoreContent = () => {
    const backBar = moreSection !== 'hub' && (
      <button
        type="button"
        onClick={() => setMoreSection('hub')}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium opacity-75 hover:opacity-100 cursor-pointer min-h-[36px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All tools</span>
      </button>
    );

    switch (moreSection) {
      case 'calendar':
        return (
          <div>
            {backBar}
            <CalendarView onOpenNote={setEditingNote} />
          </div>
        );
      case 'expenses':
        return (
          <div>
            {backBar}
            <ExpensesView />
          </div>
        );
      case 'templates':
        return (
          <div>
            {backBar}
            <TemplatesView onUseTemplate={setEditingNote} />
          </div>
        );
      case 'voice':
        return (
          <div>
            {backBar}
            <VoiceNotesView onOpenNote={setEditingNote} />
          </div>
        );
      case 'scanner':
        return (
          <div>
            {backBar}
            <ScannerView onOpenNote={setEditingNote} />
          </div>
        );
      case 'drawing':
        return (
          <div>
            {backBar}
            <DrawingView onOpenNote={setEditingNote} />
          </div>
        );
      case 'clipboard':
        return (
          <div>
            {backBar}
            <ClipboardView onOpenNote={setEditingNote} />
          </div>
        );
      case 'widgets':
        return (
          <div>
            {backBar}
            <WidgetsView
              onOpenNote={setEditingNote}
              onNavigateTab={handleNavigateTab}
              onNavigateMore={handleNavigateMore}
              onQuickCreate={handleQuickCreate}
            />
          </div>
        );
      case 'archive':
        return (
          <div>
            {backBar}
            <ArchiveTrashView mode="archive" onOpenNote={setEditingNote} />
          </div>
        );
      case 'trash':
        return (
          <div>
            {backBar}
            <ArchiveTrashView mode="trash" onOpenNote={setEditingNote} />
          </div>
        );
      case 'search':
        return (
          <div>
            {backBar}
            <GlobalSearchView
              onOpenNote={setEditingNote}
              onNavigateTab={handleNavigateTab}
              onNavigateMore={handleNavigateMore}
            />
          </div>
        );
      case 'settings':
        return (
          <div>
            {backBar}
            <SettingsView />
          </div>
        );
      default:
        return <MoreHub onSelect={setMoreSection} />;
    }
  };

  return (
    <>
      {isLocked && <AppLockOverlay />}
      <AppShell
        activeTab={activeTab}
        moreSection={moreSection}
        onNavigateTab={handleNavigateTab}
        onNavigateMore={handleNavigateMore}
        onQuickCreate={handleQuickCreate}
      >
        {activeTab === 'home' && (
          <HomeDashboard
            onOpenNote={setEditingNote}
            onNavigateTab={handleNavigateTab}
            onNavigateMore={handleNavigateMore}
            onQuickCreate={handleQuickCreate}
          />
        )}
        {activeTab === 'notes' && (
          <NotesView
            onOpenNote={setEditingNote}
            onCreateNote={async (t) => {
              const created = await createNote({ noteType: t || 'text' });
              setEditingNote(created);
            }}
          />
        )}
        {activeTab === 'tasks' && <TasksView />}
        {activeTab === 'reminders' && <RemindersView />}
        {activeTab === 'more' && renderMoreContent()}
      </AppShell>

      <NoteEditorModal note={editingNote} onClose={() => setEditingNote(null)} />
      <ReminderAlertManager
        onOpenNote={setEditingNote}
        onOpenRemindersTab={() => handleNavigateTab('reminders')}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NotebookProvider>
        <NotebookWorkspace />
      </NotebookProvider>
    </ErrorBoundary>
  );
}
