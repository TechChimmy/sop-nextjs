'use client';
import { useState, FormEvent } from 'react';
import { X, Loader } from 'lucide-react';
import type { Folder } from '@/types';

interface Props {
  mode: 'create' | 'edit';
  data?: Folder | null;
  currentFolderId: string | null;
  onClose: () => void;
  onSave: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function FolderModal({ mode, data, currentFolderId, onClose, onSave, showToast }: Props) {
  const [name, setName] = useState(data?.name || '');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return showToast('Name is required', 'error');
    setLoading(true);
    try {
      const url = mode === 'edit' ? `/api/folders/${data!.id}` : '/api/folders';
      const method = mode === 'edit' ? 'PATCH' : 'POST';
      const body = mode === 'edit' ? { name } : { name, parent_folder_id: currentFolderId };
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed to save folder');
      onSave();
    } catch (err: unknown) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box max-w-sm">
        <div className="modal-header">
          <h3 className="modal-title">{mode === 'edit' ? 'Rename Folder' : 'New Folder'}</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="form-label">Folder Name</label>
            <input className="form-input" value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. Finance Methodologies" autoFocus required />
          </div>
          <div className="modal-footer px-0 pb-0">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading || !name.trim()}>
              {loading ? <Loader size={14} className="animate-spin" /> : null}
              Save Folder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
