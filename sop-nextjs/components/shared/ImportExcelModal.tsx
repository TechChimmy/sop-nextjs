'use client';
import { useState, useRef } from 'react';
import { X, Loader, UploadCloud, CheckCircle, AlertTriangle, Upload, FileSpreadsheet } from 'lucide-react';

interface Props {
  currentFolderId: string | null;
  onClose: () => void;
  onImportComplete: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const LEVEL_LABELS = [
  { key: 'program', label: 'L1 — Program / Methodology' },
  { key: 'wave', label: 'L2 — Wave / Stream' },
  { key: 'phase', label: 'L3 — Phase' },
  { key: 'milestone', label: 'L4 — Milestone' },
  { key: 'group', label: 'L5 — Deliverable Group' },
  { key: 'deliverable', label: 'L6 — Deliverable (Task)' },
];

export default function ImportExcelModal({ currentFolderId, onClose, onImportComplete, showToast }: Props) {
  const [step, setStep] = useState<'upload' | 'mapping' | 'importing' | 'done'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<{ index: number; label: string }[]>([]);
  const [mapping, setMapping] = useState({ program: 0, wave: 1, phase: 2, milestone: 3, group: 4, deliverable: 5 });
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ imported: number; levels: Record<string, number>; errors: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragActive(false);
    if (e.dataTransfer.files[0]) handleFileChosen(e.dataTransfer.files[0]);
  };

  const handleFileChosen = async (chosen: File) => {
    const ext = chosen.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls'].includes(ext || '')) {
      return showToast('Only .xlsx or .xls files accepted', 'error');
    }
    setFile(chosen);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', chosen);
      const res = await fetch('/api/import/excel/preview', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to read file');
      setHeaders(data.headers || []);
      if (data.suggestions) {
        setMapping(prev => {
          const next = { ...prev };
          Object.entries(data.suggestions).forEach(([k, v]) => {
            if (v !== null && v !== undefined) (next as Record<string, number>)[k] = v as number;
          });
          return next;
        });
      }
      setStep('mapping');
    } catch (err: unknown) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setStep('importing');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('mapping', JSON.stringify(mapping));
      if (currentFolderId) fd.append('folder_id', currentFolderId);
      const res = await fetch('/api/import/excel', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');
      setResult(data);
      setStep('done');
    } catch (err: unknown) {
      showToast((err as Error).message, 'error');
      setStep('mapping');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ maxWidth: 580 }}>
        <div className="modal-header">
          <h3 className="modal-title flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-primary" /> Import from Excel
          </h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
        </div>

        {/* STEP 1: Upload */}
        {step === 'upload' && (
          <div className="p-6">
            <p className="text-sm text-gray-500 mb-4">Upload an Excel file (.xlsx) containing your methodology hierarchy. The system auto-detects columns.</p>
            <div
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${dragActive ? 'border-primary bg-primary-light' : 'border-brand-border hover:border-primary hover:bg-primary-light/30'}`}
              onDragEnter={handleDrag} onDragOver={handleDrag} onDragLeave={handleDrag} onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden"
                onChange={e => e.target.files?.[0] && handleFileChosen(e.target.files[0])} />
              {loading ? (
                <div className="space-y-2">
                  <Loader size={28} className="animate-spin mx-auto text-primary" />
                  <p className="text-sm text-gray-500">Reading headers...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <UploadCloud size={36} className="mx-auto text-primary" />
                  <p className="text-sm font-semibold text-gray-700">Drag & drop your Excel file here</p>
                  <p className="text-xs text-gray-400">or click to browse — .xlsx / .xls only</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Mapping */}
        {step === 'mapping' && (
          <div className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle size={15} className="text-green-600" />
              <span className="text-sm font-semibold text-gray-800">{file?.name}</span>
              <span className="text-xs text-gray-400">— {headers.length} columns detected</span>
            </div>
            <p className="text-xs text-gray-500 mb-4">Map each hierarchy level to the corresponding Excel column.</p>
            <div className="space-y-2.5">
              {LEVEL_LABELS.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-3">
                  <span className="text-xs font-medium text-gray-600 w-44 shrink-0">{label}</span>
                  <select className="form-select text-xs"
                    value={(mapping as Record<string, number>)[key]}
                    onChange={e => setMapping(prev => ({ ...prev, [key]: parseInt(e.target.value) }))}>
                    {headers.map(h => (
                      <option key={h.index} value={h.index}>
                        Col {String.fromCharCode(65 + h.index)}: {h.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="modal-footer px-0 pb-0 mt-5">
              <button className="btn btn-secondary" onClick={() => { setStep('upload'); setFile(null); setHeaders([]); }}>Back</button>
              <button className="btn btn-primary" onClick={handleImport}><Upload size={13} /> Confirm Import</button>
            </div>
          </div>
        )}

        {/* STEP 3: Importing */}
        {step === 'importing' && (
          <div className="p-12 text-center space-y-3">
            <Loader size={36} className="animate-spin mx-auto text-primary" />
            <p className="text-base font-semibold text-gray-800">Importing entities...</p>
            <p className="text-sm text-gray-500">Parsing rows and building hierarchy. This may take a moment.</p>
          </div>
        )}

        {/* STEP 4: Done */}
        {step === 'done' && result && (
          <div className="p-6">
            <div className="text-center mb-5">
              <CheckCircle size={40} className="mx-auto text-green-600 mb-2" />
              <h4 className="text-base font-semibold text-gray-900">Import Complete</h4>
              <p className="text-sm text-gray-500">{result.imported} total entities created.</p>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {Object.entries(result.levels).map(([k, v]) => (
                <div key={k} className="text-center bg-gray-50 rounded-lg py-3 border border-brand-border">
                  <div className="text-xl font-bold text-primary">{v}</div>
                  <div className="text-xs text-gray-500 capitalize">{k}</div>
                </div>
              ))}
            </div>
            {result.errors?.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <div className="flex items-center gap-1.5 text-yellow-700 text-xs font-semibold mb-2">
                  <AlertTriangle size={13} /> {result.errors.length} warnings
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {result.errors.slice(0, 10).map((e, i) => (
                    <p key={i} className="text-xs text-yellow-700">{e}</p>
                  ))}
                </div>
              </div>
            )}
            <div className="modal-footer px-0 pb-0">
              <button className="btn btn-primary" onClick={onImportComplete}>Done — Refresh Library</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
