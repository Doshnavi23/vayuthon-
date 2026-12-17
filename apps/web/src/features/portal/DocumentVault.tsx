import { useRef, useState, type ChangeEvent } from "react";
import { Download, Eye, FileText, Pencil, Trash2, Upload } from "lucide-react";

export type VaultCategory =
  | "Resume"
  | "SSC Certificate"
  | "Intermediate Certificate"
  | "Diploma Certificate"
  | "B.Tech Academic Document"
  | "Internship Certificate"
  | "Course Certification"
  | "Hackathon Certificate"
  | "Offer Letter";

export interface VaultDocument {
  id: string;
  name: string;
  category: VaultCategory;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

const CATEGORIES: VaultCategory[] = [
  "Resume",
  "SSC Certificate",
  "Intermediate Certificate",
  "Diploma Certificate",
  "B.Tech Academic Document",
  "Internship Certificate",
  "Course Certification",
  "Hackathon Certificate",
  "Offer Letter"
];

export function DocumentVault({
  documents,
  onSaveDocuments
}: {
  documents: VaultDocument[];
  onSaveDocuments: (next: VaultDocument[]) => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<VaultCategory>("Resume");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);
  const [busy, setBusy] = useState(false);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be under 5 MB.");
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("Read failed"));
        r.readAsDataURL(file);
      });
      const nextDoc: VaultDocument = {
        id: crypto.randomUUID(),
        name: file.name,
        category,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        dataUrl,
        uploadedAt: new Date().toISOString()
      };
      await onSaveDocuments([nextDoc, ...documents]);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleRename = async (id: string) => {
    if (!editName.trim()) return;
    setBusy(true);
    try {
      await onSaveDocuments(documents.map((d) => (d.id === id ? { ...d, name: editName.trim() } : d)));
      setEditingId(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" from your Document Vault?`)) return;
    setBusy(true);
    try {
      await onSaveDocuments(documents.filter((d) => d.id !== id));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Private Document Vault</h2>
          <p className="text-xs text-slate-500">Store academic certificates, offer letters, and resumes securely.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as VaultCategory)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.docx" onChange={handleUpload} className="hidden" />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3157D5] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            {busy ? "Uploading..." : "Upload Document"}
          </button>
        </div>
      </div>

      {documents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500 dark:border-slate-700">
          No documents uploaded yet. Select a category above and upload your first document.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {documents.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1E40AF] dark:bg-blue-950/60 dark:text-blue-300">
                  {doc.category}
                </span>
                {editingId === doc.id ? (
                  <div className="mt-1 flex items-center gap-1">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button type="button" onClick={() => handleRename(doc.id)} className="rounded bg-[#0D9488] px-2 py-1 text-[11px] font-semibold text-white">
                      Save
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">{doc.name}</p>
                )}
                <p className="text-[11px] text-slate-500">
                  {(doc.sizeBytes / 1024).toFixed(1)} KB • {new Date(doc.uploadedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" title="Preview" onClick={() => setPreviewDoc(doc)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Eye className="h-4 w-4" />
                </button>
                <a href={doc.dataUrl} download={doc.name} title="Download" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Download className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  title="Rename"
                  onClick={() => { setEditingId(doc.id); setEditName(doc.name); }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" title="Delete" onClick={() => handleDelete(doc.id, doc.name)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#3157D5]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{previewDoc.name}</h3>
              </div>
              <button type="button" onClick={() => setPreviewDoc(null)} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
                Close
              </button>
            </div>
            {previewDoc.mimeType.startsWith("image/") ? (
              <img src={previewDoc.dataUrl} alt={previewDoc.name} className="max-h-[65vh] w-full rounded-lg object-contain" />
            ) : (
              <iframe src={previewDoc.dataUrl} title={previewDoc.name} className="h-[65vh] w-full rounded-lg border border-slate-200" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
