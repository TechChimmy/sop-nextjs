'use client';
import { useState, useEffect, useCallback, useRef, FormEvent } from 'react';
import {
  BookOpen, FileText, Plus, Loader, X, Upload, CheckCircle, ExternalLink,
  Clock, CheckSquare, XCircle, LayoutTemplate, ArrowLeft, ChevronRight,
  ChevronDown, Save, Send, AlertCircle, MessageSquare, Users, Package,
  LogIn, LogOut, Tag, Info,
} from 'lucide-react';
import RoadmapWorkspace from '@/components/shared/RoadmapWorkspace';
import { useToast, Toast } from '@/components/shared/Toast';
import type { Content, User, Entity, ReferenceLink, AdditionalLink } from '@/types';

type Tab = 'roadmap' | 'my-content' | 'templates';

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-draft', submitted: 'badge-submitted',
  approved: 'badge-approved', rejected: 'badge-rejected',
};
const STATUS_ICON: Record<string, React.ReactNode> = {
  draft: <Clock size={12} />, submitted: <Clock size={12} />,
  approved: <CheckSquare size={12} />, rejected: <XCircle size={12} />,
};

/* ── Style tokens (match admin TemplateBuilder) ── */
const CRIMSON = '#8B1A1A';
const GREEN   = '#27503A';
const BORDER  = '#ddc8c8';
const ROSE    = '#F9F0F0';
const SERIF   = 'Georgia, serif';

