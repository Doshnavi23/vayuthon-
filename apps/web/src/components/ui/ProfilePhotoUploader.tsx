import { useRef, useState, type ChangeEvent } from "react";
import { Camera, Check, Trash2, X, ZoomIn, ZoomOut } from "lucide-react";

interface ProfilePhotoUploaderProps {
  currentPhotoUrl?: string | null;
  fullName: string;
  onSave: (dataUrl: string | null) => Promise<void> | void;
}

export function ProfilePhotoUploader({ currentPhotoUrl, fullName, onSave }: ProfilePhotoUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawSrc, setRawSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [saving, setSaving] = useState(false);

  const initials = fullName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawSrc(reader.result);
        setZoom(1);
        setPanX(0);
        setPanY(0);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCropAndSave = async () => {
    if (!rawSrc) return;
    setSaving(true);
    try {
      const img = new Image();
      img.src = rawSrc;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load image"));
      });

      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const minDim = Math.min(img.width, img.height);
      const cropSize = minDim / zoom;
      const maxOffset = (img.width - cropSize) / 2;
      const maxOffsetY = (img.height - cropSize) / 2;
      const sx = Math.max(0, Math.min(img.width - cropSize, (img.width - cropSize) / 2 - (panX / 50) * maxOffset));
      const sy = Math.max(0, Math.min(img.height - cropSize, (img.height - cropSize) / 2 - (panY / 50) * maxOffsetY));

      ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);
      const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.88);
      await onSave(croppedDataUrl);
      setRawSrc(null);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    try {
      await onSave(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-[#3157D5]/30 bg-slate-100 dark:bg-slate-800">
        {currentPhotoUrl ? (
          <img src={currentPhotoUrl} alt={fullName} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#0B1535] text-lg font-bold text-white">
            {initials || "YB"}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Camera className="h-3.5 w-3.5" />
          {currentPhotoUrl ? "Replace Photo" : "Upload Photo"}
        </button>
        {currentPhotoUrl && (
          <button
            type="button"
            disabled={saving}
            onClick={handleRemove}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>

      {rawSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Crop Profile Photo</h3>
              <button type="button" onClick={() => setRawSrc(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="my-4 flex justify-center">
              <div className="h-48 w-48 overflow-hidden rounded-full border-2 border-[#3157D5] bg-slate-100">
                <img
                  src={rawSrc}
                  alt="Crop preview"
                  style={{ transform: `scale(${zoom}) translate(${panX}%, ${panY}%)` }}
                  className="h-full w-full object-cover transition-transform"
                />
              </div>
            </div>
            <div className="mb-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, +(z - 0.15).toFixed(2)))}
                className="rounded-lg border border-slate-200 p-1.5 dark:border-slate-700"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))}
                className="rounded-lg border border-slate-200 p-1.5 dark:border-slate-700"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
            <div className="mb-4 grid grid-cols-2 gap-2 text-xs">
              <label className="flex flex-col gap-1 text-slate-600 dark:text-slate-300">
                Horizontal
                <input type="range" min={-30} max={30} value={panX} onChange={(e) => setPanX(Number(e.target.value))} />
              </label>
              <label className="flex flex-col gap-1 text-slate-600 dark:text-slate-300">
                Vertical
                <input type="range" min={-30} max={30} value={panY} onChange={(e) => setPanY(Number(e.target.value))} />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRawSrc(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleCropAndSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3157D5] px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Photo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
