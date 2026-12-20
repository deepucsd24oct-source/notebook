import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  orderBy,
  getDocs,
  serverTimestamp,
  Timestamp,
  deleteField,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  firebaseSignOut,
  updateProfile,
  getFriendlyAuthError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  ActivityItem,
  ActivityType,
  AttachmentMeta,
  ClipItem,
  DashboardSections,
  Expense,
  Habit,
  HabitRecord,
  InboxItem,
  InboxItemType,
  Note,
  NoteType,
  NoteVersion,
  PaletteColor,
  Reminder,
  Subtask,
  Task,
  TemplateCategory,
  TemplateItem,
  UserPrefs,
  WidgetConfig,
} from '../types';
import { safeId, stripHtml, suggestInboxMeta, todayISO } from '../lib/utils';
import { clearAllMediaData } from '../lib/mediaStore';

const STORAGE_PREFIX = 'notebook_v1_';
const ONBOARDING_KEY = `${STORAGE_PREFIX}onboarded`;
const GUEST_MODE_KEY = `${STORAGE_PREFIX}guest_mode`;
const PREFS_KEY = `${STORAGE_PREFIX}prefs`;
const LOCAL_DATA_KEY = `${STORAGE_PREFIX}data`;

export const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: 'clock', pinnedToHome: true, size: 'small', style: 'light' },
  { id: 'todayTasks', pinnedToHome: true, size: 'medium', style: 'light' },
  { id: 'reminder', pinnedToHome: true, size: 'small', style: 'light' },
  { id: 'quickActions', pinnedToHome: true, size: 'medium', style: 'light' },
  { id: 'expenseSummary', pinnedToHome: false, size: 'small', style: 'light' },
  { id: 'quickNote', pinnedToHome: false, size: 'small', style: 'light' },
  { id: 'recentNotes', pinnedToHome: false, size: 'medium', style: 'light' },
  { id: 'calendar', pinnedToHome: false, size: 'medium', style: 'light' },
];

export const DEFAULT_DASHBOARD_SECTIONS: DashboardSections = {
  quickCapture: true,
  recentNotes: true,
  upcomingReminders: true,
  pendingTasks: true,
  quickWidgets: true,
  allNotes: true,
};

export const DEFAULT_PREFS: UserPrefs = {
  name: '',
  theme: 'light',
  viewMode: 'grid',
  monthlyBudget: 15000,
  currencySymbol: '₹',
  retentionDays: 30,
  pinEnabled: false,
  biometricEnabled: false,
  dashboardSections: DEFAULT_DASHBOARD_SECTIONS,
  widgets: DEFAULT_WIDGETS,
};

interface LocalDataBundle {
  notes: Note[];
  versions: Record<string, NoteVersion[]>;
  tasks: Task[];
  reminders: Reminder[];
  inbox: InboxItem[];
  expenses: Expense[];
  habits: Habit[];
  habitRecords: HabitRecord[];
  activity: ActivityItem[];
  customTemplates: TemplateItem[];
  clips: ClipItem[];
  subtasksMap: Record<string, Subtask[]>;
  attachmentsMap: Record<string, AttachmentMeta[]>;
}

const EMPTY_BUNDLE: LocalDataBundle = {
  notes: [],
  versions: {},
  tasks: [],
  reminders: [],
  inbox: [],
  expenses: [],
  habits: [],
  habitRecords: [],
  activity: [],
  customTemplates: [],
  clips: [],
  subtasksMap: {},
  attachmentsMap: {},
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    const sec = Number((val as { seconds: number }).seconds);
    return new Date(sec * 1000).toISOString();
  }
  return new Date().toISOString();
}

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'local';

interface NotebookContextValue {
  // Boot & Auth
  authReady: boolean;
  user: User | null;
  isGuest: boolean;
  isCloudSynced: boolean;
  authError: string | null;
  clearAuthError: () => void;
  onboarded: boolean;
  completeOnboarding: () => void;
  enterGuestMode: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  deleteAccountData: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;

  // App Lock
  isLocked: boolean;
  unlockApp: () => void;
  lockApp: () => void;

  // Preferences & Sync
  prefs: UserPrefs;
  updatePrefs: (patch: Partial<UserPrefs>) => void;
  syncState: SyncState;
  lastSyncedAt: string | null;
  isOnline: boolean;
  manualSyncNow: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;

  // Data Collections
  notes: Note[];
  tasks: Task[];
  reminders: Reminder[];
  inbox: InboxItem[];
  expenses: Expense[];
  habits: Habit[];
  habitRecords: HabitRecord[];
  activity: ActivityItem[];
  customTemplates: TemplateItem[];
  clips: ClipItem[];
  getNoteVersions: (noteId: string) => Promise<NoteVersion[]>;