const cardHdr = (bg = CRIMSON): React.CSSProperties => ({
  background: bg, color: '#fff', fontSize: 11, fontWeight: 700,
  letterSpacing: '0.08em', textTransform: 'uppercase' as const,
  padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 6,
});
const cardBody: React.CSSProperties = { background: '#fff', padding: 12 };
const cardWrap: React.CSSProperties = { border: `1px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' };
const inputBase: React.CSSProperties = {
  fontFamily: SERIF, fontSize: 12.5, width: '100%',
  padding: '5px 8px', border: `1px solid ${BORDER}`, borderRadius: 5,
  outline: 'none', background: '#fff', color: '#2c1a1a', boxSizing: 'border-box' as const,
};

interface RaciRow { role: string; responsibility: string; type: '' | 'R' | 'A' | 'C' | 'I'; notes: string; }
interface LinkRow { label: string; url: string; }

/* ── Styled input primitives ── */
function FInput({ style, readOnly: ro, ...p }: React.InputHTMLAttributes<HTMLInputElement>) {
  const [on, setOn] = useState(false);
  return (
    <input {...p} readOnly={ro}
      onFocus={e => { setOn(true); p.onFocus?.(e); }}
      onBlur={e => { setOn(false); p.onBlur?.(e); }}
      style={{ ...inputBase, ...style, background: ro ? '#faf7f7' : '#fff', boxShadow: (!ro && on) ? `0 0 0 2px ${CRIMSON}33` : undefined }}
    />
  );
}
function FTextarea({ style, rows = 4, readOnly: ro, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { rows?: number }) {
  const [on, setOn] = useState(false);
  return (
    <textarea {...p} rows={rows} readOnly={ro}
      onFocus={e => { setOn(true); p.onFocus?.(e); }}
      onBlur={e => { setOn(false); p.onBlur?.(e); }}
      style={{ ...inputBase, resize: 'vertical', minHeight: rows * 22, ...style, background: ro ? '#faf7f7' : '#fff', boxShadow: (!ro && on) ? `0 0 0 2px ${CRIMSON}33` : undefined }}
    />
  );
}
function FSelect({ style, disabled, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const [on, setOn] = useState(false);
  return (
    <select {...p} disabled={disabled}
      onFocus={e => { setOn(true); p.onFocus?.(e); }}
      onBlur={e => { setOn(false); p.onBlur?.(e); }}
      style={{ ...inputBase, height: 28, ...style, background: disabled ? '#faf7f7' : '#fff', boxShadow: (!disabled && on) ? `0 0 0 2px ${CRIMSON}33` : undefined }}
    >
      {children}
    </select>
  );
}

function getWorkflowBadge(status?: string): { label: string; color: string; bg: string } {
  switch (status) {
    case 'pending_review':      return { label: 'Under Review', color: '#1d4ed8', bg: '#eff6ff' };
    case 'changes_requested':   return { label: 'Changes Requested', color: '#c2410c', bg: '#fff7ed' };
    case 'approved_for_publish':return { label: 'Approved — Awaiting Publish', color: '#15803d', bg: '#f0fdf4' };
    case 'published':           return { label: 'Published', color: '#065f46', bg: '#ecfdf5' };
    case 'rejected_by_publisher': return { label: 'Rejected by Publisher', color: '#991b1b', bg: '#fef2f2' };
    default:                    return { label: 'Draft', color: '#374151', bg: '#f9fafb' };
  }
}

export default function SMEPage() {
  const [activeTab, setActiveTab] = useState<Tab>('roadmap');
  const { toast, showToast, hideToast } = useToast();

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="bg-white border-b border-brand-border px-6">
        <div className="flex gap-1">
          {([
            { key: 'roadmap', icon: BookOpen, label: 'Roadmap & SOPs' },
            { key: 'my-content', icon: FileText, label: 'My Content' },
            { key: 'templates', icon: LayoutTemplate, label: 'Templates' },
          ] as { key: Tab; icon: React.ElementType; label: string }[]).map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors ${activeTab === key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'roadmap' && (
          <div className="flex-1 overflow-hidden">
            <div className="bg-primary-light/50 border-b border-brand-border px-6 py-2.5 flex items-center gap-2">
              <span className="text-xs font-semibold text-primary">Read-only view</span>
              <span className="text-xs text-gray-500">· View roadmaps, SOPs and accelerators. Use "My Content" to submit content for review.</span>
            </div>
            <RoadmapWorkspace readOnly={true} />
          </div>
        )}
        {activeTab === 'my-content' && <MyContentPanel showToast={showToast} />}
        {activeTab === 'templates' && <TemplateFillPanel showToast={showToast} />}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={hideToast} />}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MY CONTENT PANEL (unchanged)
══════════════════════════════════════════════════════════ */
function MyContentPanel({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [reviewers, setReviewers] = useState<User[]>([]);

  const fetchContents = async () => {
    setLoading(true);
    const res = await fetch('/api/contents');
    const data = await res.json();
    setContents(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchContents();
    fetch('/api/users?role=reviewer').then(r => r.json()).then(setReviewers);
  }, []);

  const handleSubmit = async (contentId: string) => {
    const res = await fetch(`/api/contents/${contentId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'submitted' }),
    });
    if (res.ok) { showToast('Content submitted for review'); fetchContents(); }
    else showToast('Failed to submit', 'error');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this content?')) return;
    await fetch(`/api/contents/${id}`, { method: 'DELETE' });
    showToast('Deleted'); fetchContents();
  };

  return (
    <div className="p-8 overflow-y-auto flex-1">
      <div className="max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">My Content</h2>
            <p className="text-sm text-gray-500 mt-0.5">Create content using accelerators and submit for reviewer approval</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={15} /> Create Content
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader size={24} className="animate-spin text-primary" /></div>
        ) : (
          <div className="space-y-3">
            {contents.length === 0 && (
              <div className="card p-12 text-center">
                <FileText size={40} className="mx-auto text-gray-200 mb-3" />
                <p className="text-gray-500 font-medium">No content yet</p>
              </div>
            )}
            {contents.map(c => (
              <div key={c.id} className="card p-5 hover:border-gray-300 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className={`flex items-center gap-1 ${STATUS_BADGE[c.status]}`}>
                        {STATUS_ICON[c.status]}{c.status}
                      </span>
                      {c.entity_name && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{c.entity_name}</span>}
                    </div>
                    <h3 className="font-semibold text-gray-900 text-base">{c.title}</h3>
                    {c.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{c.description}</p>}
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      {c.reviewer_name
                        ? <span>Reviewer: <span className="font-medium text-gray-600">{c.reviewer_name}</span></span>
                        : <span className="italic">No reviewer assigned</span>}
                      {c.file_name && (
                        <a href={c.file_url!} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-primary hover:underline">
                          <ExternalLink size={11} />{c.file_name}
                        </a>
                      )}
                      <span>{new Date(c.updated_at).toLocaleDateString()}</span>
                    </div>
                    {c.status === 'rejected' && c.reviewer_notes && (
                      <div className="mt-2 p-2.5 bg-red-50 border border-red-100 rounded text-xs text-red-700">
                        <span className="font-semibold">Reviewer notes:</span> {c.reviewer_notes}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {c.status === 'draft' && (
                      <button className="btn btn-secondary text-xs py-1.5" onClick={() => handleSubmit(c.id)}>
                        Submit for Review
                      </button>
                    )}
                    {(c.status === 'draft' || c.status === 'rejected') && (
                      <button className="btn btn-danger p-1.5" onClick={() => handleDelete(c.id)}>
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <CreateContentModal
          reviewers={reviewers}
          onClose={() => setShowForm(false)}
          onSave={() => { fetchContents(); setShowForm(false); showToast('Content created as draft'); }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

/* ── Create Content Modal (unchanged) ── */
function CreateContentModal({ reviewers, onClose, onSave, showToast }: {
  reviewers: User[]; onClose: () => void; onSave: () => void;
  showToast: (m: string, t?: 'success' | 'error') => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reviewerId, setReviewerId] = useState('');
  const [entityId, setEntityId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [entities, setEntities] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    fetch('/api/entities').then(r => r.json()).then((tree: { id: string; name: string; children?: unknown[] }[]) => {
      const flat: { id: string; name: string }[] = [];
      const walk = (nodes: typeof tree, depth = 0) => {
        nodes.forEach(n => {
          flat.push({ id: n.id, name: '  '.repeat(depth) + n.name });
          if (n.children) walk(n.children as typeof tree, depth + 1);
        });
      };
      walk(tree);
      setEntities(flat);
    });
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return showToast('Title is required', 'error');
    if (!reviewerId) return showToast('Please select a reviewer', 'error');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('description', description);
      fd.append('reviewer_id', reviewerId);
      if (entityId) fd.append('entity_id', entityId);
      if (file) fd.append('file', file);
      const res = await fetch('/api/contents', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create');
      onSave();
    } catch (err: unknown) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h3 className="modal-title">Create Content</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="form-label">Title <span className="text-red-500">*</span></label>
            <input className="form-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Q3 Process SOP Draft" required />
          </div>
          <div>
            <label className="form-label">Description</label>
            <textarea className="form-textarea" rows={3} value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Linked Roadmap Node (optional)</label>
            <select className="form-select" value={entityId} onChange={e => setEntityId(e.target.value)}>
              <option value="">— Not linked —</option>
              {entities.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Assign Reviewer <span className="text-red-500">*</span></label>
            <select className="form-select" value={reviewerId} onChange={e => setReviewerId(e.target.value)} required>
              <option value="">— Select a reviewer —</option>
              {reviewers.map(r => <option key={r.id} value={r.id}>{r.name} ({r.email})</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Attach File (optional)</label>
            <div
              className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-colors ${dragActive ? 'border-primary bg-primary-light' : file ? 'border-green-400 bg-green-50' : 'border-brand-border hover:border-primary'}`}
              onDragEnter={handleDrag} onDragOver={handleDrag} onDragLeave={() => setDragActive(false)}
              onDrop={e => { e.preventDefault(); setDragActive(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}
              onClick={() => document.getElementById('sme-file-input')?.click()}
            >
              <input id="sme-file-input" type="file" className="hidden" onChange={e => e.target.files?.[0] && setFile(e.target.files[0])} />
              {file ? (
                <div className="flex items-center justify-center gap-2 text-green-700">
                  <CheckCircle size={16} /><span className="text-sm font-medium">{file.name}</span>
                  <button type="button" className="text-xs text-gray-400 hover:text-red-500 ml-1" onClick={e => { e.stopPropagation(); setFile(null); }}>✕</button>
                </div>
              ) : (
                <div className="space-y-1">
                  <Upload size={22} className="mx-auto text-gray-400" />
                  <p className="text-sm text-gray-500">Drop a file or click to browse</p>
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer px-0 pb-0">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <Loader size={13} className="animate-spin" /> : null} Save as Draft
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   TOC NODE
══════════════════════════════════════════════════════════ */
function TocNode({ node, depth, selectedId, onSelect }: {
  node: Entity; depth: number; selectedId: string | null; onSelect: (n: Entity) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const isSelected = node.id === selectedId;
  const hasChildren = !!(node.children?.length);
  return (
    <div>
      <div
        className="flex items-center gap-1 cursor-pointer select-none transition-colors"
        style={{
          paddingLeft: `${8 + depth * 12}px`, paddingTop: 4, paddingBottom: 4, paddingRight: 8,
          background: isSelected ? '#F9F0F0' : 'transparent',
          borderLeft: isSelected ? `3px solid ${CRIMSON}` : '3px solid transparent',
        }}
        onClick={() => onSelect(node)}
      >
        {hasChildren ? (
          <button onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
            style={{ color: CRIMSON, background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        ) : <span style={{ width: 12, display: 'inline-block' }} />}
        <span className="text-[11px] leading-tight truncate ml-1"
          style={{ fontFamily: SERIF, color: isSelected ? CRIMSON : '#444', fontWeight: isSelected ? 600 : 400 }}>
          {node.name}
        </span>
      </div>
      {expanded && hasChildren && node.children!.map(child => (
        <TocNode key={child.id} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   TEMPLATE FILL PANEL — fully editable
══════════════════════════════════════════════════════════ */
function TemplateFillPanel({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [view, setView] = useState<'list' | 'fill'>('list');
  const [templates, setTemplates] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [openTemplate, setOpenTemplate] = useState<Entity | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [reviewers, setReviewers] = useState<User[]>([]);
  const [showPushModal, setShowPushModal] = useState(false);

  /* Per-topic edit fields */
  const [fProcedure, setFProcedure] = useState('');
  const [fPrerequisites, setFPrerequisites] = useState('');
  const [fDeliverables, setFDeliverables] = useState<string[]>([]);
  const [fEntryItems, setFEntryItems] = useState<string[]>([]);
  const [fExitItems, setFExitItems] = useState<string[]>([]);
  const [fRaci, setFRaci] = useState<RaciRow[]>([]);
  const [fLeftAdditional, setFLeftAdditional] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fPhase, setFPhase] = useState('');
  const [fOwner, setFOwner] = useState('');
  const [fVersion, setFVersion] = useState('');
  const [fTags, setFTags] = useState<string[]>([]);
  const [fNewTag, setFNewTag] = useState('');
  const [fTemplateLinks, setFTemplateLinks] = useState<LinkRow[]>([]);
  const [fSideAdditional, setFSideAdditional] = useState('');
  const [fReferences, setFReferences] = useState<LinkRow[]>([]);
  const [fLearningLinks, setFLearningLinks] = useState<LinkRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentNodeRef = useRef<Entity | null>(null);
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  /* refreshKey — increment to re-trigger the fetch without making
     showToast a useEffect/useCallback dependency (it changes every render). */
  const [refreshKey, setRefreshKey] = useState(0);
  const fetchTemplates = () => setRefreshKey(k => k + 1);

  useEffect(() => {
    setLoading(true);
    fetch('/api/templates')
      .then(r => r.json())
      .then((data: Entity[]) => setTemplates(Array.isArray(data) ? data : []))
      .catch(() => showToastRef.current('Failed to load templates', 'error'))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  useEffect(() => {
    fetch('/api/users?role=reviewer').then(r => r.json()).then(setReviewers);
  }, []);

  const findNode = useCallback((nodes: Entity[], id: string): Entity | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children?.length) { const f = findNode(n.children, id); if (f) return f; }
    }
    return null;
  }, []);

  const loadTopicFields = useCallback((node: Entity) => {
    const m = (node.metadata_json ?? {}) as Record<string, unknown>;
    currentNodeRef.current = node;
    setFProcedure(node.overview_content ?? '');
    setFPrerequisites((m.prerequisites as string) ?? '');
    setFDeliverables(Array.isArray(m.deliverables) ? (m.deliverables as string[]) : []);
    setFEntryItems((node.entry_criteria ?? '').split('\n').filter(Boolean));
    setFExitItems((node.exit_criteria ?? '').split('\n').filter(Boolean));
    setFRaci(Array.isArray(m.raci_rows) ? (m.raci_rows as RaciRow[]) : []);
    setFLeftAdditional((m.left_additional_info as string) ?? '');
    setFStatus((m.status as string) ?? '');
    setFPhase((m.phase as string) ?? '');
    setFOwner((m.owner as string) ?? '');
    setFVersion((m.version as string) ?? '');
    setFTags(Array.isArray(m.tags) ? (m.tags as string[]) : []);
    setFTemplateLinks(Array.isArray(m.template_links) ? (m.template_links as LinkRow[]) : []);
    setFSideAdditional((m.side_additional_info as string) ?? '');
    setFReferences(node.references_json ?? []);
    setFLearningLinks(node.additional_links_json ?? []);
  }, []);

  const buildMetaPayload = useCallback((existingMeta: Record<string, unknown>) => ({
    ...existingMeta,
    prerequisites: fPrerequisites,
    deliverables: fDeliverables,
    raci_rows: fRaci,
    left_additional_info: fLeftAdditional,
    status: fStatus,
    phase: fPhase,
    owner: fOwner,
    version: fVersion,
    tags: fTags,
    template_links: fTemplateLinks,
    side_additional_info: fSideAdditional,
  }), [fPrerequisites, fDeliverables, fRaci, fLeftAdditional, fStatus, fPhase, fOwner, fVersion, fTags, fTemplateLinks, fSideAdditional]);

  const doSave = useCallback(async (topicId: string, node: Entity) => {
    setSaving(true);
    const existingMeta = (node.metadata_json ?? {}) as Record<string, unknown>;
    const newMeta = buildMetaPayload(existingMeta);
    try {
      await fetch(`/api/entities/${topicId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          overview_content: fProcedure,
          entry_criteria: fEntryItems.join('\n'),
          exit_criteria: fExitItems.join('\n'),
          metadata_json: newMeta,
          references_json: fReferences,
          additional_links_json: fLearningLinks,
        }),
      });
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2500);
    } finally {
      setSaving(false);
    }
  }, [buildMetaPayload, fProcedure, fEntryItems, fExitItems, fReferences, fLearningLinks]);

  /* Debounced auto-save */
  const triggerAutoSave = useCallback(() => {
    if (!selectedTopicId || !currentNodeRef.current) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      if (selectedTopicId && currentNodeRef.current)
        doSave(selectedTopicId, currentNodeRef.current);
    }, 1000);
  }, [selectedTopicId, doSave]);

  useEffect(() => { triggerAutoSave(); }, [
    fProcedure, fPrerequisites, fDeliverables, fEntryItems, fExitItems,
    fRaci, fLeftAdditional, fStatus, fPhase, fOwner, fVersion, fTags,
    fTemplateLinks, fSideAdditional, fReferences, fLearningLinks,
    triggerAutoSave,
  ]);

  const handleOpenTemplate = (t: Entity) => {
    const topic = t.children?.length ? t.children[0] : t;
    setOpenTemplate(t);
    setView('fill');
    setSelectedTopicId(topic.id);
    loadTopicFields(topic);
  };

  const handleSelectTopic = (node: Entity) => {
    if (saveTimerRef.current) { clearTimeout(saveTimerRef.current); saveTimerRef.current = null; }
    if (selectedTopicId && currentNodeRef.current)
      doSave(selectedTopicId, currentNodeRef.current);
    setSelectedTopicId(node.id);
    loadTopicFields(node);
  };

  const handlePushToReviewer = async (reviewerId: string, reviewerName: string) => {
    if (!openTemplate) return;
    const existingMeta = (openTemplate.metadata_json ?? {}) as Record<string, unknown>;
    const newMeta = {
      ...existingMeta,
      template_workflow_status: 'pending_review',
      template_reviewer_id: reviewerId,
      template_reviewer_name: reviewerName,
      template_submitted_at: new Date().toISOString(),
      template_review_comments: [],
    };
    const res = await fetch(`/api/entities/${openTemplate.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metadata_json: newMeta }),
    });
    if (res.ok) {
      const updated = await res.json();
      setOpenTemplate(prev => prev ? { ...prev, metadata_json: updated.metadata_json } : prev);
      setTemplates(prev => prev.map(t => t.id === openTemplate.id ? { ...t, metadata_json: updated.metadata_json } : t));
      showToast('Template pushed to reviewer');
      setShowPushModal(false);
    } else {
      showToast('Failed to push to reviewer', 'error');
    }
  };

  const countTopics = (nodes: Entity[]): number =>
    nodes.reduce((acc, n) => acc + 1 + countTopics(n.children ?? []), 0);

  const isReadOnly = (() => {
    const wf = (openTemplate?.metadata_json as Record<string, unknown> | null)?.template_workflow_status as string | undefined;
    return wf === 'pending_review' || wf === 'approved_for_publish' || wf === 'published';
  })();

  const selectedNode = openTemplate && selectedTopicId ? findNode([openTemplate], selectedTopicId) : null;
  const wfStatus = (openTemplate?.metadata_json as Record<string, unknown> | null)?.template_workflow_status as string | undefined;
  const reviewComments = (openTemplate?.metadata_json as Record<string, unknown> | null)?.template_review_comments as { id: string; text: string }[] | undefined;
  const reviewerName = (openTemplate?.metadata_json as Record<string, unknown> | null)?.template_reviewer_name as string | undefined;
  const tocNodes = openTemplate ? (openTemplate.children?.length ? openTemplate.children : [openTemplate]) : [];

  /* ── LIST VIEW ── */
  if (view === 'list') {
    return (
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-3xl">
          <div className="mb-6">
            <h2 className="text-xl font-bold" style={{ color: CRIMSON, fontFamily: SERIF }}>Templates</h2>
            <p className="text-sm text-gray-500 mt-1">Open a template to fill in content, then push it to a reviewer.</p>
          </div>
          {loading ? (
            <div className="flex justify-center py-12"><Loader size={24} className="animate-spin" style={{ color: CRIMSON }} /></div>
          ) : templates.length === 0 ? (
            <div className="card p-12 text-center" style={{ border: `1px solid ${BORDER}` }}>
              <LayoutTemplate size={40} className="mx-auto mb-3" style={{ color: BORDER }} />
              <p className="font-medium text-gray-500">No published templates yet</p>
              <p className="text-sm text-gray-400 mt-1">Ask an admin to publish a template first.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {templates.map(t => {
                const topicCount = countTopics(t.children ?? []);
                const m = (t.metadata_json ?? {}) as Record<string, unknown>;
                const wf = m.template_workflow_status as string | undefined;
                const badge = getWorkflowBadge(wf);
                return (
                  <div key={t.id} className="rounded-xl p-5 cursor-pointer transition-all"
                    style={{ background: '#fff', border: `1px solid ${BORDER}` }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = CRIMSON)}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = BORDER)}
                    onClick={() => handleOpenTemplate(t)}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-base" style={{ color: CRIMSON, fontFamily: SERIF }}>{t.name}</h3>
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                          {topicCount > 0 && (
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <BookOpen size={11} /> {topicCount} topic{topicCount !== 1 ? 's' : ''}
                            </span>
                          )}
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{ background: badge.bg, color: badge.color }}>
                            {badge.label}
                          </span>
                          {!!(m.template_reviewer_name as string) && (
                            <span className="text-xs text-gray-400">Reviewer: {m.template_reviewer_name as string}</span>
                          )}
                        </div>
                      </div>
                      <button className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                        style={{ background: CRIMSON, color: '#fff', border: 'none', cursor: 'pointer' }}
                        onClick={e => { e.stopPropagation(); handleOpenTemplate(t); }}>
                        Open <ChevronRight size={11} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ── FILL VIEW ── */
  return (
    <div className="flex flex-1 overflow-hidden">
      {/* TOC */}
      <div className="flex flex-col overflow-hidden shrink-0" style={{ width: 240, borderRight: `1px solid ${BORDER}`, background: '#faf7f7' }}>
        <div className="p-3 border-b" style={{ borderColor: BORDER }}>
          <button onClick={() => { setView('list'); setOpenTemplate(null); setSelectedTopicId(null); fetchTemplates(); }}
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', fontFamily: SERIF }}>
            <ArrowLeft size={13} /> Back to Templates
          </button>
        </div>
        <div className="px-3 py-2.5 border-b" style={{ borderColor: BORDER }}>
          <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: CRIMSON }}>Template</p>
          <p className="text-xs font-semibold text-gray-800 mt-0.5 leading-tight" style={{ fontFamily: SERIF }}>{openTemplate?.name}</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {tocNodes.map(node => (
            <TocNode key={node.id} node={node} depth={0} selectedId={selectedTopicId} onSelect={handleSelectTopic} />
          ))}
        </div>
        {/* Auto-save indicator */}
        <div className="px-3 py-2 border-t text-[10px] text-gray-400 flex items-center gap-1" style={{ borderColor: BORDER }}>
          {saving
            ? <><Loader size={9} className="animate-spin" /> Saving…</>
            : savedOk
              ? <><CheckCircle size={9} className="text-green-500" /> Saved</>
              : <><Clock size={9} /> Auto-save on</>}
        </div>
        {/* Push to Reviewer button */}
        {!isReadOnly && (
          <div className="p-3 border-t" style={{ borderColor: BORDER }}>
            <button
              onClick={() => setShowPushModal(true)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold"
              style={{ background: CRIMSON, color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
              <Send size={12} /> Push to Reviewer
            </button>
          </div>
        )}
      </div>

      {/* Main content area */}
      <div className="flex-1 overflow-y-auto" style={{ background: ROSE }}>
        {!selectedNode ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-400">Select a topic from the sidebar</div>
        ) : (
          <div style={{ padding: 16 }}>
            {/* Workflow status banner */}
            {wfStatus && (
              <WorkflowBanner
                status={wfStatus}
                reviewerName={reviewerName}
                comments={reviewComments}
              />
            )}

            {/* Topic header */}
            <div className="mb-5 pb-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <p className="text-[10px] uppercase tracking-wider font-bold mb-1 text-gray-400">
                {selectedNode.entity_type === 'task' ? 'Task' : 'Topic'}
              </p>
              <h2 className="text-xl font-bold" style={{ color: CRIMSON, fontFamily: SERIF }}>{selectedNode.name}</h2>
              {isReadOnly && (
                <p className="text-xs text-gray-400 mt-1">Read-only — template is currently {wfStatus?.replace(/_/g, ' ')}</p>
              )}
            </div>

            {/* Two-column layout */}
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>

              {/* Left column */}
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>

                {/* Content: Prerequisites + Procedure */}
                <div style={cardWrap}>
                  <div style={cardHdr()}>
                    <FileText size={13} /> Content
                  </div>
                  <div style={{ ...cardBody, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div>
                      <label style={{ fontFamily: SERIF, fontSize: 11, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 4 }}>Prerequisites</label>
                      <FTextarea readOnly={isReadOnly} value={fPrerequisites} onChange={e => setFPrerequisites(e.target.value)} rows={4} placeholder="List prerequisites here..." />
                    </div>
                    <div>
                      <label style={{ fontFamily: SERIF, fontSize: 11, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 4 }}>Procedure / Steps</label>
                      <FTextarea readOnly={isReadOnly} value={fProcedure} onChange={e => setFProcedure(e.target.value)} rows={6} placeholder="Describe the procedure and steps..." />
                    </div>
                  </div>
                </div>

                {/* Deliverables */}
                <div style={cardWrap}>
                  <div style={cardHdr()}>
                    <Package size={13} /> Deliverables
                  </div>
                  <div style={cardBody}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {fDeliverables.map((d, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <FInput readOnly={isReadOnly} value={d} onChange={e => setFDeliverables(p => p.map((x, j) => j === i ? e.target.value : x))} placeholder={`Deliverable ${i + 1}`} />
                          {!isReadOnly && (
                            <button onClick={() => setFDeliverables(p => p.filter((_, j) => j !== i))}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: '2px 4px', flexShrink: 0 }}>
                              <X size={13} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {!isReadOnly && (
                      <button onClick={() => setFDeliverables(p => [...p, ''])}
                        style={{ marginTop: fDeliverables.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Plus size={12} /> Add deliverable
                      </button>
                    )}
                    {fDeliverables.length === 0 && isReadOnly && <p style={{ fontFamily: SERIF, fontSize: 12, color: '#9b9b9b', fontStyle: 'italic' }}>No deliverables</p>}
                  </div>
                </div>

                {/* Entry + Exit Criteria */}
                <div style={cardWrap}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                    <div style={{ borderRight: `1px solid ${BORDER}` }}>
                      <div style={cardHdr(CRIMSON)}><LogIn size={13} /> Entry Criteria</div>
                      <div style={cardBody}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {fEntryItems.map((item, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <FInput readOnly={isReadOnly} value={item} onChange={e => setFEntryItems(p => p.map((x, j) => j === i ? e.target.value : x))} />
                              {!isReadOnly && (
                                <button onClick={() => setFEntryItems(p => p.filter((_, j) => j !== i))}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: '2px 4px', flexShrink: 0 }}>
                                  <X size={13} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        {!isReadOnly && (
                          <button onClick={() => setFEntryItems(p => [...p, ''])}
                            style={{ marginTop: fEntryItems.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Plus size={12} /> Add
                          </button>
                        )}
                        {fEntryItems.length === 0 && isReadOnly && <p style={{ fontFamily: SERIF, fontSize: 12, color: '#9b9b9b', fontStyle: 'italic' }}>None</p>}
                      </div>
                    </div>
                    <div>
                      <div style={cardHdr(GREEN)}><LogOut size={13} /> Exit Criteria</div>
                      <div style={cardBody}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {fExitItems.map((item, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <FInput readOnly={isReadOnly} value={item} onChange={e => setFExitItems(p => p.map((x, j) => j === i ? e.target.value : x))} />
                              {!isReadOnly && (
                                <button onClick={() => setFExitItems(p => p.filter((_, j) => j !== i))}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#27503A', padding: '2px 4px', flexShrink: 0 }}>
                                  <X size={13} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        {!isReadOnly && (
                          <button onClick={() => setFExitItems(p => [...p, ''])}
                            style={{ marginTop: fExitItems.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: GREEN, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Plus size={12} /> Add
                          </button>
                        )}
                        {fExitItems.length === 0 && isReadOnly && <p style={{ fontFamily: SERIF, fontSize: 12, color: '#9b9b9b', fontStyle: 'italic' }}>None</p>}
                      </div>
                    </div>
                  </div>
                </div>

                {/* RACI */}
                <div style={cardWrap}>
                  <div style={cardHdr()}><Users size={13} /> Roles &amp; Responsibilities</div>
                  <div style={{ background: '#fff', padding: 0 }}>
                    {fRaci.length > 0 && (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: SERIF, fontSize: 12.5 }}>
                          <thead>
                            <tr style={{ background: '#fdf5f5', borderBottom: `1px solid ${BORDER}` }}>
                              {['Role', 'Responsibility', 'Type', 'Notes', ...(isReadOnly ? [] : [''])].map(h => (
                                <th key={h} style={{ padding: '6px 10px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#7a4a4a', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {fRaci.map((row, i) => (
                              <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                                <td style={{ padding: '5px 8px' }}><FInput readOnly={isReadOnly} value={row.role} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, role: e.target.value } : r))} /></td>
                                <td style={{ padding: '5px 8px' }}><FInput readOnly={isReadOnly} value={row.responsibility} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, responsibility: e.target.value } : r))} /></td>
                                <td style={{ padding: '5px 8px', width: 80 }}>
                                  <FSelect disabled={isReadOnly} value={row.type} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, type: e.target.value as RaciRow['type'] } : r))}>
                                    <option value="">—</option>
                                    {['R', 'A', 'C', 'I'].map(t => <option key={t} value={t}>{t}</option>)}
                                  </FSelect>
                                </td>
                                <td style={{ padding: '5px 8px' }}><FInput readOnly={isReadOnly} value={row.notes} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, notes: e.target.value } : r))} /></td>
                                {!isReadOnly && (
                                  <td style={{ padding: '5px 8px' }}>
                                    <button onClick={() => setFRaci(p => p.filter((_, j) => j !== i))}
                                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040' }}>
                                      <X size={12} />
                                    </button>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {fRaci.length === 0 && isReadOnly && (
                      <p style={{ padding: 12, fontFamily: SERIF, fontSize: 12, color: '#9b9b9b', fontStyle: 'italic' }}>No RACI rows defined</p>
                    )}
                    {!isReadOnly && (
                      <div style={{ padding: 8 }}>
                        <button onClick={() => setFRaci(p => [...p, { role: '', responsibility: '', type: '', notes: '' }])}
                          style={{ fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Plus size={12} /> Add row
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Info */}
                <div style={cardWrap}>
                  <div style={cardHdr()}><Info size={13} /> Additional Information</div>
                  <div style={cardBody}>
                    <FTextarea readOnly={isReadOnly} value={fLeftAdditional} onChange={e => setFLeftAdditional(e.target.value)} rows={3} placeholder="Any additional information..." />
                  </div>
                </div>

              </div>

              {/* Right sidebar */}
              <div style={{ width: 200, display: 'flex', flexDirection: 'column', gap: 14 }}>

                {/* Metadata */}
                <div style={cardWrap}>
                  <div style={cardHdr()}><Tag size={13} /> Metadata</div>
                  <div style={{ ...cardBody, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      { label: 'Status', val: fStatus, set: setFStatus, placeholder: 'e.g. Draft' },
                      { label: 'Phase', val: fPhase, set: setFPhase, placeholder: 'e.g. Phase 1' },
                      { label: 'Owner', val: fOwner, set: setFOwner, placeholder: 'Owner name' },
                      { label: 'Version', val: fVersion, set: setFVersion, placeholder: 'e.g. 1.0' },
                    ].map(({ label, val, set, placeholder }) => (
                      <div key={label}>
                        <label style={{ fontFamily: SERIF, fontSize: 10, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</label>
                        <FInput readOnly={isReadOnly} value={val} onChange={e => set(e.target.value)} placeholder={placeholder} />
                      </div>
                    ))}
                    <div>
                      <label style={{ fontFamily: SERIF, fontSize: 10, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tags</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: fTags.length > 0 ? 6 : 0 }}>
                        {fTags.map((tag, i) => (
                          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: ROSE, color: CRIMSON, border: `1px solid ${BORDER}`, borderRadius: 4, padding: '1px 6px', fontSize: 10 }}>
                            {tag}
                            {!isReadOnly && (
                              <button onClick={() => setFTags(p => p.filter((_, j) => j !== i))}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: 0, display: 'flex' }}>
                                <X size={9} />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                      {!isReadOnly && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <FInput value={fNewTag} onChange={e => setFNewTag(e.target.value)} placeholder="Add tag"
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (fNewTag.trim()) { setFTags(p => [...p, fNewTag.trim()]); setFNewTag(''); } } }} />
                          <button onClick={() => { if (fNewTag.trim()) { setFTags(p => [...p, fNewTag.trim()]); setFNewTag(''); } }}
                            style={{ background: CRIMSON, border: 'none', borderRadius: 5, color: '#fff', cursor: 'pointer', padding: '4px 6px', flexShrink: 0 }}>
                            <Plus size={11} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Other References */}
                <div style={cardWrap}>
                  <div style={cardHdr()}><ExternalLink size={13} /> Other References</div>
                  <SideLinkList rows={fReferences} setRows={setFReferences} addLabel="Add reference" readOnly={isReadOnly} />
                </div>

                {/* Templates */}
                <div style={cardWrap}>
                  <div style={cardHdr()}><LayoutTemplate size={13} /> Templates</div>
                  <SideLinkList rows={fTemplateLinks} setRows={setFTemplateLinks} addLabel="Add template link" readOnly={isReadOnly} />
                </div>

                {/* Side Additional Info */}
                <div style={cardWrap}>
                  <div style={cardHdr()}><Info size={13} /> Additional Info</div>
                  <div style={cardBody}>
                    <FTextarea readOnly={isReadOnly} value={fSideAdditional} onChange={e => setFSideAdditional(e.target.value)} rows={3} placeholder="Side notes..." />
                  </div>
                </div>

                {/* Learning Links */}
                <div style={cardWrap}>
                  <div style={cardHdr()}><BookOpen size={13} /> Learning Links</div>
                  <SideLinkList rows={fLearningLinks} setRows={setFLearningLinks} addLabel="Add link" readOnly={isReadOnly} />
                </div>

              </div>
            </div>
          </div>
        )}
      </div>

      {showPushModal && (
        <PushToReviewerModal
          reviewers={reviewers}
          onClose={() => setShowPushModal(false)}
          onPush={handlePushToReviewer}
        />
      )}
    </div>
  );
}

/* ── Workflow status banner ── */
function WorkflowBanner({ status, reviewerName, comments }: {
  status: string; reviewerName?: string; comments?: { id: string; text: string }[];
}) {
  const badge = getWorkflowBadge(status);
  const showComments = status === 'changes_requested' && comments && comments.length > 0;

  return (
    <div className="rounded-lg p-3 mb-4" style={{ background: badge.bg, border: `1px solid ${badge.color}33` }}>
      <div className="flex items-center gap-2">
        {status === 'changes_requested' ? <AlertCircle size={14} style={{ color: badge.color, flexShrink: 0 }} /> : <CheckCircle size={14} style={{ color: badge.color, flexShrink: 0 }} />}
        <span className="text-xs font-semibold" style={{ color: badge.color }}>{badge.label}</span>
        {reviewerName && <span className="text-xs" style={{ color: badge.color, opacity: 0.7 }}>· Reviewer: {reviewerName}</span>}
      </div>
      {showComments && (
        <div className="mt-2 space-y-1">
          <p className="text-xs font-semibold" style={{ color: badge.color }}>Reviewer comments:</p>
          {comments!.map((c, i) => (
            <div key={c.id} className="flex items-start gap-1.5 text-xs" style={{ color: badge.color }}>
              <span className="font-bold shrink-0">{i + 1}.</span>
              <span>{c.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Side link list (reusable) ── */
function SideLinkList({ rows, setRows, addLabel, readOnly }: {
  rows: LinkRow[]; setRows: React.Dispatch<React.SetStateAction<LinkRow[]>>; addLabel: string; readOnly: boolean;
}) {
  return (
    <div style={cardBody}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: 6, background: ROSE, borderRadius: 5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <FInput readOnly={readOnly} value={r.label} onChange={e => setRows(p => p.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} placeholder="Label" style={{ flex: 1 }} />
              {!readOnly && (
                <button onClick={() => setRows(p => p.filter((_, j) => j !== i))}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: 2, flexShrink: 0 }}>
                  <X size={12} />
                </button>
              )}
            </div>
            <FInput readOnly={readOnly} value={r.url} onChange={e => setRows(p => p.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} placeholder="URL" />
          </div>
        ))}
        {rows.length === 0 && readOnly && <p style={{ fontFamily: SERIF, fontSize: 12, color: '#9b9b9b', fontStyle: 'italic' }}>None</p>}
      </div>
      {!readOnly && (
        <button onClick={() => setRows(p => [...p, { label: '', url: '' }])}
          style={{ marginTop: rows.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
          <Plus size={12} /> {addLabel}
        </button>
      )}
    </div>
  );
}

/* ── Push to Reviewer Modal ── */
function PushToReviewerModal({ reviewers, onClose, onPush }: {
  reviewers: User[];
  onClose: () => void;
  onPush: (reviewerId: string, reviewerName: string) => Promise<void>;
}) {
  const [reviewerId, setReviewerId] = useState(reviewers[0]?.id ?? '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const reviewer = reviewers.find(r => r.id === reviewerId);
    if (!reviewer) return;
    setLoading(true);
    await onPush(reviewer.id, reviewer.name);
    setLoading(false);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h3 className="modal-title flex items-center gap-2"><Send size={15} /> Push to Reviewer</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Select a reviewer to send this template for review. The reviewer will be notified and can add comments or approve it for publishing.</p>
          <div>
            <label className="form-label">Assign Reviewer <span className="text-red-500">*</span></label>
            {reviewers.length === 0 ? (
              <p className="text-sm text-red-500">No reviewers available. Ask an admin to create reviewer accounts.</p>
            ) : (
              <select className="form-select" value={reviewerId} onChange={e => setReviewerId(e.target.value)}>
                {reviewers.map(r => <option key={r.id} value={r.id}>{r.name} ({r.email})</option>)}
              </select>
            )}
          </div>
          <div className="modal-footer px-0 pb-0">
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={loading || !reviewerId} onClick={handleSubmit}>
              {loading ? <Loader size={13} className="animate-spin" /> : <Send size={13} />}
              Push to Reviewer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
