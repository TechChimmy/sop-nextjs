'use client';
import { useState, useEffect, useRef } from 'react';
import {
  BookOpen, Send, CheckCircle, Clock, FileText, Loader, Eye,
  BarChart3, ArrowUpRight, Package, LayoutTemplate, X, ChevronRight,
  ArrowLeft, XCircle, ChevronDown,
} from 'lucide-react';
import RoadmapWorkspace from '@/components/shared/RoadmapWorkspace';
import { useToast, Toast } from '@/components/shared/Toast';
import type { Content, Entity } from '@/types';

type Tab = 'dashboard' | 'template-queue' | 'roadmap' | 'published';

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-draft', submitted: 'badge-submitted',
  approved: 'badge-approved', rejected: 'badge-rejected',
};

/* ── Style tokens ── */
const CRIMSON = '#8B1A1A';
const GREEN   = '#27503A';
const BORDER  = '#ddc8c8';
const ROSE    = '#F9F0F0';
const SERIF   = 'Georgia, serif';

export default function PublisherPage() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const { toast, showToast, hideToast } = useToast();

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="bg-white border-b border-brand-border px-6">
        <div className="flex gap-1">
          {([
            { key: 'dashboard', icon: BarChart3, label: 'Dashboard' },
            { key: 'template-queue', icon: LayoutTemplate, label: 'Template Queue' },
            { key: 'roadmap', icon: BookOpen, label: 'Roadmap & SOPs' },
            { key: 'published', icon: Send, label: 'Published Content' },
          ] as { key: Tab; icon: React.ElementType; label: string }[]).map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors ${activeTab === key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'dashboard' && <PublisherDashboard showToast={showToast} />}
        {activeTab === 'template-queue' && <TemplatePublishPanel showToast={showToast} />}
        {activeTab === 'roadmap' && (
          <div className="flex-1 overflow-hidden">
            <div className="bg-amber-50 border-b border-amber-100 px-6 py-2.5 flex items-center gap-2">
              <Package size={13} className="text-amber-600" />
              <span className="text-xs font-semibold text-amber-700">Publisher View</span>
              <span className="text-xs text-gray-500">· Browse roadmaps and SOPs.</span>
            </div>
            <RoadmapWorkspace readOnly={true} />
          </div>
        )}
        {activeTab === 'published' && <PublishedContentPanel showToast={showToast} />}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={hideToast} />}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   PUBLISHER DASHBOARD