  // CRUD Actions
  createNote: (partial?: Partial<Note>) => Promise<Note>;
  updateNote: (noteId: string, patch: Partial<Note>, saveVersion?: boolean) => Promise<void>;
  duplicateNote: (noteId: string) => Promise<Note | null>;
  deleteNotePermanent: (noteId: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  restoreNoteVersion: (noteId: string, version: NoteVersion) => Promise<void>;

  createTask: (partial: Partial<Task> & { title: string }) => Promise<Task>;
  updateTask: (taskId: string, patch: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  reorderTasks: (orderedIds: string[]) => Promise<void>;

  createReminder: (partial: Omit<Reminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<Reminder>;
  updateReminder: (reminderId: string, patch: Partial<Reminder>) => Promise<void>;
  deleteReminder: (reminderId: string) => Promise<void>;

  createInboxItem: (content: string, itemType?: InboxItemType, mediaKey?: string) => Promise<InboxItem>;
  deleteInboxItem: (itemId: string) => Promise<void>;
  convertInboxToNote: (item: InboxItem) => Promise<Note>;
  convertInboxToTask: (item: InboxItem) => Promise<Task>;
  convertInboxToReminder: (item: InboxItem) => Promise<Reminder>;

  createExpense: (partial: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<Expense>;
  updateExpense: (expenseId: string, patch: Partial<Expense>) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;

  createHabit: (partial: Omit<Habit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<Habit>;
  updateHabit: (habitId: string, patch: Partial<Habit>) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  toggleHabitDate: (habitId: string, dateISO: string) => Promise<void>;

  createTemplate: (partial: { title: string; category: TemplateCategory; description: string; content: string }) => Promise<TemplateItem>;
  deleteTemplate: (templateId: string) => Promise<void>;

  createClip: (partial: { title?: string; content: string; clipType: 'text' | 'link' | 'snippet'; labels?: string[] }) => Promise<ClipItem>;
  deleteClip: (clipId: string) => Promise<void>;

  logActivity: (activityType: ActivityType, referenceId: string, title: string) => Promise<void>;
  exportAllDataJSON: () => string;
  importBackupJSON: (raw: string) => Promise<void>;
  clearAllLocalData: () => Promise<void>;
}

const NotebookContext = createContext<NotebookContextValue | null>(null);

export function NotebookProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => readJson(GUEST_MODE_KEY, false));
  const [authError, setAuthError] = useState<string | null>(null);
  const [onboarded, setOnboarded] = useState<boolean>(() => readJson(ONBOARDING_KEY, false));
  const [prefs, setPrefs] = useState<UserPrefs>(() => {
    const saved = readJson<Partial<UserPrefs>>(PREFS_KEY, {});
    const savedWidgets = Array.isArray(saved.widgets)
      ? saved.widgets.filter((w) => w.id !== 'habitTracker')
      : [];
    const currencySymbol = !saved.currencySymbol || saved.currencySymbol === '$' ? '₹' : saved.currencySymbol;
    return {
      ...DEFAULT_PREFS,
      ...saved,
      currencySymbol,
      dashboardSections: {
        ...DEFAULT_DASHBOARD_SECTIONS,
        ...(saved.dashboardSections || {}),
      },
      widgets: savedWidgets.length >= 6 ? savedWidgets : DEFAULT_WIDGETS,
    };
  });
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const saved = readJson<Partial<UserPrefs>>(PREFS_KEY, {});
    return Boolean(saved.pinEnabled && saved.pinHash);
  });

  const [bundle, setBundle] = useState<LocalDataBundle>(() => {
    const saved = readJson<Partial<LocalDataBundle>>(LOCAL_DATA_KEY, {});
    return { ...EMPTY_BUNDLE, ...saved };
  });

  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncState, setSyncState] = useState<SyncState>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const isCloudSynced = Boolean(user && user.emailVerified);
  const activeOwnerId = user?.uid || 'guest';

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Apply theme class to document root strictly matching Tailwind v4 @custom-variant dark
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', prefs.theme === 'dark' ? '#013237' : '#EAF9E7');
    }
  }, [prefs.theme]);

  // Persist prefs
  useEffect(() => {
    writeJson(PREFS_KEY, prefs);
  }, [prefs]);

  // Persist local bundle for offline access & guest mode
  useEffect(() => {
    writeJson(LOCAL_DATA_KEY, bundle);
  }, [bundle]);

  // Online / Offline listeners
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setSyncState(isCloudSynced ? 'synced' : 'local');
    };
    const onOffline = () => {
      setIsOnline(false);
      setSyncState('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [isCloudSynced]);

  // Auth listener + redirect result resolution
  useEffect(() => {
    let active = true;

    getRedirectResult(auth)
      .then((result) => {
        if (!active || !result?.user) return;
        const fbUser = result.user;
        setUser(fbUser);
        setAuthError(null);
        setIsGuest(false);
        writeJson(GUEST_MODE_KEY, false);
        setPrefs((prev) => ({
          ...prev,
          name: prev.name || fbUser.displayName || '',
          email: fbUser.email || prev.email,
          photoUrl: fbUser.photoURL || prev.photoUrl,
        }));
        showToast('Signed in with Google');
      })
      .catch((err) => {
        if (!active) return;
        const friendly = getFriendlyAuthError(err, 'google');
        console.error('Google redirect sign-in failed:', err);
        setAuthError(friendly);
        showToast(friendly);
      });

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!active) return;
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        setAuthError(null);
        setIsGuest(false);
        writeJson(GUEST_MODE_KEY, false);
        setPrefs((prev) => ({
          ...prev,
          name: prev.name || fbUser.displayName || '',
          email: fbUser.email || prev.email,
          photoUrl: fbUser.photoURL || prev.photoUrl,
        }));
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [showToast]);

  // Firestore real-time listeners when authenticated & email verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setSyncState(isOnline ? 'local' : 'offline');
      return;
    }

    const uid = user.uid;
    setSyncState(isOnline ? 'syncing' : 'offline');

    // Ensure profile exists cleanly on first cloud login
    const profileRef = doc(db, 'users', uid);
    setDoc(
      profileRef,
      {
        ownerId: uid,
        name: (user.displayName || prefs.name || '').slice(0, 120),
        email: (user.email || '').slice(0, 254),
        photoUrl: (user.photoURL || '').slice(0, 1000),
        theme: prefs.theme,
        monthlyBudget: prefs.monthlyBudget,
        retentionDays: prefs.retentionDays,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    ).catch(() => {
      // Doc may already exist; ignore duplicate create rejection silently
    });

    const unsubs: (() => void)[] = [];

    const notesPath = `users/${uid}/notes`;
    unsubs.push(
      onSnapshot(
        query(collection(db, notesPath), where('ownerId', '==', uid), limit(200)),
        (snap) => {
          setBundle((prev) => {
            const notes: Note[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: uid,
                title: String(data.title || ''),
                content: String(data.content || ''),
                plainText: String(data.plainText || stripHtml(String(data.content || ''))),
                noteType: (data.noteType as NoteType) || 'text',
                color: (data.color as PaletteColor) || '#FFFFFF',
                folder: String(data.folder || 'General'),
                labels: Array.isArray(data.labels) ? data.labels.slice(0, 10) : [],
                pinned: Boolean(data.pinned),
                archived: Boolean(data.archived),
                deleted: Boolean(data.deleted),
                deletedAt: data.deletedAt ? String(data.deletedAt) : undefined,
                isPrivate: Boolean(data.isPrivate),
                locationName: data.locationName ? String(data.locationName) : undefined,
                locationLat: typeof data.locationLat === 'number' ? data.locationLat : undefined,
                locationLng: typeof data.locationLng === 'number' ? data.locationLng : undefined,
                arrivalReminder: Boolean(data.arrivalReminder),
                attachments: prev.attachmentsMap[d.id] || [],
                attachmentsCount: Number(data.attachmentsCount || 0),
                createdAt: tsToIso(data.createdAt),
                updatedAt: tsToIso(data.updatedAt),
              };
            });
            notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
            return { ...prev, notes };
          });
          setSyncState('synced');
          setLastSyncedAt(new Date().toISOString());
        },
        (err) => handleFirestoreError(err, OperationType.LIST, notesPath)
      )
    );

    const tasksPath = `users/${uid}/tasks`;
    unsubs.push(
      onSnapshot(
        query(collection(db, tasksPath), where('ownerId', '==', uid), limit(250)),
        (snap) => {
          setBundle((prev) => {
            const tasks: Task[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: uid,
                noteId: data.noteId ? String(data.noteId) : undefined,
                title: String(data.title || ''),
                description: data.description ? String(data.description) : undefined,
                priority: (data.priority as Task['priority']) || 'medium',
                dueDate: data.dueDate ? String(data.dueDate) : undefined,
                reminderTime: data.reminderTime ? String(data.reminderTime) : undefined,
                completed: Boolean(data.completed),
                orderIndex: Number(data.orderIndex ?? 0),
                labels: Array.isArray(data.labels) ? data.labels.slice(0, 10) : [],
                subtasks: prev.subtasksMap[d.id] || [],
                subtasksCount: Number(data.subtasksCount ?? (prev.subtasksMap[d.id]?.length || 0)),
                createdAt: tsToIso(data.createdAt),
                updatedAt: tsToIso(data.updatedAt),
              };
            });
            tasks.sort((a, b) => a.orderIndex - b.orderIndex);
            return { ...prev, tasks };
          });
        },
        (err) => handleFirestoreError(err, OperationType.LIST, tasksPath)
      )
    );

    const remindersPath = `users/${uid}/reminders`;
    unsubs.push(
      onSnapshot(
        query(collection(db, remindersPath), where('ownerId', '==', uid), limit(150)),
        (snap) => {
          const reminders: Reminder[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              noteId: data.noteId ? String(data.noteId) : undefined,
              title: String(data.title || ''),
              reminderDate: String(data.reminderDate || todayISO()),
              reminderTime: String(data.reminderTime || '09:00'),
              repeatType: (data.repeatType as Reminder['repeatType']) || 'none',
              status: data.status === 'completed' ? 'completed' : 'pending',
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          reminders.sort((a, b) =>
            `${a.reminderDate} ${a.reminderTime}`.localeCompare(`${b.reminderDate} ${b.reminderTime}`)
          );
          setBundle((prev) => ({ ...prev, reminders }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, remindersPath)
      )
    );

    const inboxPath = `users/${uid}/inbox`;
    unsubs.push(
      onSnapshot(
        query(collection(db, inboxPath), where('ownerId', '==', uid), limit(150)),
        (snap) => {
          const inbox: InboxItem[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              content: String(data.content || ''),
              itemType: (data.itemType as InboxItemType) || 'text',
              suggestedCategory: String(data.suggestedCategory || 'General'),
              suggestedTags: Array.isArray(data.suggestedTags) ? data.suggestedTags : [],
              linkUrl: data.linkUrl ? String(data.linkUrl) : undefined,
              createdAt: tsToIso(data.createdAt),
            };
          });
          inbox.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setBundle((prev) => ({ ...prev, inbox }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, inboxPath)
      )
    );

    const expensesPath = `users/${uid}/expenses`;
    unsubs.push(
      onSnapshot(
        query(collection(db, expensesPath), where('ownerId', '==', uid), limit(250)),
        (snap) => {
          const expenses: Expense[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              title: String(data.title || ''),
              amount: Number(data.amount || 0),
              category: (data.category as Expense['category']) || 'Other',
              paymentMethod: (data.paymentMethod as Expense['paymentMethod']) || 'Cash',
              date: String(data.date || todayISO()),
              description: data.description ? String(data.description) : undefined,
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          expenses.sort((a, b) => b.date.localeCompare(a.date));
          setBundle((prev) => ({ ...prev, expenses }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, expensesPath)
      )
    );

    const habitsPath = `users/${uid}/habits`;
    unsubs.push(
      onSnapshot(
        query(collection(db, habitsPath), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const habits: Habit[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              title: String(data.title || ''),
              frequency: (data.frequency as Habit['frequency']) || 'daily',
              reminderTime: data.reminderTime ? String(data.reminderTime) : undefined,
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setBundle((prev) => ({ ...prev, habits }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, habitsPath)
      )
    );

    const habitRecordsPath = `users/${uid}/habitRecords`;
    unsubs.push(
      onSnapshot(
        query(collection(db, habitRecordsPath), where('ownerId', '==', uid), limit(400)),
        (snap) => {
          const habitRecords: HabitRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              habitId: String(data.habitId || ''),
              date: String(data.date || ''),
              completed: Boolean(data.completed),
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setBundle((prev) => ({ ...prev, habitRecords }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, habitRecordsPath)
      )
    );

    const activityPath = `users/${uid}/activity`;
    unsubs.push(
      onSnapshot(
        query(collection(db, activityPath), where('ownerId', '==', uid), limit(200)),
        (snap) => {
          const activity: ActivityItem[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              activityType: (data.activityType as ActivityType) || 'note',
              referenceId: String(data.referenceId || ''),
              title: String(data.title || ''),
              timestamp: tsToIso(data.timestamp),
            };
          });
          activity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          setBundle((prev) => ({ ...prev, activity }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, activityPath)
      )
    );

    const templatesPath = `users/${uid}/templates`;
    unsubs.push(
      onSnapshot(
        query(collection(db, templatesPath), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const customTemplates: TemplateItem[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              title: String(data.title || ''),
              category: (data.category as TemplateCategory) || 'Personal',
              description: String(data.description || ''),
              content: String(data.content || ''),
              isCustom: true,
              createdAt: tsToIso(data.createdAt),
              updatedAt: tsToIso(data.updatedAt),
            };
          });
          setBundle((prev) => ({ ...prev, customTemplates }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, templatesPath)
      )
    );

    const clipsPath = `users/${uid}/clipboard`;
    unsubs.push(
      onSnapshot(
        query(collection(db, clipsPath), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const clips: ClipItem[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: uid,
              title: data.title ? String(data.title) : undefined,
              content: String(data.content || ''),
              clipType: (data.clipType as ClipItem['clipType']) || 'text',
              labels: Array.isArray(data.labels) ? data.labels : [],
              createdAt: tsToIso(data.createdAt),
            };
          });
          clips.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setBundle((prev) => ({ ...prev, clips }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, clipsPath)
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, user?.emailVerified]);

  const completeOnboarding = useCallback(() => {
    setOnboarded(true);
    writeJson(ONBOARDING_KEY, true);
  }, []);

  const enterGuestMode = useCallback(() => {
    setIsGuest(true);
    writeJson(GUEST_MODE_KEY, true);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const result = await signInWithPopup(auth, googleProvider);
      if (result?.user) {
        const fbUser = result.user;
        setUser(fbUser);
        setIsGuest(false);
        writeJson(GUEST_MODE_KEY, false);
        setPrefs((prev) => ({
          ...prev,
          name: prev.name || fbUser.displayName || '',
          email: fbUser.email || prev.email,
          photoUrl: fbUser.photoURL || prev.photoUrl,
        }));
        showToast('Signed in with Google');
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          showToast('Popup blocked — redirecting to Google Sign-In...');
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const redirectMsg = getFriendlyAuthError(redirectErr, 'google');
          console.error('Google redirect fallback failed:', redirectErr);
          setAuthError(redirectMsg);
          showToast(redirectMsg);
          throw new Error(redirectMsg);
        }
      }
      const friendly = getFriendlyAuthError(err, 'google');
      console.error('Google Sign-In failed:', code || err);
      setAuthError(friendly);
      showToast(friendly);
      throw new Error(friendly);
    }
  }, [showToast]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    await setPersistence(auth, browserLocalPersistence).catch(() => {});
    await signInWithEmailAndPassword(auth, email.trim(), password);
    setIsGuest(false);
    writeJson(GUEST_MODE_KEY, false);
  }, []);

  const signupWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    await setPersistence(auth, browserLocalPersistence).catch(() => {});
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // ignore rate limits
    }
    setIsGuest(false);
    writeJson(GUEST_MODE_KEY, false);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const refreshVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = auth.currentUser.emailVerified;
    setUser(auth.currentUser);
    return verified;
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
    setIsGuest(false);
    writeJson(GUEST_MODE_KEY, false);
    showToast('Signed out');
  }, [showToast]);

  const deleteAccountData = useCallback(async () => {
    if (user && user.emailVerified) {
      const uid = user.uid;
      try {
        await deleteDoc(doc(db, 'users', uid));
      } catch {
        // continue clearing local data
      }
      await firebaseSignOut(auth);
    }
    setBundle(EMPTY_BUNDLE);
    await clearAllMediaData();
    localStorage.removeItem(LOCAL_DATA_KEY);
    setIsGuest(false);
    writeJson(GUEST_MODE_KEY, false);
    showToast('Account data cleared');
  }, [user, showToast]);

  const updatePrefs = useCallback(
    (patch: Partial<UserPrefs>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        if (isCloudSynced && user) {
          const allowedPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.name !== undefined) allowedPatch.name = patch.name.slice(0, 120);
          if (patch.theme !== undefined) allowedPatch.theme = patch.theme;
          if (patch.monthlyBudget !== undefined) allowedPatch.monthlyBudget = Math.max(0, patch.monthlyBudget);
          if (patch.retentionDays !== undefined) allowedPatch.retentionDays = Math.min(365, Math.max(1, patch.retentionDays));
          if (Object.keys(allowedPatch).length > 1) {
            updateDoc(doc(db, 'users', user.uid), allowedPatch).catch(() => {});
          }
        }
        return next;
      });
    },
    [isCloudSynced, user]
  );

  const manualSyncNow = useCallback(async () => {
    if (!isCloudSynced || !user) {
      showToast('Working offline in local storage');
      return;
    }
    setSyncState('syncing');
    try {
      await getDocs(query(collection(db, `users/${user.uid}/notes`), where('ownerId', '==', user.uid), limit(1)));
      setSyncState('synced');
      setLastSyncedAt(new Date().toISOString());
      showToast('Cloud backup up to date');
    } catch (err) {
      setSyncState('offline');
      handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/notes`);
    }
  }, [isCloudSynced, user, showToast]);

  const logActivity = useCallback(
    async (activityType: ActivityType, referenceId: string, title: string) => {
      const id = safeId('act');
      const now = new Date().toISOString();
      const item: ActivityItem = {
        id,
        ownerId: activeOwnerId,
        activityType,
        referenceId: referenceId.slice(0, 128),
        title: (title || 'Untitled').slice(0, 240),
        timestamp: now,
      };
      setBundle((prev) => ({
        ...prev,
        activity: [item, ...prev.activity].slice(0, 200),
      }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/activity`;
        try {
          await setDoc(doc(db, path, id), {
            ownerId: user.uid,
            activityType: item.activityType,
            referenceId: item.referenceId,
            title: item.title,
            timestamp: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [activeOwnerId, isCloudSynced, user]
  );

  // NOTES CRUD
  const createNote = useCallback(
    async (partial: Partial<Note> = {}): Promise<Note> => {
      const id = safeId('note');
      const now = new Date().toISOString();
      const content = (partial.content || '').slice(0, 200000);
      const attachments = partial.attachments || [];
      const note: Note = {
        id,
        ownerId: activeOwnerId,
        title: (partial.title || '').slice(0, 200),
        content,
        plainText: (partial.plainText ?? stripHtml(content)).slice(0, 200000),
        noteType: partial.noteType || 'text',
        color: partial.color || (prefs.theme === 'dark' ? '#013237' : '#FFFFFF'),
        folder: (partial.folder || 'General').slice(0, 80),
        labels: (partial.labels || []).slice(0, 10),
        pinned: Boolean(partial.pinned),
        archived: Boolean(partial.archived),
        deleted: false,
        isPrivate: Boolean(partial.isPrivate),
        locationName: partial.locationName,
        locationLat: partial.locationLat,
        locationLng: partial.locationLng,
        arrivalReminder: partial.arrivalReminder,
        attachments,
        attachmentsCount: attachments.length,
        createdAt: now,
        updatedAt: now,
      };
      setBundle((prev) => ({
        ...prev,
        notes: [note, ...prev.notes],
        attachmentsMap: { ...prev.attachmentsMap, [id]: attachments },
      }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/notes`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          title: note.title,
          content: note.content,
          plainText: note.plainText,
          noteType: note.noteType,
          color: note.color,
          folder: note.folder,
          labels: note.labels.map((l) => l.slice(0, 40)),
          pinned: note.pinned,
          archived: note.archived,
          deleted: note.deleted,
          isPrivate: note.isPrivate,
          attachmentsCount: note.attachmentsCount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (note.locationName) payload.locationName = note.locationName.slice(0, 200);
        if (typeof note.locationLat === 'number') payload.locationLat = note.locationLat;
        if (typeof note.locationLng === 'number') payload.locationLng = note.locationLng;
        if (note.arrivalReminder !== undefined) payload.arrivalReminder = note.arrivalReminder;
        try {
          await setDoc(doc(db, path, id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      const actType: ActivityType =
        note.noteType === 'voice'
          ? 'voice'
          : note.noteType === 'drawing'
            ? 'drawing'
            : note.noteType === 'image' || note.noteType === 'scan'
              ? 'photo'
              : note.noteType === 'journal'
                ? 'journal'
                : 'note';
      logActivity(actType, id, note.title || `New ${note.noteType} note`).catch(() => {});
      return note;
    },
    [activeOwnerId, isCloudSynced, logActivity, prefs.theme, user]
  );

  const updateNote = useCallback(
    async (noteId: string, patch: Partial<Note>, saveVersion = false) => {
      const now = new Date().toISOString();
      let existingNote: Note | undefined;
      setBundle((prev) => {
        existingNote = prev.notes.find((n) => n.id === noteId);
        const notes = prev.notes.map((n) => {
          if (n.id !== noteId) return n;
          const nextContent = patch.content !== undefined ? patch.content : n.content;
          const nextAttachments = patch.attachments !== undefined ? patch.attachments : n.attachments;
          return {
            ...n,
            ...patch,
            plainText: patch.plainText !== undefined ? patch.plainText : stripHtml(nextContent),
            attachments: nextAttachments,
            attachmentsCount: nextAttachments.length,
            updatedAt: now,
          };
        });
        const attachmentsMap =
          patch.attachments !== undefined
            ? { ...prev.attachmentsMap, [noteId]: patch.attachments }
            : prev.attachmentsMap;
        let versions = prev.versions;
        if (saveVersion && existingNote && (existingNote.content || existingNote.title)) {
          const v: NoteVersion = {
            id: safeId('ver'),
            noteId,
            title: existingNote.title,
            content: existingNote.content,
            savedAt: now,
          };
          versions = {
            ...prev.versions,
            [noteId]: [v, ...(prev.versions[noteId] || [])].slice(0, 20),
          };
        }
        return { ...prev, notes, attachmentsMap, versions };
      });

      if (isCloudSynced && user) {
        const path = `users/${user.uid}/notes/${noteId}`;
        const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.title !== undefined) payload.title = patch.title.slice(0, 200);
        if (patch.content !== undefined) {
          payload.content = patch.content.slice(0, 200000);
          payload.plainText = stripHtml(patch.content).slice(0, 200000);
        }
        if (patch.noteType !== undefined) payload.noteType = patch.noteType;
        if (patch.color !== undefined) payload.color = patch.color;
        if (patch.folder !== undefined) payload.folder = patch.folder.slice(0, 80);
        if (patch.labels !== undefined) payload.labels = patch.labels.slice(0, 10).map((l) => l.slice(0, 40));
        if (patch.pinned !== undefined) payload.pinned = patch.pinned;
        if (patch.archived !== undefined) payload.archived = patch.archived;
        if (patch.deleted !== undefined) payload.deleted = patch.deleted;
        if (patch.deletedAt !== undefined) {
          payload.deletedAt = patch.deletedAt ? patch.deletedAt.slice(0, 40) : deleteField();
        }
        if (patch.isPrivate !== undefined) payload.isPrivate = patch.isPrivate;
        if (patch.locationName !== undefined) {
          payload.locationName = patch.locationName ? patch.locationName.slice(0, 200) : deleteField();
        }
        if (patch.locationLat !== undefined) {
          payload.locationLat = typeof patch.locationLat === 'number' ? patch.locationLat : deleteField();
        }
        if (patch.locationLng !== undefined) {
          payload.locationLng = typeof patch.locationLng === 'number' ? patch.locationLng : deleteField();
        }
        if (patch.arrivalReminder !== undefined) payload.arrivalReminder = patch.arrivalReminder;
        if (patch.attachments !== undefined) payload.attachmentsCount = Math.min(100, patch.attachments.length);

        try {
          await updateDoc(doc(db, 'users', user.uid, 'notes', noteId), payload);
          if (saveVersion && existingNote && (existingNote.content || existingNote.title)) {
            const verId = safeId('ver');
            await setDoc(doc(db, 'users', user.uid, 'notes', noteId, 'versions', verId), {
              ownerId: user.uid,
              noteId,
              title: existingNote.title.slice(0, 200),
              content: existingNote.content.slice(0, 200000),
              savedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [isCloudSynced, user]
  );

  const getNoteVersions = useCallback(
    async (noteId: string): Promise<NoteVersion[]> => {
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/notes/${noteId}/versions`;
        try {
          const snap = await getDocs(
            query(collection(db, path), where('ownerId', '==', user.uid), orderBy('savedAt', 'desc'), limit(20))
          );
          return snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              noteId,
              title: String(data.title || ''),
              content: String(data.content || ''),
              savedAt: tsToIso(data.savedAt),
            };
          });
        } catch {
          return bundle.versions[noteId] || [];
        }
      }
      return bundle.versions[noteId] || [];
    },
    [bundle.versions, isCloudSynced, user]
  );

  const restoreNoteVersion = useCallback(
    async (noteId: string, version: NoteVersion) => {
      await updateNote(noteId, { title: version.title, content: version.content }, true);
      showToast('Restored previous version');
    },
    [updateNote, showToast]
  );

  const duplicateNote = useCallback(
    async (noteId: string): Promise<Note | null> => {
      const target = bundle.notes.find((n) => n.id === noteId);
      if (!target) return null;
      const copy = await createNote({
        ...target,
        title: `${target.title || 'Untitled'} (Copy)`,
        pinned: false,
        archived: false,
      });
      showToast('Note duplicated');
      return copy;
    },
    [bundle.notes, createNote, showToast]
  );

  const deleteNotePermanent = useCallback(
    async (noteId: string) => {
      setBundle((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
      }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/notes/${noteId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'notes', noteId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      showToast('Note permanently deleted');
    },
    [isCloudSynced, user, showToast]
  );

  const emptyTrash = useCallback(async () => {
    const trashed = bundle.notes.filter((n) => n.deleted);
    for (const n of trashed) {
      await deleteNotePermanent(n.id);
    }
  }, [bundle.notes, deleteNotePermanent]);

  // TASKS CRUD
  const createTask = useCallback(
    async (partial: Partial<Task> & { title: string }): Promise<Task> => {
      const id = safeId('task');
      const now = new Date().toISOString();
      const subtasks = partial.subtasks || [];
      const task: Task = {
        id,
        ownerId: activeOwnerId,
        noteId: partial.noteId,
        title: partial.title.trim().slice(0, 240),
        description: partial.description?.slice(0, 2000),
        priority: partial.priority || 'medium',
        dueDate: partial.dueDate,
        reminderTime: partial.reminderTime,
        completed: Boolean(partial.completed),
        orderIndex: partial.orderIndex ?? bundle.tasks.length,
        labels: (partial.labels || []).slice(0, 10),
        subtasks,
        subtasksCount: subtasks.length,
        createdAt: now,
        updatedAt: now,
      };
      setBundle((prev) => ({
        ...prev,
        tasks: [...prev.tasks, task],
        subtasksMap: { ...prev.subtasksMap, [id]: subtasks },
      }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/tasks`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          title: task.title,
          priority: task.priority,
          completed: task.completed,
          orderIndex: task.orderIndex,
          labels: task.labels.map((l) => l.slice(0, 40)),
          subtasksCount: Math.min(50, task.subtasksCount),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (task.noteId) payload.noteId = task.noteId.slice(0, 128);
        if (task.description) payload.description = task.description.slice(0, 2000);
        if (task.dueDate) payload.dueDate = task.dueDate.slice(0, 40);
        if (task.reminderTime) payload.reminderTime = task.reminderTime.slice(0, 40);
        try {
          await setDoc(doc(db, path, id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return task;
    },
    [activeOwnerId, bundle.tasks.length, isCloudSynced, user]
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<Task>) => {
      const now = new Date().toISOString();
      const prevTask = bundle.tasks.find((t) => t.id === taskId);
      setBundle((prev) => {
        const tasks = prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const nextSubtasks = patch.subtasks !== undefined ? patch.subtasks : t.subtasks;
          return {
            ...t,
            ...patch,
            subtasks: nextSubtasks,
            subtasksCount: nextSubtasks.length,
            updatedAt: now,
          };
        });
        const subtasksMap =
          patch.subtasks !== undefined
            ? { ...prev.subtasksMap, [taskId]: patch.subtasks }
            : prev.subtasksMap;
        return { ...prev, tasks, subtasksMap };
      });
      if (patch.completed && prevTask && !prevTask.completed) {
        logActivity('task', taskId, `Completed: ${prevTask.title}`).catch(() => {});
      }
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/tasks/${taskId}`;
        const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.noteId !== undefined) payload.noteId = patch.noteId ? patch.noteId.slice(0, 128) : deleteField();
        if (patch.title !== undefined) payload.title = patch.title.slice(0, 240);
        if (patch.description !== undefined) {
          payload.description = patch.description ? patch.description.slice(0, 2000) : deleteField();
        }
        if (patch.priority !== undefined) payload.priority = patch.priority;
        if (patch.dueDate !== undefined) payload.dueDate = patch.dueDate ? patch.dueDate.slice(0, 40) : deleteField();
        if (patch.reminderTime !== undefined) {
          payload.reminderTime = patch.reminderTime ? patch.reminderTime.slice(0, 40) : deleteField();
        }
        if (patch.completed !== undefined) payload.completed = patch.completed;
        if (patch.orderIndex !== undefined) payload.orderIndex = patch.orderIndex;
        if (patch.labels !== undefined) payload.labels = patch.labels.slice(0, 10).map((l) => l.slice(0, 40));
        if (patch.subtasks !== undefined) payload.subtasksCount = Math.min(50, patch.subtasks.length);
        try {
          await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [bundle.tasks, isCloudSynced, logActivity, user]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      setBundle((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
      if (isCloudSynced && user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'tasks', taskId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/tasks/${taskId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  const reorderTasks = useCallback(
    async (orderedIds: string[]) => {
      setBundle((prev) => {
        const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
        const next = [...prev.tasks]
          .map((t) => (orderMap.has(t.id) ? { ...t, orderIndex: orderMap.get(t.id)! } : t))
          .sort((a, b) => a.orderIndex - b.orderIndex);
        return { ...prev, tasks: next };
      });
      if (isCloudSynced && user) {
        await Promise.all(
          orderedIds.map((id, idx) =>
            updateDoc(doc(db, 'users', user.uid, 'tasks', id), {
              orderIndex: idx,
              updatedAt: serverTimestamp(),
            }).catch(() => {})
          )
        );
      }
    },
    [isCloudSynced, user]
  );

  // REMINDERS CRUD
  const createReminder = useCallback(
    async (partial: Omit<Reminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<Reminder> => {
      const id = safeId('rem');
      const now = new Date().toISOString();
      const reminder: Reminder = {
        ...partial,
        id,
        ownerId: activeOwnerId,
        title: partial.title.trim().slice(0, 240),
        createdAt: now,
        updatedAt: now,
      };
      setBundle((prev) => ({
        ...prev,
        reminders: [...prev.reminders, reminder].sort((a, b) =>
          `${a.reminderDate} ${a.reminderTime}`.localeCompare(`${b.reminderDate} ${b.reminderTime}`)
        ),
      }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/reminders`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          title: reminder.title,
          reminderDate: reminder.reminderDate.slice(0, 20),
          reminderTime: reminder.reminderTime.slice(0, 16),
          repeatType: reminder.repeatType,
          status: reminder.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (reminder.noteId) payload.noteId = reminder.noteId.slice(0, 128);
        try {
          await setDoc(doc(db, path, id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return reminder;
    },
    [activeOwnerId, isCloudSynced, user]
  );

  const updateReminder = useCallback(
    async (reminderId: string, patch: Partial<Reminder>) => {
      const prevRem = bundle.reminders.find((r) => r.id === reminderId);
      setBundle((prev) => ({
        ...prev,
        reminders: prev.reminders
          .map((r) => (r.id === reminderId ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r))
          .sort((a, b) =>
            `${a.reminderDate} ${a.reminderTime}`.localeCompare(`${b.reminderDate} ${b.reminderTime}`)
          ),
      }));
      if (patch.status === 'completed' && prevRem && prevRem.status !== 'completed') {
        logActivity('reminder', reminderId, `Completed: ${prevRem.title}`).catch(() => {});
      }
      if (isCloudSynced && user) {
        const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.title !== undefined) payload.title = patch.title.slice(0, 240);
        if (patch.reminderDate !== undefined) payload.reminderDate = patch.reminderDate.slice(0, 20);
        if (patch.reminderTime !== undefined) payload.reminderTime = patch.reminderTime.slice(0, 16);
        if (patch.repeatType !== undefined) payload.repeatType = patch.repeatType;
        if (patch.status !== undefined) payload.status = patch.status;
        if (patch.noteId !== undefined) payload.noteId = patch.noteId ? patch.noteId.slice(0, 128) : deleteField();
        try {
          await updateDoc(doc(db, 'users', user.uid, 'reminders', reminderId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/reminders/${reminderId}`);
        }
      }
    },
    [bundle.reminders, isCloudSynced, logActivity, user]
  );

  const deleteReminder = useCallback(
    async (reminderId: string) => {
      setBundle((prev) => ({
        ...prev,
        reminders: prev.reminders.filter((r) => r.id !== reminderId),
      }));
      if (isCloudSynced && user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'reminders', reminderId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/reminders/${reminderId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  // SMART INBOX
  const createInboxItem = useCallback(
    async (content: string, itemType: InboxItemType = 'text', mediaKey?: string): Promise<InboxItem> => {
      const id = safeId('inb');
      const now = new Date().toISOString();
      const meta = suggestInboxMeta(content, itemType);
      const item: InboxItem = {
        id,
        ownerId: activeOwnerId,
        content: content.trim().slice(0, 20000),
        itemType,
        suggestedCategory: meta.category,
        suggestedTags: meta.tags,
        linkUrl: meta.linkUrl,
        mediaKey,
        createdAt: now,
      };
      setBundle((prev) => ({ ...prev, inbox: [item, ...prev.inbox] }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/inbox`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          content: item.content,
          itemType: item.itemType,
          suggestedCategory: item.suggestedCategory,
          suggestedTags: item.suggestedTags,
          createdAt: serverTimestamp(),
        };
        if (item.linkUrl) payload.linkUrl = item.linkUrl.slice(0, 1000);
        try {
          await setDoc(doc(db, path, id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      showToast('Saved to Smart Inbox');
      return item;
    },
    [activeOwnerId, isCloudSynced, showToast, user]
  );

  const deleteInboxItem = useCallback(
    async (itemId: string) => {
      setBundle((prev) => ({ ...prev, inbox: prev.inbox.filter((i) => i.id !== itemId) }));
      if (isCloudSynced && user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'inbox', itemId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/inbox/${itemId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  const convertInboxToNote = useCallback(
    async (item: InboxItem): Promise<Note> => {
      const note = await createNote({
        title: item.content.split('\n')[0].slice(0, 70),
        content: `<p>${item.content.replace(/\n/g, '<br/>')}</p>`,
        labels: item.suggestedTags.slice(0, 5),
        folder: item.suggestedCategory,
        noteType: item.itemType === 'voice' ? 'voice' : item.itemType === 'image' ? 'image' : 'text',
      });
      await deleteInboxItem(item.id);
      showToast('Moved to Notes');
      return note;
    },
    [createNote, deleteInboxItem, showToast]
  );

  const convertInboxToTask = useCallback(
    async (item: InboxItem): Promise<Task> => {
      const task = await createTask({
        title: item.content.split('\n')[0].slice(0, 140),
        description: item.content,
        labels: item.suggestedTags.slice(0, 5),
        dueDate: todayISO(),
      });
      await deleteInboxItem(item.id);
      showToast('Converted to Task');
      return task;
    },
    [createTask, deleteInboxItem, showToast]
  );

  const convertInboxToReminder = useCallback(
    async (item: InboxItem): Promise<Reminder> => {
      const rem = await createReminder({
        title: item.content.split('\n')[0].slice(0, 140),
        reminderDate: todayISO(),
        reminderTime: '18:00',
        repeatType: 'none',
        status: 'pending',
      });
      await deleteInboxItem(item.id);
      showToast('Converted to Reminder');
      return rem;
    },
    [createReminder, deleteInboxItem, showToast]
  );

  // EXPENSES
  const createExpense = useCallback(
    async (partial: Omit<Expense, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<Expense> => {
      const id = safeId('exp');
      const now = new Date().toISOString();
      const exp: Expense = {
        ...partial,
        id,
        ownerId: activeOwnerId,
        title: partial.title.trim().slice(0, 160),
        amount: Math.max(0, Number(partial.amount) || 0),
        createdAt: now,
        updatedAt: now,
      };
      setBundle((prev) => ({
        ...prev,
        expenses: [exp, ...prev.expenses].sort((a, b) => b.date.localeCompare(a.date)),
      }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/expenses`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          title: exp.title,
          amount: exp.amount,
          category: exp.category,
          paymentMethod: exp.paymentMethod,
          date: exp.date.slice(0, 20),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (exp.description) payload.description = exp.description.slice(0, 1000);
        try {
          await setDoc(doc(db, path, id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      logActivity('expense', id, `${exp.title} (₹${exp.amount.toFixed(2)})`).catch(() => {});
      return exp;
    },
    [activeOwnerId, isCloudSynced, logActivity, user]
  );

  const updateExpense = useCallback(
    async (expenseId: string, patch: Partial<Expense>) => {
      setBundle((prev) => ({
        ...prev,
        expenses: prev.expenses
          .map((e) => (e.id === expenseId ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e))
          .sort((a, b) => b.date.localeCompare(a.date)),
      }));
      if (isCloudSynced && user) {
        const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.title !== undefined) payload.title = patch.title.slice(0, 160);
        if (patch.amount !== undefined) payload.amount = Math.max(0, Number(patch.amount) || 0);
        if (patch.category !== undefined) payload.category = patch.category;
        if (patch.paymentMethod !== undefined) payload.paymentMethod = patch.paymentMethod;
        if (patch.date !== undefined) payload.date = patch.date.slice(0, 20);
        if (patch.description !== undefined) {
          payload.description = patch.description ? patch.description.slice(0, 1000) : deleteField();
        }
        try {
          await updateDoc(doc(db, 'users', user.uid, 'expenses', expenseId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/expenses/${expenseId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  const deleteExpense = useCallback(
    async (expenseId: string) => {
      setBundle((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== expenseId) }));
      if (isCloudSynced && user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'expenses', expenseId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/expenses/${expenseId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  // HABITS
  const createHabit = useCallback(
    async (partial: Omit<Habit, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<Habit> => {
      const id = safeId('hab');
      const now = new Date().toISOString();
      const habit: Habit = {
        ...partial,
        id,
        ownerId: activeOwnerId,
        title: partial.title.trim().slice(0, 120),
        createdAt: now,
        updatedAt: now,
      };
      setBundle((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/habits`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          title: habit.title,
          frequency: habit.frequency,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (habit.reminderTime) payload.reminderTime = habit.reminderTime.slice(0, 16);
        try {
          await setDoc(doc(db, path, id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return habit;
    },
    [activeOwnerId, isCloudSynced, user]
  );

  const updateHabit = useCallback(
    async (habitId: string, patch: Partial<Habit>) => {
      setBundle((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, ...patch, updatedAt: new Date().toISOString() } : h)),
      }));
      if (isCloudSynced && user) {
        const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.title !== undefined) payload.title = patch.title.slice(0, 120);
        if (patch.frequency !== undefined) payload.frequency = patch.frequency;
        if (patch.reminderTime !== undefined) {
          payload.reminderTime = patch.reminderTime ? patch.reminderTime.slice(0, 16) : deleteField();
        }
        try {
          await updateDoc(doc(db, 'users', user.uid, 'habits', habitId), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/habits/${habitId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      setBundle((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        habitRecords: prev.habitRecords.filter((r) => r.habitId !== habitId),
      }));
      if (isCloudSynced && user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'habits', habitId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/habits/${habitId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  const toggleHabitDate = useCallback(
    async (habitId: string, dateISO: string) => {
      const recordId = `${habitId}_${dateISO.replace(/[^0-9]/g, '')}`;
      const existingRec = bundle.habitRecords.find((r) => r.habitId === habitId && r.date === dateISO);
      const nextCompleted = !existingRec?.completed;
      const now = new Date().toISOString();

      setBundle((prev) => {
        const others = prev.habitRecords.filter((r) => !(r.habitId === habitId && r.date === dateISO));
        return {
          ...prev,
          habitRecords: [
            ...others,
            { id: existingRec?.id || recordId, ownerId: activeOwnerId, habitId, date: dateISO, completed: nextCompleted, updatedAt: now },
          ],
        };
      });
      if (nextCompleted) {
        const h = bundle.habits.find((x) => x.id === habitId);
        if (h) logActivity('habit', habitId, `Completed habit: ${h.title}`).catch(() => {});
      }
      if (isCloudSynced && user) {
        const docId = existingRec?.id || recordId;
        const path = `users/${user.uid}/habitRecords/${docId}`;
        try {
          if (existingRec) {
            await updateDoc(doc(db, 'users', user.uid, 'habitRecords', docId), {
              completed: nextCompleted,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'users', user.uid, 'habitRecords', docId), {
              ownerId: user.uid,
              habitId,
              date: dateISO.slice(0, 20),
              completed: nextCompleted,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [activeOwnerId, bundle.habitRecords, bundle.habits, isCloudSynced, logActivity, user]
  );

  // TEMPLATES
  const createTemplate = useCallback(
    async (partial: { title: string; category: TemplateCategory; description: string; content: string }): Promise<TemplateItem> => {
      const id = safeId('tpl');
      const now = new Date().toISOString();
      const tpl: TemplateItem = {
        id,
        ownerId: activeOwnerId,
        title: partial.title.trim().slice(0, 140),
        category: partial.category,
        description: partial.description.slice(0, 400),
        content: partial.content.slice(0, 50000),
        isCustom: true,
        createdAt: now,
        updatedAt: now,
      };
      setBundle((prev) => ({ ...prev, customTemplates: [tpl, ...prev.customTemplates] }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/templates`;
        try {
          await setDoc(doc(db, path, id), {
            ownerId: user.uid,
            title: tpl.title,
            category: tpl.category,
            description: tpl.description,
            content: tpl.content,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      showToast('Custom template saved');
      return tpl;
    },
    [activeOwnerId, isCloudSynced, showToast, user]
  );

  const deleteTemplate = useCallback(
    async (templateId: string) => {
      setBundle((prev) => ({ ...prev, customTemplates: prev.customTemplates.filter((t) => t.id !== templateId) }));
      if (isCloudSynced && user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'templates', templateId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/templates/${templateId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  // CLIPBOARD
  const createClip = useCallback(
    async (partial: { title?: string; content: string; clipType: 'text' | 'link' | 'snippet'; labels?: string[] }): Promise<ClipItem> => {
      const id = safeId('clip');
      const now = new Date().toISOString();
      const clip: ClipItem = {
        id,
        ownerId: activeOwnerId,
        title: partial.title?.slice(0, 140),
        content: partial.content.trim().slice(0, 20000),
        clipType: partial.clipType,
        labels: (partial.labels || []).slice(0, 10),
        createdAt: now,
      };
      setBundle((prev) => ({ ...prev, clips: [clip, ...prev.clips] }));
      if (isCloudSynced && user) {
        const path = `users/${user.uid}/clipboard`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          content: clip.content,
          clipType: clip.clipType,
          labels: clip.labels,
          createdAt: serverTimestamp(),
        };
        if (clip.title) payload.title = clip.title;
        try {
          await setDoc(doc(db, path, id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      showToast('Snippet saved');
      return clip;
    },
    [activeOwnerId, isCloudSynced, showToast, user]
  );

  const deleteClip = useCallback(
    async (clipId: string) => {
      setBundle((prev) => ({ ...prev, clips: prev.clips.filter((c) => c.id !== clipId) }));
      if (isCloudSynced && user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'clipboard', clipId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/clipboard/${clipId}`);
        }
      }
    },
    [isCloudSynced, user]
  );

  // BACKUP & RESTORE
  const exportAllDataJSON = useCallback((): string => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'NOTEBOOK',
        prefs: { ...prefs, pinHash: undefined, pinEnabled: false },
        data: bundle,
      },
      null,
      2
    );
  }, [bundle, prefs]);

  const importBackupJSON = useCallback(
    async (raw: string) => {
      const parsed = JSON.parse(raw) as { data?: Partial<LocalDataBundle> };
      if (!parsed || !parsed.data) throw new Error('Invalid backup format');
      const merged: LocalDataBundle = { ...EMPTY_BUNDLE, ...parsed.data };
      setBundle(merged);
      showToast('Backup restored locally');
    },
    [showToast]
  );

  const clearAllLocalData = useCallback(async () => {
    setBundle(EMPTY_BUNDLE);
    await clearAllMediaData();
    localStorage.removeItem(LOCAL_DATA_KEY);
    showToast('Local workspace cleared');
  }, [showToast]);

  return (
    <NotebookContext.Provider
      value={{
        authReady,
        user,
        isGuest,
        isCloudSynced,
        authError,
        clearAuthError,
        onboarded,
        completeOnboarding,
        enterGuestMode,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        resetPassword,
        signOutUser,
        deleteAccountData,
        refreshVerification,
        isLocked,
        unlockApp: () => setIsLocked(false),
        lockApp: () => {
          if (prefs.pinEnabled && prefs.pinHash) setIsLocked(true);
        },
        prefs,
        updatePrefs,
        syncState,
        lastSyncedAt,
        isOnline,
        manualSyncNow,
        toast,
        showToast,
        notes: bundle.notes,
        tasks: bundle.tasks,
        reminders: bundle.reminders,
        inbox: bundle.inbox,
        expenses: bundle.expenses,
        habits: bundle.habits,
        habitRecords: bundle.habitRecords,
        activity: bundle.activity,
        customTemplates: bundle.customTemplates,
        clips: bundle.clips,
        getNoteVersions,
        createNote,
        updateNote,
        duplicateNote,
        deleteNotePermanent,
        emptyTrash,
        restoreNoteVersion,
        createTask,
        updateTask,
        deleteTask,
        reorderTasks,
        createReminder,
        updateReminder,
        deleteReminder,
        createInboxItem,
        deleteInboxItem,
        convertInboxToNote,
        convertInboxToTask,
        convertInboxToReminder,
        createExpense,
        updateExpense,
        deleteExpense,
        createHabit,
        updateHabit,
        deleteHabit,
        toggleHabitDate,
        createTemplate,
        deleteTemplate,
        createClip,
        deleteClip,
        logActivity,
        exportAllDataJSON,
        importBackupJSON,
        clearAllLocalData,
      }}
    >
      {children}
    </NotebookContext.Provider>
  );
}

export function useNotebook(): NotebookContextValue {
  const ctx = useContext(NotebookContext);
  if (!ctx) throw new Error('useNotebook must be used inside NotebookProvider');
  return ctx;
}
