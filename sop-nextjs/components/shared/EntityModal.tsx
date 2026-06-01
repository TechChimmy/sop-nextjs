'use client';
import { useState, FormEvent } from 'react';
import { X, Loader } from 'lucide-react';
import type { Entity } from '@/types';

interface Props {
  mode: 'create' | 'edit';
  parentId?: string | null;
  currentFolderId?: string | null;
  data?: Entity | null;
  readOnly?: boolean;
  onClose: () => void;
  onSave: (entity: Entity) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function EntityModal({ mode, parentId, currentFolderId, data, readOnly, onClose, onSave, showToast }: Props) {
  const [name, setName] = useState(data?.name || '');
  const [type, setType] = useState(data?.entity_type || 'entity');
  const [hasOverview, setHasOverview] = useState(data?.has_overview || false);
  const [overviewContent, setOverviewContent] = useState(data?.overview_content || '');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return showToast('Name is required', 'error');

    setLoading(true);
    try {
      const payload = {
        name, entity_type: type, has_overview: hasOverview,
        overview_content: hasOverview ? overviewContent : null,
        parent_id: mode === 'create' ? (parentId || null) : undefined,
        folder_id: mode === 'create' ? (currentFolderId || null) : undefined,
      };

      const url = mode === 'edit' ? `/api/entities/${data!.id}` : '/api/entities';
      const method = mode === 'edit' ? 'PATCH' : 'POST';

      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Save failed');
      onSave(result);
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
          <h3 className="modal-title">{mode === 'edit' ? 'Edit Item' : 'Create Item'}</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
        </div>

        <form onSubmit={readOnly ? (e) => e.preventDefault() : handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="form-label">Name</label>
            <input className="form-input" value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. Planning Phase or Prepare Steering deck" required disabled={readOnly} />
          </div>

          <div>
            <label className="form-label">Classification</label>
            <div className="flex gap-4">
              {['entity', 'task'].map(t => (
                <label key={t} className="flex items-center gap-2 cursor-pointer text-sm">
                  <input type="radio" name="etype" value={t} checked={type === t}
                    onChange={() => setType(t as 'entity' | 'task')} disabled={readOnly} />
                  <span className="font-medium">{t === 'entity' ? 'Entity (Milestone/Phase)' : 'Task Item'}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input type="checkbox" checked={hasOverview} onChange={e => setHasOverview(e.target.checked)} disabled={readOnly} />
            <span className="font-medium text-gray-700">Add Overview / Description</span>
          </label>

          {hasOverview && (
            <div>
              <label className="form-label">Overview Content</label>
              <textarea className="form-textarea" rows={4} value={overviewContent}
                onChange={e => setOverviewContent(e.target.value)}
                placeholder="Describe procedures and guidelines..." disabled={readOnly} />
            </div>
          )}

          <div className="modal-footer px-0 pb-0 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
            {!readOnly && (
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <Loader size={14} className="animate-spin" /> : null}
                {loading ? 'Saving...' : 'Save'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
