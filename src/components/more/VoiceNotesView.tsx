import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Save, Square, Trash2, Upload } from 'lucide-react';
import { Note } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDateTime, formatDuration, safeId } from '../../lib/utils';
import { getMediaUrl, saveMediaData } from '../../lib/mediaStore';

interface VoiceItem {
  id: string;
  title: string;
  mediaKey: string;
  durationSec: number;
  transcript: string;
  createdAt: string;
}

const VOICE_LIST_KEY = 'notebook_v1_voice_items';

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev?: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => SpeechRecognitionLike) | null;
}

function pickSupportedAudioMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find((type) => {
    try {
      return MediaRecorder.isTypeSupported(type);
    } catch {
      return false;
    }
  });
}

function VoiceRow({
  item,
  onSaveToNote,
  onRename,
  onUpdateTranscript,
  onDelete,
}: {
  item: VoiceItem;
  onSaveToNote: () => void;
  onRename: (t: string) => void;
  onUpdateTranscript: (tr: string) => void;
  onDelete: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    getMediaUrl(item.mediaKey).then((u) => {
      if (active) {
        objectUrl = u;
        setUrl(u);
      }
    });
    return () => {
      active = false;
      if (objectUrl && objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [item.mediaKey]);

  return (
    <div className="nb-surface rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              type="text"
              defaultValue={item.title}
              autoFocus
              onBlur={(e) => {
                onRename(e.target.value.trim() || item.title);
                setEditing(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onRename((e.target as HTMLInputElement).value.trim() || item.title);
                  setEditing(false);
                }
              }}
              className="nb-input px-2.5 py-1 rounded-lg text-sm w-full max-w-xs"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="font-display font-semibold text-sm text-left hover:underline cursor-pointer"
            >
              {item.title}
            </button>
          )}
          <div className="text-xs font-mono-num opacity-70 mt-0.5">
            {formatDuration(item.durationSec)} · {formatDisplayDateTime(item.createdAt)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSaveToNote}
            className="nb-btn-secondary min-h-[36px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save as note</span>
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete recording"
            className="nb-btn-secondary min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {url && <audio controls src={url} className="w-full h-10" />}

      <textarea
        value={item.transcript}
        onChange={(e) => onUpdateTranscript(e.target.value)}
        placeholder="Transcript (edit or paste text here)..."
        rows={2}
        className="nb-input w-full p-3 rounded-xl text-xs resize-none"
      />
    </div>
  );
}

