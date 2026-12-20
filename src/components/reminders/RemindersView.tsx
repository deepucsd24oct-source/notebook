import React, { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Check, Clock, Plus, Repeat, Send, Trash2, Volume2, VolumeX } from 'lucide-react';
import { Reminder, RepeatType } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDate, todayISO } from '../../lib/utils';
import {
  computeNextOccurrence,
  computeSnoozeDateTime,
  DeviceNotifPermission,
  getNotificationPermission,
  nextTimeHHMM,
  parseReminderTimestamp,
  playReminderChime,
  requestDeviceNotificationPermission,
  showDeviceNotification,
} from '../../lib/notifications';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import remindersBellImg from '../../assets/images/character_reminders_bell_1797757539037.jpg';

export function RemindersView() {
  const { reminders, notes, prefs, updatePrefs, createReminder, updateReminder, deleteReminder, showToast } =
    useNotebook();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState(() => nextTimeHHMM(10));
  const [repeat, setRepeat] = useState<RepeatType>('none');
  const [noteId, setNoteId] = useState('');
  const [filter, setFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [deleteTarget, setDeleteTarget] = useState<Reminder | null>(null);
  const [notifPerm, setNotifPerm] = useState<DeviceNotifPermission>(() => getNotificationPermission());
  const [showDeniedHelp, setShowDeniedHelp] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const soundEnabled = prefs.reminderSound !== false;

  // Keep permission state fresh when returning from browser settings
  useEffect(() => {
    const syncPerm = () => {
      setNotifPerm(getNotificationPermission());
      setNowMs(Date.now());
    };
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    window.addEventListener('focus', syncPerm);
    document.addEventListener('visibilitychange', syncPerm);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncPerm);
      document.removeEventListener('visibilitychange', syncPerm);
    };
  }, []);

  const visible = useMemo(() => {
    return reminders.filter((r) => (filter === 'all' ? true : r.status === filter));
  }, [filter, reminders]);

  const requestNotifications = async () => {
    const res = await requestDeviceNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      setShowDeniedHelp(false);
      showToast('Device notifications enabled');
      playReminderChime(soundEnabled);
    } else if (res === 'denied') {
      setShowDeniedHelp(true);
      showToast('Notifications blocked in browser settings');
    } else if (res === 'unsupported') {
      showToast('System notifications unavailable — in-app alerts remain active');
    }
  };

  const handleTestNotification = async () => {
    playReminderChime(soundEnabled);
    if (notifPerm !== 'granted') {
      const res = await requestDeviceNotificationPermission();
      setNotifPerm(res);
      if (res !== 'granted') {
        showToast(res === 'denied' ? 'Allow notifications in browser settings first' : 'In-app chime tested');
        return;
      }
    }
    const sent = await showDeviceNotification({
      title: 'NOTEBOOK Reminder Test',
      body: 'Device notifications are working. Your reminders will alert you right on time.',
      tag: `notebook_test_${Date.now()}`,
    });
    showToast(sent ? 'Test notification sent to your device' : 'Could not dispatch system notification');
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createReminder({
      title: title.trim(),
      reminderDate: date,
      reminderTime: time,
      repeatType: repeat,
      noteId: noteId || undefined,
      status: 'pending',
    });
    setTitle('');
    setNoteId('');
    setTime(nextTimeHHMM(10));
    showToast('Reminder scheduled');

    // Gently prompt if user hasn't decided yet
    if (notifPerm === 'default') {
      const res = await requestDeviceNotificationPermission();
      setNotifPerm(res);
      if (res === 'granted') {
        showToast('Reminder scheduled · device alerts enabled');
      }
    }
  };

  const handleToggleReminder = async (rem: Reminder) => {
    const done = rem.status === 'completed';
    if (!done && rem.repeatType !== 'none') {
      const next = computeNextOccurrence(rem.reminderDate, rem.reminderTime, rem.repeatType);
      if (next) {
        await updateReminder(rem.id, {
          reminderDate: next.reminderDate,
          reminderTime: next.reminderTime,
          status: 'pending',
        });
        showToast(`Next occurrence: ${formatDisplayDate(next.reminderDate)} ${next.reminderTime}`);
        return;
      }
    }
    await updateReminder(rem.id, { status: done ? 'pending' : 'completed' });
  };

  const handleSnooze = async (rem: Reminder, minutes = 10) => {
    const next = computeSnoozeDateTime(minutes);
    await updateReminder(rem.id, {
      reminderDate: next.reminderDate,
      reminderTime: next.reminderTime,
      status: 'pending',
    });
    showToast(`Snoozed until ${next.reminderTime}`);
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Reminders</h1>
          <p className="text-xs opacity-70 mt-1 font-mono-num">
            {reminders.filter((r) => r.status === 'pending').length} upcoming
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              updatePrefs({ reminderSound: next });
              if (next) playReminderChime(true);
              showToast(next ? 'Alert sound enabled' : 'Alert sound muted');
            }}
            aria-label={soundEnabled ? 'Mute reminder chime' : 'Enable reminder chime'}
            className="nb-btn-secondary min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-70" />}
            <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>
          <button
            type="button"
            onClick={handleTestNotification}
            className="nb-btn-secondary min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Test Alert</span>
          </button>
        </div>
      </div>

      {/* Device Notification Status Banner */}
      <div className="nb-surface rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl nb-icon-badge flex items-center justify-center shrink-0 mt-0.5">
              {notifPerm === 'denied' ? <BellOff className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">
                {notifPerm === 'granted' && 'Device notifications are active'}
                {notifPerm === 'default' && 'Enable device notifications'}
                {notifPerm === 'denied' && 'Device notifications are blocked'}
                {notifPerm === 'unsupported' && 'Browser notifications unavailable'}
              </div>
              <p className="text-xs opacity-70 mt-0.5 leading-relaxed">
                {notifPerm === 'granted' &&
                  'Alerts trigger right on time while NOTEBOOK is open in a tab or running in the background.'}
                {notifPerm === 'default' &&
                  'Allow browser notifications so reminders alert you on your device right on time.'}
                {notifPerm === 'denied' &&
                  'In-app alerts still appear while NOTEBOOK is open. Allow notifications in site settings for system alerts.'}
                {notifPerm === 'unsupported' &&
                  'Your browser does not support system alerts. In-app reminder banners and chimes remain active.'}
              </p>
            </div>
          </div>

          {notifPerm === 'default' && (
            <button
              type="button"
              onClick={requestNotifications}
              className="nb-btn-primary min-h-[40px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Alerts</span>
            </button>
          )}
          {notifPerm === 'denied' && (
            <button
              type="button"
              onClick={() => setShowDeniedHelp((v) => !v)}
              className="nb-btn-secondary min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
            >
              {showDeniedHelp ? 'Hide Steps' : 'How to Allow'}
            </button>
          )}
        </div>

        {notifPerm === 'denied' && showDeniedHelp && (
          <div className="pt-3 border-t text-xs opacity-80 space-y-1.5 leading-relaxed">
            <p>1. Click the site settings icon to the left of the browser address bar.</p>
            <p>2. Change <strong>Notifications</strong> from Block to <strong>Allow</strong>, then reload the page.</p>
            <p>3. On macOS/Windows, also confirm your browser is allowed in System Settings → Notifications.</p>
            <p>4. If previewing inside an embedded frame, open NOTEBOOK in its own browser tab for system alerts.</p>
          </div>
        )}
      </div>

      {/* Add Form */}
      <form onSubmit={handleAdd} className="nb-surface rounded-2xl p-5 space-y-3">
        <div className="text-xs font-semibold opacity-75">New reminder</div>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What should you remember?"
          required
          className="nb-input w-full min-h-[44px] px-3.5 rounded-xl text-sm"
        />
        <div className="grid sm:grid-cols-4 gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Reminder date"
            className="nb-input min-h-[44px] px-3 rounded-xl text-sm"
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            aria-label="Reminder time"
            className="nb-input min-h-[44px] px-3 rounded-xl text-sm"
          />
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as RepeatType)}
            aria-label="Repeat"
            className="nb-input min-h-[44px] px-3 rounded-xl text-sm"
          >
            <option value="none">No repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <select
            value={noteId}
            onChange={(e) => setNoteId(e.target.value)}
            aria-label="Link note"
            className="nb-input min-h-[44px] px-3 rounded-xl text-sm"
          >
            <option value="">No linked note</option>
            {notes
              .filter((n) => !n.deleted)
              .slice(0, 30)
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title || 'Untitled'}
                </option>
              ))}
          </select>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="nb-btn-primary min-h-[44px] px-5 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Reminder</span>
          </button>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {(['pending', 'completed', 'all'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
              filter === key ? 'nb-btn-primary' : 'nb-surface opacity-80'
            }`}
          >
            {key}
          </button>
        ))}
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="nb-surface rounded-3xl p-8 md:p-10 text-center space-y-2.5 flex flex-col items-center">
          <img src={remindersBellImg} alt="Reminders illustration" className="w-36 h-44 object-contain rounded-2xl nb-float" />
          <p className="font-display text-lg font-semibold">No {filter} reminders</p>
          <p className="text-sm opacity-75">Schedule one above to stay on top of important moments.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((rem) => {
            const done = rem.status === 'completed';
            const linkedNote = notes.find((n) => n.id === rem.noteId);
            const dueMs = parseReminderTimestamp(rem.reminderDate, rem.reminderTime);
            const isDue = !done && dueMs !== null && dueMs <= nowMs;
            return (
              <div
                key={rem.id}
                className="nb-surface rounded-2xl p-4 flex items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => handleToggleReminder(rem)}
                  aria-label={done ? 'Mark pending' : rem.repeatType !== 'none' ? 'Advance to next occurrence' : 'Mark completed'}
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    done ? 'bg-[#4CA771] text-[#FFFFFF] border-[#4CA771]' : 'border-[#4CA771]'
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5" strokeWidth={2.8} />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-sm md:text-base font-medium ${done ? 'line-through opacity-55' : ''}`}>
                      {rem.title}
                    </span>
                    {isDue && (
                      <span className="text-[10px] font-mono-num font-semibold uppercase px-2 py-0.5 rounded-full bg-[#C0E6BA] text-[#013237] dark:bg-[#4CA771] dark:text-[#EAF9E7]">
                        Due
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs opacity-70 font-mono-num mt-0.5">
                    <span>{formatDisplayDate(rem.reminderDate)}</span>
                    <span>·</span>
                    <span>{rem.reminderTime}</span>
                    {rem.repeatType !== 'none' && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 capitalize">
                          <Repeat className="w-3 h-3" />
                          {rem.repeatType}
                        </span>
                      </>
                    )}
                    {linkedNote && (
                      <>
                        <span>·</span>
                        <span>{linkedNote.title || 'Linked note'}</span>
                      </>
                    )}
                  </div>
                </div>
                {isDue && (
                  <button
                    type="button"
                    onClick={() => handleSnooze(rem, 10)}
                    title="Snooze 10 minutes"
                    aria-label="Snooze 10 minutes"
                    className="nb-btn-secondary min-h-[36px] px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">+10m</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(rem)}
                  aria-label="Delete reminder"
                  className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete reminder"
        description={`Delete "${deleteTarget?.title || ''}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) deleteReminder(deleteTarget.id);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
