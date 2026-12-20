import { RepeatType } from '../types';

export type DeviceNotifPermission = 'granted' | 'denied' | 'default' | 'unsupported';

const NOTIFIED_KEY = 'notebook_v1_notified_reminders';
const MAX_NOTIFIED_ENTRIES = 300;
const SOUND_PREF_FALLBACK = true;

let swRegistration: ServiceWorkerRegistration | null = null;
let audioCtx: AudioContext | null = null;

export function getNotificationPermission(): DeviceNotifPermission {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission as DeviceNotifPermission;
}

export async function requestDeviceNotificationPermission(): Promise<DeviceNotifPermission> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      await registerNotificationSW();
    }
    return result as DeviceNotifPermission;
  } catch {
    return getNotificationPermission();
  }
}

export async function registerNotificationSW(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  if (swRegistration) return swRegistration;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    swRegistration = reg;
    return reg;
  } catch {
    return null;
  }
}

export function getReminderKey(id: string, reminderDate: string, reminderTime: string): string {
  return `${id}_${reminderDate}_${reminderTime}`;
}

export function readNotifiedMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function markReminderNotified(key: string): void {
  const map = readNotifiedMap();
  map[key] = Date.now();
  const entries = Object.entries(map);
  if (entries.length > MAX_NOTIFIED_ENTRIES) {
    entries.sort((a, b) => a[1] - b[1]);
    const trimmed = Object.fromEntries(entries.slice(entries.length - MAX_NOTIFIED_ENTRIES));
    try {
      localStorage.setItem(NOTIFIED_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage errors
    }
    return;
  }
  try {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function parseReminderTimestamp(reminderDate: string, reminderTime: string): number | null {
  if (!reminderDate || !reminderTime) return null;
  const dateMatch = reminderDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = reminderTime.match(/^(\d{2}):(\d{2})/);
  if (!dateMatch || !timeMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const d = new Date(year, month, day, hour, minute, 0, 0);
  const ms = d.getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function toLocalDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toLocalTimeHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function nextTimeHHMM(offsetMinutes = 10): string {
  const d = new Date(Date.now() + offsetMinutes * 60_000);
  return toLocalTimeHHMM(d);
}

export function computeSnoozeDateTime(minutes = 10): { reminderDate: string; reminderTime: string } {
  const d = new Date(Date.now() + minutes * 60_000);
  return {
    reminderDate: toLocalDateISO(d),
    reminderTime: toLocalTimeHHMM(d),
  };
}

export function computeNextOccurrence(
  reminderDate: string,
  reminderTime: string,
  repeatType: RepeatType
): { reminderDate: string; reminderTime: string } | null {
  if (repeatType === 'none') return null;
  const baseMs = parseReminderTimestamp(reminderDate, reminderTime);
  const base = baseMs ? new Date(baseMs) : new Date();
  const next = new Date(base.getTime());

  // Advance until strictly in the future
  const now = Date.now();
  let guard = 0;
  do {
    if (repeatType === 'daily') {
      next.setDate(next.getDate() + 1);
    } else if (repeatType === 'weekly') {
      next.setDate(next.getDate() + 7);
    } else if (repeatType === 'monthly') {
      const targetDay = base.getDate();
      next.setDate(1);
      next.setMonth(next.getMonth() + 1);
      const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
      next.setDate(Math.min(targetDay, lastDay));
    }
    guard += 1;
  } while (next.getTime() <= now && guard < 400);

  return {
    reminderDate: toLocalDateISO(next),
    reminderTime: reminderTime.slice(0, 5),
  };
}

export interface DeviceNotificationOptions {
  title: string;
  body: string;
  tag: string;
  reminderId?: string;
  noteId?: string;
  withActions?: boolean;
}

export async function showDeviceNotification(opts: DeviceNotificationOptions): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') return false;

  const baseOptions: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
    actions?: { action: string; title: string }[];
  } = {
    body: opts.body,
    tag: opts.tag,
    icon: '/icon.svg',
    badge: '/icon.svg',
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 100, 200],
    data: {
      reminderId: opts.reminderId,
      noteId: opts.noteId,
    },
  };

  if (opts.withActions && opts.reminderId) {
    baseOptions.actions = [
      { action: 'done', title: 'Mark Done' },
      { action: 'snooze', title: 'Snooze 10m' },
    ];
  }

  // Prefer ServiceWorkerRegistration.showNotification (works on mobile & background tabs)
  try {
    let reg = swRegistration;
    if (!reg && 'serviceWorker' in navigator) {
      reg = (await navigator.serviceWorker.getRegistration('/')) || (await registerNotificationSW());
    }
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(opts.title, baseOptions);
      return true;
    }
  } catch {
    // Fall through to window.Notification
  }

  // Fallback to standard Notification API
  try {
    const n = new Notification(opts.title, {
      body: opts.body,
      tag: opts.tag,
      icon: '/icon.svg',
      requireInteraction: true,
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function playReminderChime(enabled = SOUND_PREF_FALLBACK): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    const now = audioCtx.currentTime;

    const notes = [
      { freq: 587.33, start: 0, dur: 0.16 }, // D5
      { freq: 880, start: 0.17, dur: 0.28 }, // A5
    ];
    for (const note of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + note.start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.start + note.dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  } catch {
    // Ignore audio errors if blocked by autoplay policy
  }
}