export function VoiceNotesView({ onOpenNote }: { onOpenNote: (note: Note) => void }) {
  const { createNote, showToast } = useNotebook();
  const [items, setItems] = useState<VoiceItem[]>(() => {
    try {
      const raw = localStorage.getItem(VOICE_LIST_KEY);
      return raw ? (JSON.parse(raw) as VoiceItem[]) : [];
    } catch {
      return [];
    }
  });
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [lang, setLang] = useState('en-US');
  const [transcribeEnabled, setTranscribeEnabled] = useState(true);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);
  const transcriptRef = useRef('');
  const speechRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const persistUpdate = useCallback((updater: (prev: VoiceItem[]) => VoiceItem[]) => {
    setItems((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(VOICE_LIST_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const cleanupHardware = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {
        // ignore
      }
      speechRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupHardware();
    };
  }, [cleanupHardware]);

  const startSpeechRecognition = useCallback(() => {
    if (!transcribeEnabled) return;
    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) return;
    try {
      const sr = new SpeechCtor();
      sr.continuous = true;
      sr.interimResults = true;
      sr.lang = lang;
      sr.onresult = (ev) => {
        let text = '';
        for (let i = 0; i < ev.results.length; i++) {
          text += ev.results[i][0].transcript + ' ';
        }
        const trimmed = text.trim();
        transcriptRef.current = trimmed;
        setLiveTranscript(trimmed);
      };
      sr.onerror = () => {
        // Never interrupt audio recording if browser speech API fails
      };
      sr.start();
      speechRef.current = sr;
    } catch {
      // Speech recognition unavailable in this environment
    }
  }, [lang, transcribeEnabled]);

  const startRecording = async () => {
    setError(null);
    setLiveTranscript('');
    transcriptRef.current = '';
    secondsRef.current = 0;
    setSeconds(0);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Audio recording is not supported in this browser. Try Chrome, Edge, or Safari, or upload an audio file.');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setError('MediaRecorder is unavailable in this browser. You can upload an audio file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const mimeType = pickSupportedAudioMime();
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      rec.onerror = () => {
        setError('Recording encountered an unexpected browser error.');
        cleanupHardware();
        setStatus('idle');
      };

      rec.onstop = async () => {
        const finalType = rec.mimeType || mimeType || 'audio/webm';
        const finalDuration = secondsRef.current;
        const finalTranscript = transcriptRef.current;
        const chunks = [...chunksRef.current];
        chunksRef.current = [];
        cleanupHardware();

        if (chunks.length === 0) {
          setError('No audio data was captured. Check that your microphone is unmuted and try again.');
          return;
        }

        const blob = new Blob(chunks, { type: finalType });
        const key = safeId('voice');
        await saveMediaData(key, blob);
        persistUpdate((prev) => [
          {
            id: safeId('vr'),
            title: `Voice Note ${prev.length + 1}`,
            mediaKey: key,
            durationSec: finalDuration,
            transcript: finalTranscript,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        secondsRef.current = 0;
        setSeconds(0);
        transcriptRef.current = '';
        setLiveTranscript('');
        showToast('Recording saved');
      };

      // Emit chunks every 250ms so blobs are always populated across browsers
      rec.start(250);
      recorderRef.current = rec;
      setStatus('recording');

      timerRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
      }, 1000);

      // Start lightweight live mic level meter
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (!analyser || !audioCtxRef.current) return;
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / data.length;
            setLevel(Math.min(100, Math.round((avg / 140) * 100)));
            rafRef.current = requestAnimationFrame(tick);
          };
          tick();
        }
      } catch {
        // Optional meter failure should not stop recording
      }

      // Start speech-to-text slightly after MediaRecorder settles
      window.setTimeout(() => {
        if (recorderRef.current?.state === 'recording') {
          startSpeechRecognition();
        }
      }, 200);
    } catch (err) {
      cleanupHardware();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError(
          'Microphone permission was denied. Allow microphone access in your browser site settings and tap Start Recording again.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No microphone was detected on this device. Connect a mic or upload an audio file.');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setError('Microphone is busy in another app. Close it and try again.');
      } else {
        setError('Unable to access microphone. Check browser permissions or upload an audio file.');
      }
    }
  };

  const pauseRecording = () => {
    if (recorderRef.current?.state === 'recording') {
      try {
        recorderRef.current.pause();
      } catch {
        // ignore if unsupported
      }
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (speechRef.current) {
        try {
          speechRef.current.stop();
        } catch {
          // ignore
        }
        speechRef.current = null;
      }
      setLevel(0);
      setStatus('paused');
    }
  };

  const resumeRecording = () => {
    if (recorderRef.current?.state === 'paused') {
      try {
        recorderRef.current.resume();
      } catch {
        // ignore
      }
      timerRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
      }, 1000);
      startSpeechRecognition();
      setStatus('recording');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (speechRef.current) {
      try {
        speechRef.current.stop();
      } catch {
        // ignore
      }
      speechRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.requestData();
      } catch {
        // ignore
      }
      recorderRef.current.stop();
    } else {
      cleanupHardware();
    }
    setStatus('idle');
  };

  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const key = safeId('voice');
      await saveMediaData(key, file);
      persistUpdate((prev) => [
        {
          id: safeId('vr'),
          title: file.name.replace(/\.[^.]+$/, '').slice(0, 80) || `Audio ${prev.length + 1}`,
          mediaKey: key,
          durationSec: 0,
          transcript: '',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast('Audio file added');
    } catch {
      showToast('Could not add audio file. Please try again.');
    } finally {
      e.target.value = '';
    }
  };

  const saveAsNote = async (item: VoiceItem) => {
    try {
      const note = await createNote({
        title: item.title,
        content: `<p>${(item.transcript || 'Voice recording attached.').replace(/\n/g, '<br/>')}</p>`,
        noteType: 'voice',
        attachments: [
          {
            id: safeId('att'),
            name: `${item.title}.webm`,
            type: 'audio',
            mediaKey: item.mediaKey,
            durationSec: item.durationSec,
            ocrText: item.transcript,
            createdAt: item.createdAt,
          },
        ],
      });
      showToast('Saved audio as note');
      onOpenNote(note);
    } catch {
      showToast('Saved locally; could not sync voice note to cloud.');
    }
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Voice Notes</h1>
          <p className="text-xs opacity-70 mt-1">Record audio with built-in browser speech-to-text</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="nb-btn-secondary min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Audio</span>
          </button>
          <input ref={fileInputRef} type="file" accept="audio/*" onChange={handleUploadAudio} className="hidden" />
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Transcription language"
            className="nb-input min-h-[40px] px-3 rounded-xl text-xs"
          >
            <option value="en-US">English (US)</option>
            <option value="en-IN">English (India)</option>
            <option value="en-GB">English (UK)</option>
            <option value="hi-IN">Hindi</option>
            <option value="ta-IN">Tamil</option>
            <option value="es-ES">Spanish</option>
            <option value="fr-FR">French</option>
          </select>
        </div>
      </div>

      {/* Recorder Panel */}
      <div className="nb-surface rounded-3xl p-6 md:p-8 flex flex-col items-center text-center gap-5">
        <div className="w-16 h-16 rounded-2xl nb-icon-badge flex items-center justify-center">
          <Mic className="w-7 h-7" />
        </div>
        <div className="font-mono-num text-4xl font-bold tracking-tight">{formatDuration(seconds)}</div>

        {status === 'recording' && (
          <div className="w-full max-w-xs h-2.5 rounded-full overflow-hidden bg-[#C0E6BA]/60 dark:bg-[#EAF9E7]/15">
            <div
              className="h-full rounded-full bg-[#4CA771] transition-all duration-100"
              style={{ width: `${Math.max(6, level)}%` }}
            />
          </div>
        )}

        <p className="text-xs opacity-70">
          {status === 'recording'
            ? 'Recording audio...'
            : status === 'paused'
              ? 'Paused'
              : 'Tap record to capture a voice memo'}
        </p>

        {status === 'idle' && (
          <label className="flex items-center gap-2 text-xs opacity-80 cursor-pointer">
            <input
              type="checkbox"
              checked={transcribeEnabled}
              onChange={(e) => setTranscribeEnabled(e.target.checked)}
              className="accent-[#4CA771]"
            />
            <span>Enable live speech-to-text when supported</span>
          </label>
        )}

        {error && (
          <div className="text-xs leading-relaxed border border-[#4CA771]/40 bg-[#EAF9E7] dark:bg-[#4CA771]/20 rounded-2xl px-4 py-3 max-w-md">
            {error}
          </div>
        )}

        {liveTranscript && (
          <div className="w-full max-w-xl nb-elevated rounded-2xl p-3.5 text-left text-xs leading-relaxed">
            {liveTranscript}
          </div>
        )}

        <div className="flex items-center gap-3">
          {status === 'idle' && (
            <button
              type="button"
              onClick={startRecording}
              className="nb-btn-primary min-h-[48px] px-7 rounded-2xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>Start Recording</span>
            </button>
          )}
          {status === 'recording' && (
            <>
              <button
                type="button"
                onClick={pauseRecording}
                className="nb-btn-secondary min-h-[48px] px-5 rounded-2xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="nb-btn-primary min-h-[48px] px-6 rounded-2xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop & Save</span>
              </button>
            </>
          )}
          {status === 'paused' && (
            <>
              <button
                type="button"
                onClick={resumeRecording}
                className="nb-btn-secondary min-h-[48px] px-5 rounded-2xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="nb-btn-primary min-h-[48px] px-6 rounded-2xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop & Save</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Saved Recordings */}
      <div className="space-y-3">
        <h2 className="font-display font-semibold text-base">Recordings ({items.length})</h2>
        {items.length === 0 ? (
          <div className="nb-surface rounded-2xl p-8 text-center text-xs opacity-70">
            No voice notes recorded yet.
          </div>
        ) : (
          items.map((item) => (
            <VoiceRow
              key={item.id}
              item={item}
              onSaveToNote={() => saveAsNote(item)}
              onRename={(title) => persistUpdate((prev) => prev.map((i) => (i.id === item.id ? { ...i, title } : i)))}
              onUpdateTranscript={(transcript) =>
                persistUpdate((prev) => prev.map((i) => (i.id === item.id ? { ...i, transcript } : i)))
              }
              onDelete={() => persistUpdate((prev) => prev.filter((i) => i.id !== item.id))}
            />
          ))
        )}
      </div>
    </div>
  );
}