══════════════════════════════════════════════════════════ */
function PublisherDashboard({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [contents, setContents] = useState<Content[]>([]);
  const [templates, setTemplates] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);

  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const [refreshKey, setRefreshKey] = useState(0);
  const fetchAll = () => setRefreshKey(k => k + 1);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch('/api/contents').then(r => r.json()),
      fetch('/api/templates?workflow_status=approved_for_publish').then(r => r.json()),
    ]).then(([c, t]) => {
      setContents(Array.isArray(c) ? c : []);
      setTemplates(Array.isArray(t) ? t : []);
    }).finally(() => setLoading(false));
  }, [refreshKey]);

  const handlePublishContent = async (contentId: string) => {
    const res = await fetch(`/api/contents/${contentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    });
    if (res.ok) { showToast('Content published ✓'); fetchAll(); }
    else showToast('Failed to publish', 'error');
  };

  const approved = contents.filter(c => c.status === 'approved');
  const submitted = contents.filter(c => c.status === 'submitted');

  return (
    <div className="p-8 overflow-y-auto flex-1">
      <div className="max-w-4xl">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Publisher Dashboard</h2>
          <p className="text-sm text-gray-500 mt-1">Manage and publish approved content and templates</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader size={28} className="animate-spin text-primary" /></div>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-4 mb-8">
              {([
                { label: 'Total Content', count: contents.length, icon: FileText as React.ElementType, color: 'text-gray-600 bg-gray-50 border-gray-200' },
                { label: 'Ready to Publish', count: approved.length, icon: CheckCircle as React.ElementType, color: 'text-green-600 bg-green-50 border-green-200' },
                { label: 'In Review', count: submitted.length, icon: Clock as React.ElementType, color: 'text-blue-600 bg-blue-50 border-blue-200' },
                { label: 'Templates Pending', count: templates.length, icon: LayoutTemplate as React.ElementType, color: 'text-amber-600 bg-amber-50 border-amber-200' },
              ] as { label: string; count: number; icon: React.ElementType; color: string }[]).map(s => (
                <div key={s.label} className={`card p-5 border ${s.color}`}>
                  <div className="flex items-center justify-between mb-3">
                    <s.icon size={18} className={s.color.split(' ')[0]} />
                    <ArrowUpRight size={14} className="text-gray-300" />
                  </div>
                  <div className={`text-2xl font-bold ${s.color.split(' ')[0]}`}>{s.count}</div>
                  <div className="text-xs font-medium text-gray-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Templates ready to publish */}
            {templates.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <LayoutTemplate size={18} className="text-amber-600" /> Templates Ready to Publish
                </h3>
                <div className="space-y-3">
                  {templates.slice(0, 3).map(t => {
                    const m = (t.metadata_json ?? {}) as Record<string, unknown>;
                    return (
                      <div key={t.id} className="card p-4 flex items-center justify-between hover:border-amber-300 transition-all">
                        <div>
                          <h4 className="font-semibold text-gray-900">{t.name}</h4>
                          <p className="text-xs text-gray-400 mt-0.5">Reviewed at {m.template_reviewed_at ? new Date(m.template_reviewed_at as string).toLocaleDateString() : '—'}</p>
                        </div>
                        <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded font-medium border border-amber-200">Awaiting Publish</span>
                      </div>
                    );
                  })}
                  {templates.length > 3 && <p className="text-xs text-gray-400 text-center">+{templates.length - 3} more in Template Queue</p>}
                </div>
              </div>
            )}

            {/* Content ready to publish */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircle size={18} className="text-green-600" /> Content Ready to Publish
              </h3>
              {approved.length === 0 ? (
                <div className="card p-10 text-center">
                  <Send size={36} className="mx-auto text-gray-200 mb-3" />
                  <p className="text-gray-500 font-medium">No approved content waiting</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {approved.slice(0, 5).map(c => (
                    <div key={c.id} className="card p-4 flex items-center justify-between hover:border-green-300 transition-all">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={STATUS_BADGE[c.status]}>{c.status}</span>
                          {c.entity_name && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{c.entity_name}</span>}
                        </div>
                        <h4 className="font-semibold text-gray-900 truncate">{c.title}</h4>
                        <p className="text-xs text-gray-400 mt-1">By {c.created_by_name || 'Unknown'} · {new Date(c.updated_at).toLocaleDateString()}</p>
                      </div>
                      <button className="btn btn-primary text-xs shrink-0 ml-4" onClick={() => handlePublishContent(c.id)}>
                        <Send size={12} /> Publish
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   TEMPLATE PUBLISH PANEL
══════════════════════════════════════════════════════════ */
function TemplatePublishPanel({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [view, setView] = useState<'list' | 'preview'>('list');
  const [templates, setTemplates] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [openTemplate, setOpenTemplate] = useState<Entity | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<'publish' | 'reject' | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);

  const showToastRef2 = useRef(showToast);
  showToastRef2.current = showToast;
  const [refreshKey2, setRefreshKey2] = useState(0);
  const fetchTemplates = () => setRefreshKey2(k => k + 1);

  useEffect(() => {
    setLoading(true);
    fetch('/api/templates?workflow_status=approved_for_publish')
      .then(r => r.json())
      .then((data: Entity[]) => setTemplates(Array.isArray(data) ? data : []))
      .catch(() => showToastRef2.current('Failed to load templates', 'error'))
      .finally(() => setLoading(false));
  }, [refreshKey2]);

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
    setView('preview');
  };

  const handlePublish = async () => {
    if (!openTemplate) return;
    setActionLoading('publish');
    const existingMeta = (openTemplate.metadata_json ?? {}) as Record<string, unknown>;
    const newMeta = {
      ...existingMeta,
      template_workflow_status: 'published',
      template_published_at: new Date().toISOString(),
    };
    const res = await fetch(`/api/entities/${openTemplate.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metadata_json: newMeta }),
    });
    setActionLoading(null);
    if (res.ok) {
      showToast('Template published successfully ✓');
      setView('list');
      fetchTemplates();
    } else {
      showToast('Failed to publish', 'error');
    }
  };

  const handleReject = async () => {
    if (!openTemplate) return;
    setActionLoading('reject');
    const existingMeta = (openTemplate.metadata_json ?? {}) as Record<string, unknown>;
    const newMeta = {
      ...existingMeta,
      template_workflow_status: 'rejected_by_publisher',
      template_rejected_at: new Date().toISOString(),
    };
    const res = await fetch(`/api/entities/${openTemplate.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metadata_json: newMeta }),
    });
    setActionLoading(null);
    setShowRejectModal(false);
    if (res.ok) {
      showToast('Template rejected — SME will need to resubmit');
      setView('list');
      fetchTemplates();
    } else {
      showToast('Failed to reject', 'error');
    }
  };

  const selectedNode = openTemplate && selectedTopicId ? findNode([openTemplate], selectedTopicId) : null;
  const tocNodes = openTemplate ? (openTemplate.children?.length ? openTemplate.children : [openTemplate]) : [];

  /* ── LIST ── */
  if (view === 'list') {
    return (
      <div className="p-8 overflow-y-auto flex-1">
        <div className="max-w-4xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Template Queue</h2>
              <p className="text-sm text-gray-500 mt-0.5">Templates reviewed and approved — ready for publishing</p>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader size={24} className="animate-spin text-primary" /></div>
          ) : templates.length === 0 ? (
            <div className="card p-12 text-center">
              <LayoutTemplate size={40} className="mx-auto text-gray-200 mb-3" />
              <p className="text-gray-500 font-medium">No templates in queue</p>
              <p className="text-sm text-gray-400 mt-1">Templates approved by a reviewer will appear here for publishing.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {templates.map(t => {
                const m = (t.metadata_json ?? {}) as Record<string, unknown>;
                return (
                  <div key={t.id} className="card p-5 hover:border-amber-300 transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-50 text-amber-700 border border-amber-200">Ready to Publish</span>
                        </div>
                        <h3 className="font-semibold text-gray-900 text-base">{t.name}</h3>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                          {!!m.template_reviewed_at && (
                            <span className="flex items-center gap-1">
                              <Clock size={10} /> Reviewed {new Date(m.template_reviewed_at as string).toLocaleDateString()}
                            </span>
                          )}
                          {!!m.template_reviewer_name && <span>By reviewer: {m.template_reviewer_name as string}</span>}
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button className="btn btn-secondary text-xs" onClick={() => handleOpenTemplate(t)}>
                          <Eye size={13} /> Preview
                        </button>
                      </div>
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

  /* ── PREVIEW VIEW ── */
  return (
    <div className="flex flex-1 overflow-hidden">
      {/* TOC */}
      <div className="flex flex-col overflow-hidden shrink-0" style={{ width: 240, borderRight: `1px solid ${BORDER}`, background: '#faf7f7' }}>
        <div className="p-3 border-b" style={{ borderColor: BORDER }}>
          <button onClick={() => { setView('list'); setOpenTemplate(null); }}
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', fontFamily: SERIF }}>
            <ArrowLeft size={13} /> Back to Queue
          </button>
        </div>
        <div className="px-3 py-2.5 border-b" style={{ borderColor: BORDER }}>
          <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: CRIMSON }}>Template</p>
          <p className="text-xs font-semibold text-gray-800 mt-0.5 leading-tight" style={{ fontFamily: SERIF }}>{openTemplate?.name}</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {tocNodes.map(node => (
            <PublisherTocNode key={node.id} node={node} depth={0} selectedId={selectedTopicId} onSelect={id => setSelectedTopicId(id)} />
          ))}
        </div>

        {/* Publish / Reject actions */}
        <div className="p-3 border-t space-y-2" style={{ borderColor: BORDER }}>
          <button
            onClick={handlePublish}
            disabled={!!actionLoading}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold"
            style={{ background: GREEN, color: '#fff', border: 'none', cursor: 'pointer', opacity: actionLoading ? 0.7 : 1 }}>
            {actionLoading === 'publish' ? <Loader size={12} className="animate-spin" /> : <Send size={12} />}
            Publish
          </button>
          <button
            onClick={() => setShowRejectModal(true)}
            disabled={!!actionLoading}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold"
            style={{ background: '#991b1b', color: '#fff', border: 'none', cursor: 'pointer', opacity: actionLoading ? 0.7 : 1 }}>
            {actionLoading === 'reject' ? <Loader size={12} className="animate-spin" /> : <XCircle size={12} />}
            Reject
          </button>
        </div>
      </div>

      {/* Template content preview */}
      <div className="flex-1 overflow-y-auto" style={{ background: ROSE }}>
        <div className="px-6 py-3 border-b flex items-center gap-2" style={{ borderColor: BORDER, background: '#fff' }}>
          <Package size={14} className="text-amber-600" />
          <span className="text-xs font-semibold text-amber-700">Publisher Preview</span>
          <span className="text-xs text-gray-400">· Read-only view before publishing</span>
        </div>
        {!selectedNode ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-400">Select a topic from the sidebar</div>
        ) : (
          <div className="p-6">
            <div className="mb-4 pb-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <p className="text-[10px] uppercase tracking-wider font-bold mb-1 text-gray-400">Topic</p>
              <h2 className="text-xl font-bold" style={{ color: CRIMSON, fontFamily: SERIF }}>{selectedNode.name}</h2>
            </div>
            <TemplateTopicReadOnly node={selectedNode} />
          </div>
        )}
      </div>

      {showRejectModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Template</h3>
              <button onClick={() => setShowRejectModal(false)} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">The template will be sent back. The SME will need to revise and resubmit for review.</p>
              <div className="modal-footer px-0 pb-0">
                <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
                <button className="btn btn-danger" onClick={handleReject} disabled={!!actionLoading}>
                  {actionLoading === 'reject' ? <Loader size={13} className="animate-spin" /> : <XCircle size={13} />} Confirm Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Publisher TOC node ── */
function PublisherTocNode({ node, depth, selectedId, onSelect }: {
  node: Entity; depth: number; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const isSelected = node.id === selectedId;
  const hasChildren = !!(node.children?.length);
  return (
    <div>
      <div className="flex items-center gap-1 cursor-pointer select-none"
        style={{
          paddingLeft: `${8 + depth * 12}px`, paddingTop: 4, paddingBottom: 4, paddingRight: 8,
          background: isSelected ? '#F9F0F0' : 'transparent',
          borderLeft: isSelected ? `3px solid ${CRIMSON}` : '3px solid transparent',
        }}
        onClick={() => onSelect(node.id)}>
        {hasChildren ? (
          <button onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
            style={{ color: CRIMSON, background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        ) : <span style={{ width: 12 }} />}
        <span className="text-[11px] leading-tight truncate ml-1"
          style={{ fontFamily: SERIF, color: isSelected ? CRIMSON : '#444', fontWeight: isSelected ? 600 : 400 }}>
          {node.name}
        </span>
      </div>
      {expanded && hasChildren && node.children!.map(child => (
        <PublisherTocNode key={child.id} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   PUBLISHED CONTENT PANEL (existing content items)
══════════════════════════════════════════════════════════ */
function PublishedContentPanel({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/contents?status=approved')
      .then(r => r.json())
      .then(data => { setContents(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="p-8 overflow-y-auto flex-1">
      <div className="max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Published Content</h2>
            <p className="text-sm text-gray-500 mt-0.5">Approved content available to consumers</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader size={24} className="animate-spin text-primary" /></div>
        ) : contents.length === 0 ? (
          <div className="card p-12 text-center">
            <Send size={40} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-500 font-medium">No published content yet</p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-brand-border">
                <tr>
                  {['Title', 'Author', 'Status', 'Date'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {contents.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[240px] truncate">{c.title}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{c.created_by_name || '—'}</td>
                    <td className="px-4 py-3"><span className={STATUS_BADGE[c.status]}>{c.status}</span></td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{new Date(c.updated_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {c.file_url && (
                        <a href={c.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary text-xs py-1">
                          <Eye size={12} /> View
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   SHARED: READ-ONLY TOPIC CONTENT VIEW
══════════════════════════════════════════════════════════ */
function TemplateTopicReadOnly({ node }: { node: Entity }) {
  const m = (node.metadata_json ?? {}) as Record<string, unknown>;
  const prerequisites = m.prerequisites as string | undefined;
  const procedure = node.overview_content ?? '';
  const deliverables = (m.deliverables as string[] | undefined) ?? [];
  const entryItems = (node.entry_criteria ?? '').split('\n').filter(Boolean);
  const exitItems = (node.exit_criteria ?? '').split('\n').filter(Boolean);
  const raciRows = (m.raci_rows as { role: string; responsibility: string; type: string; notes: string }[] | undefined) ?? [];
  const leftAdditional = m.left_additional_info as string | undefined;
  const status = m.status as string | undefined;
  const phase = m.phase as string | undefined;
  const owner = m.owner as string | undefined;
  const version = m.version as string | undefined;
  const tags = (m.tags as string[] | undefined) ?? [];
  const otherRefs = (node.references_json ?? []) as { label: string; url: string }[];
  const templateLinks = (m.template_links as { label: string; url: string }[] | undefined) ?? [];
  const sideAdditional = m.side_additional_info as string | undefined;
  const learningLinks = (node.additional_links_json ?? []) as { label: string; url: string }[];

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
                <span className="mt-0.5 shrink-0 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold text-white" style={{ background: CRIMSON }}>{i + 1}</span>
                <span className="text-gray-700">{d}</span>
              </li>
            ))}
          </ul>
        )}
        {(entryItems.length > 0 || exitItems.length > 0) && (
          <div className="rounded-lg overflow-hidden mb-3" style={{ border: `1px solid ${BORDER}` }}>
            <div className="grid grid-cols-2">
              <div className="px-4 py-2" style={{ background: CRIMSON }}><span className="text-[11px] font-bold uppercase tracking-wider text-white">Entry Criteria</span></div>
              <div className="px-4 py-2" style={{ background: GREEN }}><span className="text-[11px] font-bold uppercase tracking-wider text-white">Exit Criteria</span></div>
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
              <thead><tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                {['Role', 'Responsibility', 'Type', 'Notes'].map(h => (
                  <th key={h} className="text-left py-1.5 pr-3 font-semibold" style={{ color: CRIMSON }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {raciRows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                    <td className="py-1.5 pr-3 text-gray-700">{row.role}</td>
                    <td className="py-1.5 pr-3 text-gray-700">{row.responsibility}</td>
                    <td className="py-1.5 pr-3">{row.type && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style={{ background: CRIMSON }}>{row.type}</span>}</td>
                    <td className="py-1.5 text-gray-600">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {leftAdditional && sCard('Additional Information', <p className="text-gray-700 whitespace-pre-wrap text-xs">{leftAdditional}</p>)}
      </div>

      <div style={{ width: 180 }}>
        {(status || phase || owner || version || tags.length > 0) && sCard('Metadata',
          <div className="space-y-2">
            {[{ l: 'Status', v: status }, { l: 'Phase', v: phase }, { l: 'Owner', v: owner }, { l: 'Version', v: version }].filter(x => x.v).map(({ l, v }) => (
              <div key={l}><p className="text-[10px] font-bold uppercase" style={{ color: CRIMSON }}>{l}</p><p className="text-gray-700 text-xs mt-0.5">{v}</p></div>
            ))}
            {tags.length > 0 && <div>
              <p className="text-[10px] font-bold uppercase mb-1" style={{ color: CRIMSON }}>Tags</p>
              <div className="flex flex-wrap gap-1">{tags.map((tag, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded text-[10px]" style={{ background: ROSE, color: CRIMSON, border: `1px solid ${BORDER}` }}>{tag}</span>
              ))}</div>
            </div>}
          </div>
        )}
        {otherRefs.length > 0 && sCard('References',
          <ul className="space-y-1">{otherRefs.map((ref, i) => (
            <li key={i}><a href={ref.url} target="_blank" rel="noopener noreferrer" className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
              <ArrowUpRight size={10} className="mt-0.5 shrink-0" />{ref.label || ref.url}
            </a></li>
          ))}</ul>
        )}
        {templateLinks.length > 0 && sCard('Templates',
          <ul className="space-y-1">{templateLinks.map((link, i) => (
            <li key={i}><a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
              <ArrowUpRight size={10} className="mt-0.5 shrink-0" />{link.label || link.url}
            </a></li>
          ))}</ul>
        )}
        {sideAdditional && sCard('Additional Info', <p className="text-gray-700 text-xs whitespace-pre-wrap">{sideAdditional}</p>)}
        {learningLinks.length > 0 && sCard('Learning Links',
          <ul className="space-y-1">{learningLinks.map((link, i) => (
            <li key={i}><a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
              <ArrowUpRight size={10} className="mt-0.5 shrink-0" />{link.label || link.url}
            </a></li>
          ))}</ul>
        )}
      </div>
    </div>
  );
}
