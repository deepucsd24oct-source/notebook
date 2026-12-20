import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Eraser,
  Highlighter,
  PenTool,
  Pencil,
  Redo2,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Note, PaletteColor } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { PALETTE, PALETTE_LABELS } from '../../lib/palette';
import { safeId } from '../../lib/utils';
import { saveMediaData } from '../../lib/mediaStore';

type ToolMode = 'pen' | 'pencil' | 'highlighter' | 'eraser';

export function DrawingView({ onOpenNote }: { onOpenNote: (note: Note) => void }) {
  const { createNote, showToast } = useNotebook();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<ToolMode>('pen');
  const [strokeColor, setStrokeColor] = useState<PaletteColor>('#013237');
  const [canvasBg, setCanvasBg] = useState<PaletteColor>('#FFFFFF');
  const [brushSize, setBrushSize] = useState(4);
  const [drawingTitle, setDrawingTitle] = useState('Sketch');
  const [history, setHistory] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const isDrawingRef = useRef(false);

  const initCanvas = (bg: PaletteColor) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const snap = canvas.toDataURL();
    setHistory([snap]);
    setRedoStack([]);
  };

  useEffect(() => {
    initCanvas(canvasBg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = canvasBg;
      ctx.lineWidth = brushSize * 3.5;
    } else if (tool === 'highlighter') {
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = brushSize * 4;
    } else if (tool === 'pencil') {
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(1, brushSize * 0.65);
    } else {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = brushSize;
    }
    isDrawingRef.current = true;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const onPointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.globalAlpha = 1;
    const snap = canvas.toDataURL();
    setHistory((prev) => [...prev.slice(-24), snap]);
    setRedoStack([]);
  };

  const restoreDataUrl = (url: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const last = history[history.length - 1];
    const prev = history.slice(0, -1);
    setHistory(prev);
    setRedoStack((r) => [...r, last]);
    restoreDataUrl(prev[prev.length - 1]);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, next]);
    restoreDataUrl(next);
  };

  const handleExportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${drawingTitle.replace(/[^a-zA-Z0-9_-]/g, '_') || 'sketch'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Drawing exported as PNG');
    } catch {
      showToast('Could not export PNG from this browser.');
    }
  };

  const handleSaveToNote = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const key = safeId('drw');
      await saveMediaData(key, dataUrl);
      const note = await createNote({
        title: drawingTitle.trim() || 'Drawing',
        content: '<p>Handwritten drawing attached.</p>',
        noteType: 'drawing',
        color: canvasBg,
        attachments: [
          {
            id: safeId('att'),
            name: `${drawingTitle || 'drawing'}.png`,
            type: 'drawing',
            mediaKey: key,
            createdAt: new Date().toISOString(),
          },
        ],
      });
      showToast('Drawing saved to Notes');
      onOpenNote(note);
    } catch {
      showToast('Could not save drawing. Please try again.');
    }
  };

  return (
    <div className="space-y-5 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <input
            type="text"
            value={drawingTitle}
            onChange={(e) => setDrawingTitle(e.target.value)}
            aria-label="Drawing title"
            className="nb-input min-h-[42px] px-3.5 rounded-xl text-sm font-display font-semibold max-w-xs w-full"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportPNG}
            className="nb-btn-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={handleSaveToNote}
            className="nb-btn-primary min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save to Note</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="nb-surface rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          {[
            { key: 'pen', label: 'Pen', icon: PenTool },
            { key: 'pencil', label: 'Pencil', icon: Pencil },
            { key: 'highlighter', label: 'Highlighter', icon: Highlighter },
            { key: 'eraser', label: 'Eraser', icon: Eraser },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                title={t.label}
                aria-label={t.label}
                onClick={() => setTool(t.key as ToolMode)}
                className={`min-h-[40px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                  tool === t.key ? 'nb-btn-primary' : 'nb-elevated opacity-80'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs opacity-65">Ink:</span>
          {PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              title={PALETTE_LABELS[hex]}
              aria-label={`Ink ${PALETTE_LABELS[hex]}`}
              onClick={() => setStrokeColor(hex)}
              className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                strokeColor === hex ? 'ring-2 ring-[#4CA771] scale-110' : 'opacity-85'
              }`}
              style={{ backgroundColor: hex, borderColor: '#4CA771' }}
            />
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="opacity-65 font-mono-num">{brushSize}px</span>
          <input
            type="range"
            min={1}
            max={24}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            aria-label="Brush size"
            className="w-24 accent-[#4CA771]"
          />
          <button
            type="button"
            onClick={handleUndo}
            aria-label="Undo"
            className="nb-btn-secondary min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            aria-label="Redo"
            className="nb-btn-secondary min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => initCanvas(canvasBg)}
            aria-label="Clear canvas"
            className="nb-btn-secondary min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="nb-surface rounded-2xl p-2 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={1200}
          height={680}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="w-full h-auto rounded-xl border border-[#013237]/15 dark:border-[#C0E6BA]/20 touch-none cursor-crosshair block"
          style={{ backgroundColor: canvasBg }}
        />
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className="opacity-65">Canvas paper:</span>
        {(['#FFFFFF', '#EAF9E7', '#013237'] as PaletteColor[]).map((bg) => (
          <button
            key={bg}
            type="button"
            onClick={() => {
              setCanvasBg(bg);
              setStrokeColor(bg === '#013237' ? '#EAF9E7' : '#013237');
              initCanvas(bg);
            }}
            className={`px-3.5 py-1.5 rounded-full border cursor-pointer transition-colors ${
              canvasBg === bg ? 'nb-pill-active border-[#4CA771] font-semibold' : 'opacity-75'
            }`}
          >
            {PALETTE_LABELS[bg]}
          </button>
        ))}
      </div>
    </div>
  );
}
