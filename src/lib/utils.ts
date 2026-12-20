import { InboxItemType } from '../types';

export function safeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dateOffsetISO(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDisplayDate(iso?: string): string {
  if (!iso) return '';
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  }).format(d);
}

export function formatDisplayDateTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatGreeting(name?: string): string {
  const h = new Date().getHours();
  const base = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const trimmed = (name || '').trim().split(' ')[0];
  return trimmed ? `${base}, ${trimmed}` : base;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function stripHtml(html: string): string {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return (tmp.textContent || tmp.innerText || '').trim();
}

export function sanitizeHtmlBasic(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocked = doc.querySelectorAll('script, style, iframe, object, embed, form');
  blocked.forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      }
      if (name === 'href' || name === 'src') {
        const val = attr.value.trim().toLowerCase();
        if (val.startsWith('javascript:') || val.startsWith('vbscript:')) {
          el.removeAttribute(attr.name);
        }
      }
    });
  });
  return doc.body.innerHTML;
}

/**
 * Deterministic keyword-based suggestion helper for Smart Inbox.
 * Zero AI calls — pure rule-based classification.
 */
export function suggestInboxMeta(
  text: string,
  itemType: InboxItemType
): { category: string; tags: string[]; linkUrl?: string } {
  const lower = text.toLowerCase();
  const urlMatch = text.match(/https?:\/\/[^\s]+/i);
  const tags: string[] = [];

  if (itemType === 'link' || urlMatch) {
    tags.push('link');
  }

  let category = 'General';
  if (/buy|shop|order|price|bill|pay|₹|\$|expense|rent|grocery/.test(lower)) {
    category = 'Finance';
    tags.push('finance');
  } else if (/exam|class|lecture|assignment|study|college|project|syllabus|homework/.test(lower)) {
    category = 'Education';
    tags.push('study');
  } else if (/meeting|client|deadline|report|sprint|office|interview|work|email/.test(lower)) {
    category = 'Work';
    tags.push('work');
  } else if (/remind|tomorrow|today|call|schedule|appointment|morning|evening/.test(lower)) {
    category = 'Reminder';
    tags.push('schedule');
  } else if (/idea|concept|design|build|sketch|thought|journal|dream/.test(lower)) {
    category = 'Ideas';
    tags.push('idea');
  } else if (/workout|run|water|sleep|doctor|health|gym|meal/.test(lower)) {
    category = 'Health';
    tags.push('health');
  }

  if (itemType === 'voice') tags.push('audio');
  if (itemType === 'image' || itemType === 'screenshot') tags.push('visual');
  if (itemType === 'document') tags.push('doc');

  return {
    category,
    tags: Array.from(new Set(tags)).slice(0, 5),
    linkUrl: urlMatch ? urlMatch[0] : undefined,
  };
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function csvEscape(value: string | number | undefined): string {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`notebook_pin_salt_v1:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getMonthDaysGrid(year: number, month: number): { dateISO: string; day: number; inMonth: boolean }[] {
  const first = new Date(year, month, 1);
  const startDow = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: { dateISO: string; day: number; inMonth: boolean }[] = [];

  for (let i = startDow - 1; i >= 0; i--) {
    const d = new Date(year, month, -i);
    cells.push({
      dateISO: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      day: d.getDate(),
      inMonth: false,
    });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateISO: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      day,
      inMonth: true,
    });
  }
  while (cells.length % 7 !== 0) {
    const nextIdx = cells.length - (startDow + daysInMonth) + 1;
    const d = new Date(year, month + 1, nextIdx);
    cells.push({
      dateISO: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      day: d.getDate(),
      inMonth: false,
    });
  }
  return cells;
}

export function getStartOfWeekISO(baseDateISO?: string): string {
  const d = baseDateISO ? new Date(`${baseDateISO}T12:00:00`) : new Date();
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
