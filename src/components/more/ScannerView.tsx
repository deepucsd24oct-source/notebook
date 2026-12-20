import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, FileDown, RefreshCw, RotateCw, Save, Trash2, Upload, X } from 'lucide-react';
import { Note } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { safeId } from '../../lib/utils';
import { saveMediaData } from '../../lib/mediaStore';

interface ScannedPage {
  id: string;
  name: string;
  dataUrl: string;
  rotation: number;
  filter: 'original' | 'contrast' | 'bw';
  description: string;
  extractedText: string;
}

export function ScannerView({ onOpenNote }: { onOpenNote: (note: Note) => void }) {
  const { createNote, showToast } = useNotebook();
  const [pages, setPages] = useState<ScannedPage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraFileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const selected = pages.find((p) => p.id === selectedId) || pages[0] || null;

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      setCameraError(null);
      setCameraLoading(true);
      stopCameraStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraLoading(false);
        setCameraError('Live camera access is not supported in this browser. Use "Choose Photo" instead.');
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch {
          // Fallback to any available camera (e.g. desktop webcam)
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser site settings, then click Retry.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError('No camera device was found on this computer or phone.');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setCameraError('Camera is currently in use by another app. Close it and try again.');
        } else {
          setCameraError('Unable to open the camera. Check browser permissions or upload a photo instead.');
        }
      } finally {
        setCameraLoading(false);
      }
    },
    [stopCameraStream]
  );

  useEffect(() => {
    if (cameraOpen) {
      startCamera(facingMode);
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [cameraOpen, facingMode, startCamera, stopCameraStream]);

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError('Camera preview is still warming up. Please wait a moment and try again.');
      return;
    }
    const snap = document.createElement('canvas');
    snap.width = video.videoWidth;
    snap.height = video.videoHeight;
    const ctx = snap.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, snap.width, snap.height);
    const dataUrl = snap.toDataURL('image/jpeg', 0.9);
    const newPage: ScannedPage = {
      id: safeId('scan'),
      name: `Scan ${pages.length + 1}`,
      dataUrl,
      rotation: 0,
      filter: 'original',
      description: '',
      extractedText: '',
    };
    setPages((prev) => [newPage, ...prev]);
    setSelectedId(newPage.id);
    setCameraOpen(false);
    showToast('Photo captured');
  };

  useEffect(() => {
    if (!selected || !canvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rot = selected.rotation % 360;
      const sideways = rot === 90 || rot === 270;
      const maxW = 900;
      const scale = Math.min(1, maxW / (sideways ? img.height : img.width));
      const w = Math.round((sideways ? img.height : img.width) * scale);
      const h = Math.round((sideways ? img.width : img.height) * scale);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((rot * Math.PI) / 180);
      if (selected.filter === 'contrast') {
        ctx.filter = 'contrast(1.45) grayscale(0.2)';
      } else if (selected.filter === 'bw') {
        ctx.filter = 'grayscale(1) contrast(1.85) brightness(1.08)';
      } else {
        ctx.filter = 'none';
      }
      const dw = sideways ? h : w;
      const dh = sideways ? w : h;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    };
    img.src = selected.dataUrl;
  }, [selected]);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const loaded: ScannedPage[] = [];
    for (const file of Array.from(files)) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(file);
      });
      loaded.push({
        id: safeId('scan'),
        name: file.name.slice(0, 80),
        dataUrl,
        rotation: 0,
        filter: 'original',
        description: '',
        extractedText: '',
      });
    }
    setPages((prev) => [...prev, ...loaded]);
    setSelectedId(loaded[0].id);
    e.target.value = '';
    showToast(`Added ${loaded.length} image${loaded.length > 1 ? 's' : ''}`);
  };

  const updateSelected = (patch: Partial<ScannedPage>) => {
    if (!selected) return;
    setPages((prev) => prev.map((p) => (p.id === selected.id ? { ...p, ...patch } : p)));
  };

  const handleSaveAsNote = async () => {
    if (!selected || !canvasRef.current) return;
    try {
      const processedUrl = canvasRef.current.toDataURL('image/jpeg', 0.86);
      const key = safeId('img');
      await saveMediaData(key, processedUrl);
      const textBody = [selected.description, selected.extractedText].filter(Boolean).join('\n\n');
      const note = await createNote({
        title: selected.name.replace(/\.[^.]+$/, '') || 'Scanned Document',
        content: `<p>${(textBody || 'Scanned image attached.').replace(/\n/g, '<br/>')}</p>`,
        noteType: selected.filter === 'original' ? 'image' : 'scan',
        attachments: [
          {
            id: safeId('att'),
            name: selected.name,
            type: selected.filter === 'original' ? 'image' : 'scan',
            mediaKey: key,
            ocrText: selected.extractedText,
            createdAt: new Date().toISOString(),
          },
        ],
      });
      showToast('Saved to Notes');
      onOpenNote(note);
    } catch {
      showToast('Could not save scanned document. Please try again.');
    }
  };

  const handleExportPDF = () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.92);
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.opacity = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow?.document;
      if (!doc) {
        document.body.removeChild(iframe);
        showToast('Print preview is unavailable in this browser.');
        return;
      }
      doc.open();
      doc.write(`<html><head><title>${(selected?.name || 'Document').replace(/[<>&"]/g, '')}</title></head><body style="margin:0;text-align:center;"><img src="${dataUrl}" style="max-width:100%;height:auto;" /><p style="font-family:sans-serif;text-align:left;padding:16px;">${(selected?.extractedText || '').replace(/[<>&]/g, '').replace(/\n/g, '<br/>')}</p></body></html>`);
      doc.close();
      iframe.contentWindow?.focus();
      setTimeout(() => {
        try {
          iframe.contentWindow?.print();
        } catch {
          showToast('Print dialog was blocked by this browser.');
        } finally {
          setTimeout(() => {
            if (iframe.parentNode) document.body.removeChild(iframe);
          }, 800);
        }
      }, 250);
    } catch {
      showToast('Could not prepare PDF export.');
    }
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Image Notes & Scanner</h1>
          <p className="text-xs opacity-70 mt-1">Capture photos with your camera, rotate, enhance document contrast, and export PDF</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="nb-btn-primary min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Open Camera</span>
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            className="nb-btn-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload</span>
          </button>
          <input ref={cameraFileRef} type="file" accept="image/*" capture="environment" onChange={handleFiles} className="hidden" />
          <input ref={galleryRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
        </div>
      </div>

      {/* Live Camera Viewfinder */}
      {cameraOpen && (
        <div className="nb-surface rounded-3xl p-4 md:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-semibold text-base">Live Camera</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                className="nb-btn-secondary min-h-[38px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Switch Camera</span>
              </button>
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                aria-label="Close camera"
                className="nb-btn-secondary min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-[#013237] border border-[#4CA771]/35 aspect-video flex items-center justify-center relative">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-contain ${cameraError ? 'hidden' : 'block'}`}
            />
            {cameraLoading && !cameraError && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-[#C0E6BA] bg-[#013237]/85">
                Requesting camera access...
              </div>
            )}
            {cameraError && (
              <div className="p-6 text-center space-y-4 max-w-sm">
                <p className="text-sm text-[#EAF9E7] leading-relaxed">{cameraError}</p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    className="min-h-[40px] px-4 rounded-full text-xs font-semibold bg-[#4CA771] text-[#FFFFFF] hover:bg-[#4CA771]/90 transition-colors cursor-pointer"
                  >
                    Retry Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraOpen(false);
                      cameraFileRef.current?.click();
                    }}
                    className="min-h-[40px] px-4 rounded-full text-xs font-semibold bg-[#EAF9E7] text-[#013237] hover:bg-[#C0E6BA] transition-colors cursor-pointer"
                  >
                    Choose Photo
                  </button>
                </div>
              </div>
            )}
          </div>

          {!cameraError && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCaptureFrame}
                disabled={cameraLoading}
                className="nb-btn-primary min-h-[48px] px-7 rounded-2xl text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Photo</span>
              </button>
            </div>
          )}
        </div>
      )}

      {!selected ? (
        <div className="nb-surface rounded-3xl p-12 text-center space-y-4">
          <p className="font-display text-lg font-semibold">No images loaded</p>
          <p className="text-sm opacity-75 max-w-sm mx-auto">
            Capture a document with your camera or select multiple images from your device to enhance and save as searchable notes.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2 nb-surface rounded-2xl p-4 space-y-4">
            <div className="rounded-xl overflow-hidden bg-[#013237] flex items-center justify-center p-2 border border-[#4CA771]/30">
              <canvas ref={canvasRef} className="max-w-full max-h-[460px] rounded-lg" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['original', 'contrast', 'bw'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => updateSelected({ filter: f })}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                      selected.filter === f ? 'nb-btn-primary' : 'nb-btn-secondary'
                    }`}
                  >
                    {f === 'bw' ? 'B&W Scan' : f}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => updateSelected({ rotation: (selected.rotation + 90) % 360 })}
                  aria-label="Rotate 90 degrees"
                  className="nb-btn-secondary min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="nb-btn-secondary min-h-[38px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAsNote}
                  className="nb-btn-primary min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save to Note</span>
                </button>
              </div>
            </div>

            {pages.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t">
                {pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`relative rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      p.id === selected.id ? 'border-[#4CA771]' : 'border-transparent opacity-65'
                    }`}
                  >
                    <img src={p.dataUrl} alt={p.name} className="w-16 h-16 object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="nb-surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm">Document Details</h2>
              <button
                type="button"
                onClick={() => {
                  const next = pages.filter((p) => p.id !== selected.id);
                  setPages(next);
                  setSelectedId(next[0]?.id || null);
                }}
                aria-label="Remove image"
                className="opacity-65 hover:opacity-100 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={selected.name}
              onChange={(e) => updateSelected({ name: e.target.value })}
              placeholder="Document title"
              className="nb-input w-full min-h-[40px] px-3 rounded-xl text-xs"
            />
            <textarea
              value={selected.description}
              onChange={(e) => updateSelected({ description: e.target.value })}
              placeholder="Image description..."
              rows={2}
              className="nb-input w-full p-3 rounded-xl text-xs resize-none"
            />
            <div className="space-y-1">
              <label className="text-xs opacity-70">Searchable document text</label>
              <textarea
                value={selected.extractedText}
                onChange={(e) => updateSelected({ extractedText: e.target.value })}
                placeholder="Type or paste extracted document text to make it searchable across NOTEBOOK..."
                rows={5}
                className="nb-input w-full p-3 rounded-xl text-xs resize-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
