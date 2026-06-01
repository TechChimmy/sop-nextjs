'use client';
import { useState, useEffect, useRef } from 'react';
import {
  FileText, BookOpen, CheckCircle, XCircle, Loader, ExternalLink,
  X, Clock, ChevronDown, Eye, LayoutTemplate, ArrowLeft, ChevronRight,
  MessageSquare, Send, AlertCircle, Plus, Trash2,
} from 'lucide-react';
import RoadmapWorkspace from '@/components/shared/RoadmapWorkspace';
import { useToast, Toast } from '@/components/shared/Toast';
import type { Content, Entity } from '@/types';

type Tab = 'queue' | 'template-reviews' | 'roadmap';

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-draft', submitted: 'badge-submitted',
  approved: 'badge-approved', rejected: 'badge-rejected',
};

const CRIMSON = '#8B1A1A';
const GREEN   = '#27503A';
const BORDER  = '#ddc8c8';
const ROSE    = '#F9F0F0';
const SERIF   = 'Georgia, serif';

interface ReviewComment { id: string; text: string; }

export default function ReviewerPage() {
  const [activeTab, setActiveTab] = useState<Tab>('queue');
  const { toast, showToast, hideToast } = useToast();

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="bg-white border-b border-brand-border px-6">
        <div className="flex gap-1">
          {([
            { key: 'queue', icon: FileText, label: 'Review Queue' },
            { key: 'template-reviews', icon: LayoutTemplate, label: 'Template Reviews' },
            { key: 'roadmap', icon: BookOpen, label: 'View Roadmap' },
          ] as { key: Tab; icon: React.ElementType; label: string }[]).map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors ${activeTab === key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'queue' && <ReviewQueue showToast={showToast} />}
        {activeTab === 'template-reviews' && <TemplateReviewPanel showToast={showToast} />}
        {activeTab === 'roadmap' && (
          <div className="flex-1 overflow-hidden">
            <div className="bg-blue-50 border-b border-blue-100 px-6 py-2.5">
              <span className="text-xs font-semibold text-blue-700">Read-only view</span>
              <span className="text-xs text-gray-500 ml-2">· Browse roadmaps and SOPs for reference during review.</span>
            </div>
            <RoadmapWorkspace readOnly={true} />
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={hideToast} />}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   REVIEW QUEUE
══════════════════════════════════════════════════════════ */
function ReviewQueue({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'submitted' | 'all'>('submitted');
  const [reviewModal, setReviewModal] = useState<Content | null>(null);
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  useEffect(() => {
    setLoading(true);
    const q = filter === 'submitted' ? '?status=submitted' : '';
    fetch(`/api/contents${q}`)
      .then(r => r.json())
      .then(data => { setContents(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => { showToastRef.current('Failed to load contents', 'error'); setLoading(false); });
  }, [filter]);

  const refetch = () => {
    setLoading(true);
    const q = filter === 'submitted' ? '?status=submitted' : '';
    fetch(`/api/contents${q}`)
      .then(r => r.json())
      .then(data => { setContents(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  const pendingCount = contents.filter(c => c.status === 'submitted').length;

  return (
    <div className="p-8 overflow-y-auto flex-1">
      <div className="max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              Review Queue
              {pendingCount > 0 && <span className="bg-primary text-white text-xs font-bold px-2 py-0.5 rounded-full">{pendingCount}</span>}
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">Content assigned to you for review</p>
          </div>
          <div className="relative">
            <select className="form-select text-sm pr-8" value={filter} onChange={e => setFilter(e.target.value as 'submitted' | 'all')}>
              <option value="submitted">Pending Review</option>
              <option value="all">All Assigned</option>
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Pending', count: contents.filter(c => c.status === 'submitted').length, color: 'text-blue-600 bg-blue-50 border-blue-100' },
            { label: 'Approved', count: contents.filter(c => c.status === 'approved').length, color: 'text-green-600 bg-green-50 border-green-100' },
            { label: 'Rejected', count: contents.filter(c => c.status === 'rejected').length, color: 'text-red-600 bg-red-50 border-red-100' },
          ].map(s => (
            <div key={s.label} className={`card p-4 border ${s.color}`}>
              <div className={`text-2xl font-bold ${s.color.split(' ')[0]}`}>{s.count}</div>
              <div className="text-xs font-medium text-gray-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader size={24} className="animate-spin text-primary" /></div>
        ) : (
          <div className="space-y-3">
            {contents.length === 0 && (
              <div className="card p-12 text-center">
                <CheckCircle size={40} className="mx-auto text-green-300 mb-3" />
                <p className="text-gray-500 font-medium">All clear! No content waiting for review.</p>
              </div>
            )}
            {contents.map(c => (
              <div key={c.id} className="card p-5 hover:border-gray-300 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className={STATUS_BADGE[c.status]}>{c.status}</span>
                      {c.entity_name && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{c.entity_name}</span>}
                    </div>
                    <h3 className="font-semibold text-gray-900 text-base">{c.title}</h3>
                    {c.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{c.description}</p>}
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400 flex-wrap">
                      <span>From: <span className="font-medium text-gray-600">{c.created_by_name || 'Unknown'}</span></span>
                      {c.file_name && (
                        <a href={c.file_url!} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                          <ExternalLink size={11} />{c.file_name}
                        </a>
                      )}
                      <span className="flex items-center gap-1"><Clock size={10} />{new Date(c.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <button className="btn btn-secondary text-xs py-1.5 shrink-0" onClick={() => setReviewModal(c)}>
                    <Eye size={13} /> {c.status === 'submitted' ? 'Review' : 'View'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {reviewModal && (
        <ReviewModal
          content={reviewModal}
          onClose={() => setReviewModal(null)}
          onAction={() => { refetch(); setReviewModal(null); }}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function ReviewModal({ content, onClose, onAction, showToast }: {
  content: Content; onClose: () => void; onAction: () => void;
  showToast: (m: string, t?: 'success' | 'error') => void;
}) {
  const [notes, setNotes] = useState(content.reviewer_notes || '');
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null);

  const handleAction = async (action: 'approve' | 'reject') => {
    setLoading(action);
    try {
      const res = await fetch(`/api/contents/${content.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      showToast(action === 'approve' ? 'Content approved ✓' : 'Content rejected');
      onAction();
    } catch (err: unknown) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(null);
    }
  };

  const canReview = content.status === 'submitted';

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <h3 className="modal-title">Review Content</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
        </div>
        <div className="p-6 space-y-5">
          <div className="bg-gray-50 rounded-lg p-4 border border-brand-border space-y-3">
            <div className="flex items-center gap-2">
              <span className={STATUS_BADGE[content.status]}>{content.status}</span>
              {content.entity_name && <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{content.entity_name}</span>}
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-0.5">Title</p>
              <p className="font-semibold text-gray-900">{content.title}</p>
            </div>
            {content.description && (
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-0.5">Description</p>
                <p className="text-sm text-gray-700">{content.description}</p>
              </div>
            )}
            <div className="flex items-center gap-4 text-xs text-gray-500 pt-1 border-t border-brand-border">
              <span>From: <span className="font-medium text-gray-700">{content.created_by_name}</span></span>
              <span>{new Date(content.created_at).toLocaleString()}</span>
            </div>
            {content.file_url && (
              <a href={content.file_url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline font-medium">
                <ExternalLink size={13} /> View attached file: {content.file_name}
              </a>
            )}
          </div>

          <div>
            <label className="form-label">
              Review Notes {canReview && <span className="text-gray-400 normal-case font-normal">(optional)</span>}
            </label>
            <textarea className="form-textarea" rows={3} value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={canReview ? 'Add feedback, suggestions, or reason for rejection...' : 'No notes.'}
              disabled={!canReview} />
          </div>

          {canReview && (
            <div className="flex gap-3">
              <button className="btn btn-success flex-1 justify-center py-2.5" onClick={() => handleAction('approve')} disabled={!!loading}>
                {loading === 'approve' ? <Loader size={14} className="animate-spin" /> : <CheckCircle size={15} />} Approve
              </button>
              <button className="btn btn-danger flex-1 justify-center py-2.5" onClick={() => handleAction('reject')} disabled={!!loading}>
                {loading === 'reject' ? <Loader size={14} className="animate-spin" /> : <XCircle size={15} />} Reject
              </button>
            </div>
          )}

          {!canReview && (
            <div className={`p-3 rounded-lg text-sm text-center font-medium border ${content.status === 'approved' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-gray-50 border-brand-border text-gray-600'}`}>
              This content has already been <strong>{content.status}</strong>.
            </div>
          )}

          <div className="modal-footer px-0 pb-0">
            <button className="btn btn-secondary" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   TEMPLATE REVIEW PANEL
══════════════════════════════════════════════════════════ */
function TemplateReviewPanel({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [view, setView] = useState<'list' | 'review'>('list');
  const [templates, setTemplates] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [openTemplate, setOpenTemplate] = useState<Entity | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [reviewComments, setReviewComments] = useState<ReviewComment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [actionLoading, setActionLoading] = useState<'sendback' | 'approve' | null>(null);
  /* Use a ref so the fetch inside useEffect always gets latest showToast
     without making showToast a useEffect dependency (which would cause an
     infinite loop because showToast is a new reference on every render). */
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  /* refreshKey pattern — increment to re-trigger the fetch effect */
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = () => setRefreshKey(k => k + 1);

  useEffect(() => {
    setLoading(true);
    fetch('/api/templates?workflow_status=pending_review')
      .then(r => r.json())
      .then((data: Entity[]) => { setTemplates(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => { showToastRef.current('Failed to load template reviews', 'error'); setLoading(false); });
  }, [refreshKey]); // only re-runs when refresh() is called

  const findNode = (nodes: Entity[], id: string): Entity | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children?.length) { const f = findNode(n.children, id); if (f) return f; }
    }
    return null;
  };

  const handleOpenTemplate = (t: Entity) => {
    const topic = t.children?.length ? t.children[0] : t;
    setOpenTemplate(t);
    setSelectedTopicId(topic.id);
    setReviewComments([]);
    setNewCommentText('');
    setView('review');
  };

  const handleAddComment = () => {
    const text = newCommentText.trim();
    if (!text) return;
    setReviewComments(prev => [...prev, { id: Date.now().toString(), text }]);
    setNewCommentText('');
  };

  const handleSendBack = async () => {
    if (!openTemplate) return;
    if (reviewComments.length === 0) {
      showToast('Add at least one comment before sending back', 'error');
      return;
    }
    setActionLoading('sendback');
    const existingMeta = (openTemplate.metadata_json ?? {}) as Record<string, unknown>;
    const newMeta = {
      ...existingMeta,
      template_workflow_status: 'changes_requested',
      template_review_comments: reviewComments,
      template_reviewed_at: new Date().toISOString(),
    };
    try {
      const res = await fetch(`/api/entities/${openTemplate.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metadata_json: newMeta }),
      });
      if (res.ok) {
        showToast('Template sent back to SME with comments');
        setView('list');
        setOpenTemplate(null);
        refresh();
      } else {
        showToast('Failed to send back', 'error');
      }
    } catch {
      showToast('Failed to send back', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendToPublisher = async () => {
    if (!openTemplate) return;
    setActionLoading('approve');
    const existingMeta = (openTemplate.metadata_json ?? {}) as Record<string, unknown>;
    const newMeta = {
      ...existingMeta,
      template_workflow_status: 'approved_for_publish',
      template_review_comments: [],
      template_reviewed_at: new Date().toISOString(),
    };
    try {
      const res = await fetch(`/api/entities/${openTemplate.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metadata_json: newMeta }),
      });
      if (res.ok) {
        showToast('Template sent to publisher ✓');
        setView('list');
        setOpenTemplate(null);
        refresh();
      } else {
        showToast('Failed to send to publisher', 'error');
      }
    } catch {
      showToast('Failed to send to publisher', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const selectedNode = openTemplate && selectedTopicId ? findNode([openTemplate], selectedTopicId) : null;
  const tocNodes = openTemplate ? (openTemplate.children?.length ? openTemplate.children : [openTemplate]) : [];

  /* ── LIST ── */
  if (view === 'list') {
    return (
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                Template Reviews
                {templates.length > 0 && (
                  <span className="bg-primary text-white text-xs font-bold px-2 py-0.5 rounded-full">{templates.length}</span>
                )}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">Templates submitted by SMEs awaiting your review</p>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader size={24} className="animate-spin text-primary" /></div>
          ) : templates.length === 0 ? (
            <div className="card p-12 text-center">
              <LayoutTemplate size={40} className="mx-auto text-gray-200 mb-3" />
              <p className="text-gray-500 font-medium">No templates awaiting review</p>
              <p className="text-sm text-gray-400 mt-1">When SMEs push a template for review, it will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {templates.map(t => {
                const m = (t.metadata_json ?? {}) as Record<string, unknown>;
                const submittedAt = m.template_submitted_at as string | undefined;
                return (
                  <div key={t.id} className="card p-5 hover:border-gray-300 transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-50 text-blue-700 border border-blue-200">
                            Under Review
                          </span>
                        </div>
                        <h3 className="font-semibold text-gray-900 text-base">{t.name}</h3>
                        {submittedAt && (
                          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                            <Clock size={10} /> Submitted {new Date(submittedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <button className="btn btn-primary text-xs shrink-0" onClick={() => handleOpenTemplate(t)}>
                        <Eye size={13} /> Review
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

  /* ── REVIEW VIEW ── */
  return (
    <div className="flex flex-1 overflow-hidden">
      {/* TOC sidebar */}
      <div className="flex flex-col overflow-hidden shrink-0"
        style={{ width: 220, borderRight: `1px solid ${BORDER}`, background: '#faf7f7' }}>
        <div className="p-3 border-b" style={{ borderColor: BORDER }}>
          <button
            onClick={() => { setView('list'); setOpenTemplate(null); setSelectedTopicId(null); }}
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', fontFamily: SERIF }}>
            <ArrowLeft size={13} /> Back to List
          </button>
        </div>
        <div className="px-3 py-2.5 border-b" style={{ borderColor: BORDER }}>
          <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: CRIMSON }}>Reviewing</p>
          <p className="text-xs font-semibold text-gray-800 mt-0.5 leading-tight" style={{ fontFamily: SERIF }}>
            {openTemplate?.name}
          </p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {tocNodes.map(node => (
            <ReviewTocNode
              key={node.id} node={node} depth={0}
              selectedId={selectedTopicId}
              onSelect={id => setSelectedTopicId(id)}
            />
          ))}
        </div>
      </div>

      {/* Template content (read-only) + review panel */}
      <div className="flex flex-1 overflow-hidden">
        {/* Content area */}
        <div className="flex-1 overflow-y-auto" style={{ background: ROSE }}>
          {!selectedNode ? (
            <div className="flex items-center justify-center h-full text-sm text-gray-400">
              Select a topic from the sidebar
            </div>
          ) : (
            <div className="p-6">
              <div className="mb-4 pb-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
                <p className="text-[10px] uppercase tracking-wider font-bold mb-1 text-gray-400">Topic</p>
                <h2 className="text-xl font-bold" style={{ color: CRIMSON, fontFamily: SERIF }}>
                  {selectedNode.name}
                </h2>
              </div>
              <TemplateTopicReadOnly node={selectedNode} />
            </div>
          )}
        </div>

        {/* Review comments panel */}
        <div className="shrink-0 flex flex-col overflow-hidden"
          style={{ width: 320, borderLeft: `1px solid ${BORDER}`, background: '#fff' }}>

          <div className="px-4 py-3 border-b" style={{ borderColor: BORDER, background: '#faf7f7' }}>
            <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
              <MessageSquare size={14} style={{ color: CRIMSON }} /> Review Comments
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">Add specific points to send back to SME</p>
          </div>

          {/* Comments list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {reviewComments.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare size={28} className="mx-auto text-gray-200 mb-2" />
                <p className="text-xs text-gray-400 leading-relaxed">
                  No comments yet. Add points below, or send directly to publisher if no changes needed.
                </p>
              </div>
            ) : (
              reviewComments.map((c, i) => (
                <div key={c.id} className="flex items-start gap-2 p-3 rounded-lg"
                  style={{ background: ROSE, border: `1px solid ${BORDER}` }}>
                  <span className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white mt-0.5"
                    style={{ background: CRIMSON }}>
                    {i + 1}
                  </span>
                  <p className="text-xs text-gray-700 flex-1 leading-relaxed">{c.text}</p>
                  <button
                    onClick={() => setReviewComments(prev => prev.filter(x => x.id !== c.id))}
                    className="shrink-0 text-gray-300 hover:text-red-400 transition-colors mt-0.5">
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add comment input */}
          <div className="p-4 border-t" style={{ borderColor: BORDER }}>
            <textarea
              className="w-full text-xs rounded border p-2.5 resize-none focus:outline-none"
              style={{ border: `1px solid ${BORDER}`, fontFamily: SERIF, minHeight: 72 }}
              placeholder="Type a review point and press Enter or click Add…"
              value={newCommentText}
              onChange={e => setNewCommentText(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddComment(); }
              }}
              rows={3}
            />
            <button
              onClick={handleAddComment}
              disabled={!newCommentText.trim()}
              className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-semibold"
              style={{
                background: newCommentText.trim() ? CRIMSON : '#e5e7eb',
                color: newCommentText.trim() ? '#fff' : '#9ca3af',
                border: 'none',
                cursor: newCommentText.trim() ? 'pointer' : 'default',
              }}>
              <Plus size={12} /> Add Comment Point
            </button>
          </div>

          {/* Action buttons */}
          <div className="p-4 border-t space-y-2" style={{ borderColor: BORDER }}>
            <button
              onClick={handleSendBack}
              disabled={!!actionLoading || reviewComments.length === 0}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold"
              style={{
                background: reviewComments.length > 0 && !actionLoading ? '#c2410c' : '#e5e7eb',
                color: reviewComments.length > 0 && !actionLoading ? '#fff' : '#9ca3af',
                border: 'none',
                cursor: reviewComments.length > 0 && !actionLoading ? 'pointer' : 'default',
              }}>
              {actionLoading === 'sendback'
                ? <Loader size={12} className="animate-spin" />
                : <AlertCircle size={12} />}
              Send Back to SME with Comments
            </button>

            <button
              onClick={handleSendToPublisher}
              disabled={!!actionLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold"
              style={{
                background: !actionLoading ? GREEN : '#e5e7eb',
                color: !actionLoading ? '#fff' : '#9ca3af',
                border: 'none',
                cursor: !actionLoading ? 'pointer' : 'default',
              }}>
              {actionLoading === 'approve'
                ? <Loader size={12} className="animate-spin" />
                : <Send size={12} />}
              Send to Publisher
            </button>

            <p className="text-[10px] text-gray-400 text-center leading-snug">
              Add comments and &quot;Send Back&quot; if changes needed, or &quot;Send to Publisher&quot; if ready.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── TOC node for reviewer ── */
function ReviewTocNode({ node, depth, selectedId, onSelect }: {
  node: Entity; depth: number; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const isSelected = node.id === selectedId;
  const hasChildren = !!(node.children?.length);
  return (
    <div>
      <div
        className="flex items-center gap-1 cursor-pointer select-none"
        style={{
          paddingLeft: `${8 + depth * 12}px`, paddingTop: 4, paddingBottom: 4, paddingRight: 8,
          background: isSelected ? '#F9F0F0' : 'transparent',
          borderLeft: isSelected ? `3px solid ${CRIMSON}` : '3px solid transparent',
        }}
        onClick={() => onSelect(node.id)}>
        {hasChildren ? (
          <button
            onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
            style={{ color: CRIMSON, background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        ) : <span style={{ width: 12 }} />}
        <span
          className="text-[11px] leading-tight truncate ml-1"
          style={{ fontFamily: SERIF, color: isSelected ? CRIMSON : '#444', fontWeight: isSelected ? 600 : 400 }}>
          {node.name}
        </span>
      </div>
      {expanded && hasChildren && node.children!.map(child => (
        <ReviewTocNode key={child.id} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}

/* ── Read-only topic content view ── */
function TemplateTopicReadOnly({ node }: { node: Entity }) {
  const m = (node.metadata_json ?? {}) as Record<string, unknown>;
  const prerequisites = m.prerequisites as string | undefined;
  const procedure = node.overview_content ?? '';
  const deliverables = Array.isArray(m.deliverables) ? (m.deliverables as string[]) : [];
  const entryItems = (node.entry_criteria ?? '').split('\n').filter(Boolean);
  const exitItems = (node.exit_criteria ?? '').split('\n').filter(Boolean);
  const raciRows = Array.isArray(m.raci_rows)
    ? (m.raci_rows as { role: string; responsibility: string; type: string; notes: string }[])
    : [];
  const leftAdditional = m.left_additional_info as string | undefined;
  const status = m.status as string | undefined;
  const phase = m.phase as string | undefined;
  const owner = m.owner as string | undefined;
  const version = m.version as string | undefined;
  const tags = Array.isArray(m.tags) ? (m.tags as string[]) : [];
  const otherRefs = Array.isArray(node.references_json)
    ? (node.references_json as { label: string; url: string }[])
    : [];
  const templateLinks = Array.isArray(m.template_links)
    ? (m.template_links as { label: string; url: string }[])
    : [];
  const sideAdditional = m.side_additional_info as string | undefined;
  const learningLinks = Array.isArray(node.additional_links_json)
    ? (node.additional_links_json as { label: string; url: string }[])
    : [];

  const sCard = (title: string, content: React.ReactNode, headerBg = CRIMSON) => (
    <div className="rounded-lg overflow-hidden mb-3" style={{ border: `1px solid ${BORDER}` }}>
      <div className="px-4 py-2" style={{ background: headerBg }}>
        <span className="text-[11px] font-bold uppercase tracking-wider text-white">{title}</span>
      </div>
      <div className="p-3" style={{ background: '#fff', fontFamily: SERIF, fontSize: '12.5px' }}>{content}</div>
    </div>
  );
  const empty = (t: string) => <p className="text-gray-400 italic text-xs">{t}</p>;

  return (
    <div className="flex gap-4">
      <div className="flex-1 min-w-0">
        {sCard('Prerequisites & Procedure',
          <div className="space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase mb-1" style={{ color: CRIMSON }}>Prerequisites</p>
              {prerequisites ? <p className="text-gray-700 whitespace-pre-wrap text-xs">{prerequisites}</p> : empty('No prerequisites')}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase mb-1" style={{ color: CRIMSON }}>Procedure / Steps</p>
              {procedure ? <p className="text-gray-700 whitespace-pre-wrap text-xs">{procedure}</p> : empty('No procedure')}
            </div>
          </div>
        )}

        {deliverables.length > 0 && sCard('Deliverables',
          <ul className="space-y-1">
            {deliverables.map((d, i) => (
              <li key={i} className="flex items-start gap-2 text-xs">
                <span className="mt-0.5 shrink-0 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                  style={{ background: CRIMSON }}>{i + 1}</span>
                <span className="text-gray-700">{d}</span>
              </li>
            ))}
          </ul>
        )}

        {(entryItems.length > 0 || exitItems.length > 0) && (
          <div className="rounded-lg overflow-hidden mb-3" style={{ border: `1px solid ${BORDER}` }}>
            <div className="grid grid-cols-2">
              <div className="px-4 py-2" style={{ background: CRIMSON }}>
                <span className="text-[11px] font-bold uppercase tracking-wider text-white">Entry Criteria</span>
              </div>
              <div className="px-4 py-2" style={{ background: GREEN }}>
                <span className="text-[11px] font-bold uppercase tracking-wider text-white">Exit Criteria</span>
              </div>
            </div>
            <div className="grid grid-cols-2 p-3 gap-3" style={{ background: '#fff', fontFamily: SERIF, fontSize: '12.5px' }}>
              <ul className="space-y-1">
                {entryItems.length > 0 ? entryItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-gray-700 text-xs">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CRIMSON }} />{item}
                  </li>
                )) : empty('None')}
              </ul>
              <ul className="space-y-1">
                {exitItems.length > 0 ? exitItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-gray-700 text-xs">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: GREEN }} />{item}
                  </li>
                )) : empty('None')}
              </ul>
            </div>
          </div>
        )}

        {raciRows.length > 0 && sCard('Roles & Responsibilities',
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                  {['Role', 'Responsibility', 'Type', 'Notes'].map(h => (
                    <th key={h} className="text-left py-1.5 pr-3 font-semibold" style={{ color: CRIMSON }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {raciRows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td className="py-1.5 pr-3 text-gray-700">{row.role}</td>
                    <td className="py-1.5 pr-3 text-gray-700">{row.responsibility}</td>
                    <td className="py-1.5 pr-3">
                      {row.type && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style={{ background: CRIMSON }}>
                          {row.type}
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 text-gray-600">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {leftAdditional && sCard('Additional Information',
          <p className="text-gray-700 whitespace-pre-wrap text-xs">{leftAdditional}</p>
        )}
      </div>

      {/* Right metadata sidebar */}
      <div style={{ width: 180, flexShrink: 0 }}>
        {(status || phase || owner || version || tags.length > 0) && sCard('Metadata',
          <div className="space-y-2">
            {[
              { l: 'Status', v: status }, { l: 'Phase', v: phase },
              { l: 'Owner', v: owner }, { l: 'Version', v: version },
            ].filter(x => x.v).map(({ l, v }) => (
              <div key={l}>
                <p className="text-[10px] font-bold uppercase" style={{ color: CRIMSON }}>{l}</p>
                <p className="text-gray-700 text-xs mt-0.5">{v}</p>
              </div>
            ))}
            {tags.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase mb-1" style={{ color: CRIMSON }}>Tags</p>
                <div className="flex flex-wrap gap-1">
                  {tags.map((tag, i) => (
                    <span key={i} className="px-1.5 py-0.5 rounded text-[10px]"
                      style={{ background: ROSE, color: CRIMSON, border: `1px solid ${BORDER}` }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {otherRefs.length > 0 && sCard('References',
          <ul className="space-y-1">
            {otherRefs.map((ref, i) => (
              <li key={i}>
                <a href={ref.url} target="_blank" rel="noopener noreferrer"
                  className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
                  <ExternalLink size={10} className="mt-0.5 shrink-0" />{ref.label || ref.url}
                </a>
              </li>
            ))}
          </ul>
        )}

        {templateLinks.length > 0 && sCard('Templates',
          <ul className="space-y-1">
            {templateLinks.map((link, i) => (
              <li key={i}>
                <a href={link.url} target="_blank" rel="noopener noreferrer"
                  className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
                  <ExternalLink size={10} className="mt-0.5 shrink-0" />{link.label || link.url}
                </a>
              </li>
            ))}
          </ul>
        )}

        {sideAdditional && sCard('Additional Info',
          <p className="text-gray-700 text-xs whitespace-pre-wrap">{sideAdditional}</p>
        )}

        {learningLinks.length > 0 && sCard('Learning Links',
          <ul className="space-y-1">
            {learningLinks.map((link, i) => (
              <li key={i}>
                <a href={link.url} target="_blank" rel="noopener noreferrer"
                  className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
                  <ExternalLink size={10} className="mt-0.5 shrink-0" />{link.label || link.url}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
