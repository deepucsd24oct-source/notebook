import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check, Clock, ExternalLink, X } from 'lucide-react';
import { Note, Reminder } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import {
  computeNextOccurrence,
  computeSnoozeDateTime,
  getReminderKey,
  markReminderNotified,
  parseReminderTimestamp,
  playReminderChime,
  readNotifiedMap,
  registerNotificationSW,
  showDeviceNotification,
} from '../../lib/notifications';
import { formatDisplayDate } from '../../lib/utils';

const MISSED_WINDOW_MS = 12 * 60 * 60 * 1000; // Catch up reminders due within the last 12h
const POLL_INTERVAL_MS = 15_000;
const MAX_TIMEOUT_MS = 24 * 60 * 60 * 1000;

interface ReminderAlertManagerProps {
  onOpenNote: (note: Note) => void;
  onOpenRemindersTab: () => void;
}

export function ReminderAlertManager({ onOpenNote, onOpenRemindersTab }: ReminderAlertManagerProps) {
  const { reminders, notes, prefs, updateReminder, showToast } = useNotebook();
  const [activeAlerts, setActiveAlerts] = useState<Reminder[]>([]);

  const remindersRef = useRef(reminders);
  const soundEnabledRef = useRef(prefs.reminderSound !== false);

  useEffect(() => {
    remindersRef.current = reminders;
  }, [reminders]);

  useEffect(() => {
    soundEnabledRef.current = prefs.reminderSound !== false;
  }, [prefs.reminderSound]);

  const handleMarkDone = useCallback(
    async (rem: Reminder) => {
      setActiveAlerts((prev) => prev.filter((a) => a.id !== rem.id));
      if (rem.repeatType !== 'none') {
        const next = computeNextOccurrence(rem.reminderDate, rem.reminderTime, rem.repeatType);
        if (next) {
          await updateReminder(rem.id, {
            reminderDate: next.reminderDate,
            reminderTime: next.reminderTime,
            status: 'pending',
          });
          showToast(`Scheduled next: ${formatDisplayDate(next.reminderDate)} ${next.reminderTime}`);
          return;
        }
      }
      await updateReminder(rem.id, { status: 'completed' });
      showToast('Reminder marked done');
    },
    [showToast, updateReminder]
  );

  const handleSnooze = useCallback(
    async (rem: Reminder, minutes = 10) => {
      setActiveAlerts((prev) => prev.filter((a) => a.id !== rem.id));
      const next = computeSnoozeDateTime(minutes);
      await updateReminder(rem.id, {
        reminderDate: next.reminderDate,
        reminderTime: next.reminderTime,
        status: 'pending',
      });
      showToast(`Snoozed ${minutes} min (until ${next.reminderTime})`);
    },
    [showToast, updateReminder]
  );

  const handleDismiss = useCallback((id: string) => {
    setActiveAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const checkDueReminders = useCallback(() => {
    const now = Date.now();
    const notified = readNotifiedMap();
    const pending = remindersRef.current.filter((r) => r.status === 'pending');

    for (const rem of pending) {
      const dueAt = parseReminderTimestamp(rem.reminderDate, rem.reminderTime);
      if (dueAt === null) continue;
      const diff = now - dueAt;
      if (diff < 0 || diff > MISSED_WINDOW_MS) continue;

      const key = getReminderKey(rem.id, rem.reminderDate, rem.reminderTime);
      if (notified[key]) continue;

      markReminderNotified(key);

      // Fire device notification (works across desktop & mobile when permission granted)
      showDeviceNotification({
        title: rem.title || 'NOTEBOOK Reminder',
        body: `${formatDisplayDate(rem.reminderDate)} at ${rem.reminderTime}${
          rem.repeatType !== 'none' ? ` · Repeats ${rem.repeatType}` : ''
        }`,
        tag: key,
        reminderId: rem.id,
        noteId: rem.noteId,
        withActions: true,
      }).catch(() => {});

      playReminderChime(soundEnabledRef.current);

      setActiveAlerts((prev) => {
        if (prev.some((a) => a.id === rem.id)) return prev;
        return [rem, ...prev].slice(0, 5);
      });
    }
  }, []);

  // Register Service Worker & listen to notification action button clicks
  useEffect(() => {
    registerNotificationSW().catch(() => {});

    const onSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.type !== 'NOTEBOOK_NOTIFICATION_ACTION') return;
      const target = remindersRef.current.find((r) => r.id === data.reminderId);
      if (data.action === 'done' && target) {
        handleMarkDone(target);
      } else if (data.action === 'snooze' && target) {
        handleSnooze(target, 10);
      } else {
        onOpenRemindersTab();
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }
    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [handleMarkDone, handleSnooze, onOpenRemindersTab]);

  // Exact timer for the soonest upcoming reminder + steady poll + visibility wake-up
  useEffect(() => {
    checkDueReminders();

    const interval = window.setInterval(checkDueReminders, POLL_INTERVAL_MS);

    let nextTimer: number | null = null;
    const now = Date.now();
    let soonestDelay = Infinity;
    for (const rem of reminders) {
      if (rem.status !== 'pending') continue;
      const dueAt = parseReminderTimestamp(rem.reminderDate, rem.reminderTime);
      if (dueAt !== null && dueAt > now) {
        const delay = dueAt - now + 250; // small buffer past exact second
        if (delay < soonestDelay) soonestDelay = delay;
      }
    }
    if (Number.isFinite(soonestDelay) && soonestDelay <= MAX_TIMEOUT_MS) {
      nextTimer = window.setTimeout(checkDueReminders, soonestDelay);
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDueReminders();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', checkDueReminders);

    return () => {
      window.clearInterval(interval);
      if (nextTimer !== null) window.clearTimeout(nextTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', checkDueReminders);
    };
  }, [checkDueReminders, reminders]);

  if (activeAlerts.length === 0) return null;

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      aria-label="Due reminders"
      className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[360px] z-[95] space-y-2.5 pointer-events-none"
    >
      {activeAlerts.map((rem) => {
        const linkedNote = rem.noteId ? notes.find((n) => n.id === rem.noteId && !n.deleted) : undefined;
        return (
          <div
            key={rem.id}
            className="pointer-events-auto rounded-3xl bg-[#013237] text-[#EAF9E7] border border-[#4CA771] p-4 space-y-3 nb-animate-in"
            style={{ boxShadow: 'var(--shadow-hover)' }}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#4CA771] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 text-[#FFFFFF]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#C0E6BA]">
                  Reminder due · {rem.reminderTime}
                </div>
                <div className="font-display font-semibold text-sm text-[#EAF9E7] mt-0.5 break-words">
                  {rem.title}
                </div>
                <div className="text-xs text-[#C0E6BA] mt-0.5 font-mono-num">
                  {formatDisplayDate(rem.reminderDate)}
                  {rem.repeatType !== 'none' ? ` · Repeats ${rem.repeatType}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDismiss(rem.id)}
                aria-label="Dismiss alert"
                className="min-h-[32px] min-w-[32px] rounded-full flex items-center justify-center text-[#C0E6BA] hover:text-[#FFFFFF] hover:bg-[#4CA771]/30 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleMarkDone(rem)}
                className="min-h-[36px] px-4 rounded-full text-xs font-semibold bg-[#4CA771] text-[#FFFFFF] hover:opacity-90 flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>{rem.repeatType !== 'none' ? 'Next' : 'Done'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSnooze(rem, 10)}
                className="min-h-[36px] px-3.5 rounded-full text-xs font-medium bg-[#C0E6BA] text-[#013237] hover:bg-[#EAF9E7] flex items-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Snooze 10m</span>
              </button>
              {linkedNote && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenNote(linkedNote);
                    handleDismiss(rem.id);
                  }}
                  className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border border-[#C0E6BA]/40 text-[#EAF9E7] hover:bg-[#4CA771]/25 flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open note</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
