'use client';
import { useState, useRef, FormEvent } from 'react';
import { X, Loader, LinkIcon, Upload, UploadCloud, CheckCircle } from 'lucide-react';

interface Props {
  entityId: string;
  readOnly?: boolean;
  onClose: () => void;
  onSave: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function AcceleratorModal({ entityId, readOnly, onClose, onSave, showToast }: Props) {
  const [mode, setMode] = useState<'url' | 'file'>('url');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragActive(false);
    if (e.dataTransfer.files[0]) { setFile(e.dataTransfer.files[0]); if (!name) setName(e.dataTransfer.files[0].name); }
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'url') {
        if (!name.trim()) throw new Error('Name is required');
        if (!url.trim()) throw new Error('URL is required');
        const res = await fetch(`/api/entities/${entityId}/accelerators`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), url: url.trim() }),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Failed');
      } else {
        if (!file) throw new Error('Please select a file');
        const fd = new FormData();
        fd.append('file', file);
        fd.append('name', name.trim() || file.name);
        const res = await fetch(`/api/entities/${entityId}/accelerators/upload`, { method: 'POST', body: fd });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || 'Upload failed');
      }
      onSave();
    } catch (err: unknown) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-header">
          <h3 className="modal-title">Add Accelerator</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
        </div>

        {!readOnly && (
          <div className="flex gap-1 px-6 pt-4">
            {(['url', 'file'] as const).map(m => (
              <button key={m} type="button" onClick={() => setMode(m)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border transition-all ${
                  mode === m ? 'bg-primary-light text-primary border-primary' : 'bg-white text-gray-600 border-brand-border'
                }`}>
                {m === 'url' ? <LinkIcon size={12} /> : <Upload size={12} />}
                {m === 'url' ? 'Paste URL' : 'Upload File'}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={readOnly ? e => e.preventDefault() : handleSubmit} className="p-6 pt-4 space-y-4">
          <div>
            <label className="form-label">Display Name</label>
            <input className="form-input" value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. Kickoff Deck Presentation" disabled={readOnly} />
          </div>

          {mode === 'url' && (
            <div>
              <label className="form-label">Resource URL</label>
              <input type="url" className="form-input" value={url} onChange={e => setUrl(e.target.value)}
                placeholder="https://company.sharepoint.com/..." required disabled={readOnly} />
              <p className="text-xs text-gray-400 mt-1">Type is auto-detected from URL extension.</p>
            </div>
          )}

          {mode === 'file' && !readOnly && (
            <div>
              <label className="form-label">Upload from Device</label>
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  dragActive ? 'border-primary bg-primary-light' : file ? 'border-green-400 bg-green-50' : 'border-brand-border hover:border-primary hover:bg-primary-light/30'
                }`}
                onDragEnter={handleDrag} onDragOver={handleDrag} onDragLeave={handleDrag} onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
              >
                <input ref={fileRef} type="file" className="hidden" onChange={e => { if (e.target.files?.[0]) { setFile(e.target.files[0]); if (!name) setName(e.target.files[0].name); } }} />
                {file ? (
                  <div className="flex items-center justify-center gap-2 text-green-700">
                    <CheckCircle size={18} />
                    <span className="text-sm font-medium">{file.name}</span>
                    <span className="text-xs text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <UploadCloud size={28} className="mx-auto text-gray-400" />
                    <p className="text-sm font-medium text-gray-600">Drag & drop or click to browse</p>
                    <p className="text-xs text-gray-400">PDF, DOCX, PPTX, Images — up to 50 MB</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="modal-footer px-0 pb-0 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            {!readOnly && (
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <Loader size={14} className="animate-spin" /> : null}
                {loading ? 'Saving...' : mode === 'url' ? 'Link Accelerator' : 'Upload'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
