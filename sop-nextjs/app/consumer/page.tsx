'use client';
import { useState, useEffect, useRef } from 'react';
import {
  BookOpen, Search, FileText, Loader, ExternalLink,
  Library, GraduationCap, Clock, ChevronRight, Star,
  LayoutTemplate, ArrowLeft, ChevronDown, ArrowUpRight,
} from 'lucide-react';
import RoadmapWorkspace from '@/components/shared/RoadmapWorkspace';
import { useToast, Toast } from '@/components/shared/Toast';
import type { Content, Entity } from '@/types';

type Tab = 'browse' | 'templates' | 'roadmap';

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

export default function ConsumerPage() {
  const [activeTab, setActiveTab] = useState<Tab>('browse');
  const { toast, showToast, hideToast } = useToast();

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="bg-white border-b border-brand-border px-6">
        <div className="flex gap-1">
          {([
            { key: 'browse', icon: Library, label: 'Browse Content' },
            { key: 'templates', icon: LayoutTemplate, label: 'Published Templates' },
            { key: 'roadmap', icon: BookOpen, label: 'Roadmap & SOPs' },
          ] as { key: Tab; icon: React.ElementType; label: string }[]).map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors ${activeTab === key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'browse' && <ContentBrowser showToast={showToast} />}
        {activeTab === 'templates' && <PublishedTemplatesPanel showToast={showToast} />}
        {activeTab === 'roadmap' && (
          <div className="flex-1 overflow-hidden">
            <div className="bg-teal-50 border-b border-teal-100 px-6 py-2.5 flex items-center gap-2">
              <GraduationCap size={13} className="text-teal-600" />
              <span className="text-xs font-semibold text-teal-700">Consumer View</span>
              <span className="text-xs text-gray-500">· Explore the complete methodology roadmap and standard operating procedures.</span>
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
   CONTENT BROWSER (unchanged)
══════════════════════════════════════════════════════════ */
function ContentBrowser({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/contents?status=approved')
      .then(r => r.json())
      .then(data => { setContents(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = contents.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.entity_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 overflow-y-auto flex-1">
      <div className="max-w-4xl">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Library size={22} className="text-primary" /> Content Library
          </h2>
          <p className="text-sm text-gray-500 mt-1">Browse approved SOPs, guides, and methodology content</p>
        </div>

        <div className="relative mb-6">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" className="form-input pl-10 py-2.5"
            placeholder="Search content by title, description, or topic..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Available Content', count: contents.length, icon: FileText, color: 'text-primary bg-primary-light border-primary/20' },
            { label: 'Topics Covered', count: new Set(contents.map(c => c.entity_name).filter(Boolean)).size, icon: BookOpen, color: 'text-blue-600 bg-blue-50 border-blue-200' },
            { label: 'Recently Updated', count: contents.filter(c => { const d = new Date(c.updated_at); const now = new Date(); return (now.getTime() - d.getTime()) < 7 * 24 * 60 * 60 * 1000; }).length, icon: Clock, color: 'text-green-600 bg-green-50 border-green-200' },
          ].map(s => (
            <div key={s.label} className={`card p-4 border ${s.color}`}>
              <div className="flex items-center gap-2 mb-2">
                <s.icon size={16} className={s.color.split(' ')[0]} />
                <span className="text-xs font-medium text-gray-500">{s.label}</span>
              </div>
              <div className={`text-2xl font-bold ${s.color.split(' ')[0]}`}>{s.count}</div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader size={28} className="animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <GraduationCap size={40} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-500 font-medium">
              {search ? 'No matching content found' : 'No content available yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(c => (
              <div key={c.id} className="card p-5 hover:border-gray-300 hover:shadow-md transition-all group cursor-pointer">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className={STATUS_BADGE[c.status]}>{c.status}</span>
                      {c.entity_name && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{c.entity_name}</span>}
                    </div>
                    <h3 className="font-semibold text-gray-900 text-base group-hover:text-primary transition-colors">{c.title}</h3>
                    {c.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{c.description}</p>}
                    <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <Star size={11} className="text-amber-400" />
                        By <span className="font-medium text-gray-600">{c.created_by_name || 'Unknown'}</span>
                      </span>
                      {c.file_name && (
                        <a href={c.file_url!} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-primary hover:underline" onClick={e => e.stopPropagation()}>
                          <ExternalLink size={11} />{c.file_name}
                        </a>
                      )}
                      <span className="flex items-center gap-1"><Clock size={10} />{new Date(c.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-300 group-hover:text-primary transition-colors shrink-0 mt-1" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   PUBLISHED TEMPLATES PANEL — read-only structured view
══════════════════════════════════════════════════════════ */
function PublishedTemplatesPanel({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [view, setView] = useState<'list' | 'read'>('list');
  const [templates, setTemplates] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [openTemplate, setOpenTemplate] = useState<Entity | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  useEffect(() => {
    setLoading(true);
    fetch('/api/templates?workflow_status=published')
      .then(r => r.json())
      .then((data: Entity[]) => setTemplates(Array.isArray(data) ? data : []))
      .catch(() => showToastRef.current('Failed to load templates', 'error'))
      .finally(() => setLoading(false));
  }, []); // runs once on mount — published templates are stable

  const findNode = (nodes: Entity[], id: string): Entity | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children?.length) { const f = findNode(n.children, id); if (f) return f; }
    }
    return null;
  };

  const countTopics = (nodes: Entity[]): number =>
    nodes.reduce((acc, n) => acc + 1 + countTopics(n.children ?? []), 0);

  const handleOpenTemplate = (t: Entity) => {
    const topic = t.children?.length ? t.children[0] : t;
    setOpenTemplate(t);
    setSelectedTopicId(topic.id);
    setView('read');
  };

  const filtered = templates.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  const selectedNode = openTemplate && selectedTopicId ? findNode([openTemplate], selectedTopicId) : null;
  const tocNodes = openTemplate ? (openTemplate.children?.length ? openTemplate.children : [openTemplate]) : [];

  /* ── LIST ── */
  if (view === 'list') {
    return (
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-4xl">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <LayoutTemplate size={22} className="text-primary" /> Published Templates
            </h2>
            <p className="text-sm text-gray-500 mt-1">Browse published SOP templates — read-only view</p>
          </div>

          <div className="relative mb-6">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" className="form-input pl-10 py-2.5"
              placeholder="Search templates..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            {[
              { label: 'Published Templates', count: templates.length, icon: LayoutTemplate, color: 'text-primary bg-primary-light border-primary/20' },
              { label: 'Recently Published', count: templates.filter(t => { const m = (t.metadata_json ?? {}) as Record<string, unknown>; const d = m.template_published_at as string | undefined; if (!d) return false; return (new Date().getTime() - new Date(d).getTime()) < 30 * 24 * 60 * 60 * 1000; }).length, icon: Clock, color: 'text-green-600 bg-green-50 border-green-200' },
            ].map(s => (
              <div key={s.label} className={`card p-4 border ${s.color}`}>
                <div className="flex items-center gap-2 mb-2">
                  <s.icon size={16} className={s.color.split(' ')[0]} />
                  <span className="text-xs font-medium text-gray-500">{s.label}</span>
                </div>
                <div className={`text-2xl font-bold ${s.color.split(' ')[0]}`}>{s.count}</div>
              </div>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><Loader size={28} className="animate-spin text-primary" /></div>
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <LayoutTemplate size={40} className="mx-auto text-gray-200 mb-3" />
              <p className="text-gray-500 font-medium">
                {search ? 'No matching templates found' : 'No published templates yet'}
              </p>
              <p className="text-sm text-gray-400 mt-1">
                {search ? 'Try adjusting your search' : 'Templates will appear here once published'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(t => {
                const topicCount = countTopics(t.children ?? []);
                const m = (t.metadata_json ?? {}) as Record<string, unknown>;
                const publishedAt = m.template_published_at as string | undefined;
                return (
                  <div key={t.id}
                    className="card p-5 hover:border-gray-300 hover:shadow-md transition-all group cursor-pointer"
                    onClick={() => handleOpenTemplate(t)}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-green-50 text-green-700 border border-green-200">Published</span>
                          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Read-only</span>
                        </div>
                        <h3 className="font-semibold text-gray-900 text-base group-hover:text-primary transition-colors" style={{ fontFamily: SERIF }}>{t.name}</h3>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                          {topicCount > 0 && (
                            <span className="flex items-center gap-1">
                              <BookOpen size={11} /> {topicCount} topic{topicCount !== 1 ? 's' : ''}
                            </span>
                          )}
                          {publishedAt && <span className="flex items-center gap-1"><Clock size={10} />Published {new Date(publishedAt).toLocaleDateString()}</span>}
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-gray-300 group-hover:text-primary transition-colors shrink-0 mt-1" />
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

  /* ── READ VIEW ── */
  return (
    <div className="flex flex-1 overflow-hidden">
      {/* TOC */}
      <div className="flex flex-col overflow-hidden shrink-0" style={{ width: 240, borderRight: `1px solid ${BORDER}`, background: '#faf7f7' }}>
        <div className="p-3 border-b" style={{ borderColor: BORDER }}>
          <button onClick={() => { setView('list'); setOpenTemplate(null); setSelectedTopicId(null); }}
            className="flex items-center gap-1.5 text-xs font-medium"
            style={{ color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', fontFamily: SERIF }}>
            <ArrowLeft size={13} /> Back to Templates
          </button>
        </div>
        <div className="px-3 py-2.5 border-b" style={{ borderColor: BORDER }}>
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-green-100 text-green-700">Published</span>
            <span className="text-[9px] text-gray-400">Read-only</span>
          </div>
          <p className="text-xs font-semibold text-gray-800 leading-tight" style={{ fontFamily: SERIF }}>{openTemplate?.name}</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {tocNodes.map(node => (
            <ConsumerTocNode key={node.id} node={node} depth={0} selectedId={selectedTopicId} onSelect={id => setSelectedTopicId(id)} />
          ))}
        </div>
      </div>

      {/* Content (read-only) */}
      <div className="flex-1 overflow-y-auto" style={{ background: ROSE }}>
        <div className="px-6 py-2.5 border-b flex items-center gap-2" style={{ borderColor: BORDER, background: '#fff' }}>
          <GraduationCap size={13} className="text-teal-600" />
          <span className="text-xs font-semibold text-teal-700">Consumer View</span>
          <span className="text-xs text-gray-400">· This template is read-only</span>
        </div>
        {!selectedNode ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-400">Select a topic from the sidebar</div>
        ) : (
          <div className="p-6">
            <div className="mb-5 pb-4" style={{ borderBottom: `1px solid ${BORDER}` }}>
              <p className="text-[10px] uppercase tracking-wider font-bold mb-1 text-gray-400">
                {selectedNode.entity_type === 'task' ? 'Task' : 'Topic'}
              </p>
              <h2 className="text-xl font-bold" style={{ color: CRIMSON, fontFamily: SERIF }}>{selectedNode.name}</h2>
            </div>
            <ConsumerTopicView node={selectedNode} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Consumer TOC node ── */
function ConsumerTocNode({ node, depth, selectedId, onSelect }: {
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
        <ConsumerTocNode key={child.id} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}

/* ── Read-only topic view for consumer ── */
function ConsumerTopicView({ node }: { node: Entity }) {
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
    <div className="rounded-lg overflow-hidden mb-4" style={{ border: `1px solid ${BORDER}` }}>
      <div className="px-4 py-2.5" style={{ background: headerBg }}>
        <span className="text-[11px] font-bold uppercase tracking-wider text-white">{title}</span>
      </div>
      <div className="p-4" style={{ background: '#fff', fontFamily: SERIF, fontSize: '12.5px' }}>{content}</div>
    </div>
  );
  const empty = (t: string) => <p className="text-gray-400 italic text-xs">{t}</p>;

  return (
    <div className="flex gap-5">
      <div className="flex-1 min-w-0">
        {sCard('Content',
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide mb-1.5" style={{ color: CRIMSON }}>Prerequisites</p>
              {prerequisites ? <p className="text-gray-700 whitespace-pre-wrap">{prerequisites}</p> : empty('No prerequisites specified')}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide mb-1.5" style={{ color: CRIMSON }}>Procedure / Steps</p>
              {procedure ? <p className="text-gray-700 whitespace-pre-wrap">{procedure}</p> : empty('No procedure specified')}
            </div>
          </div>
        )}

        {deliverables.length > 0 && sCard('Deliverables',
          <ul className="space-y-1.5">
            {deliverables.map((d, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1 shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white" style={{ background: CRIMSON }}>{i + 1}</span>
                <span className="text-gray-700">{d}</span>
              </li>
            ))}
          </ul>
        )}

        {(entryItems.length > 0 || exitItems.length > 0) && (
          <div className="rounded-lg overflow-hidden mb-4" style={{ border: `1px solid ${BORDER}` }}>
            <div className="grid grid-cols-2">
              <div className="px-4 py-2.5" style={{ background: CRIMSON }}><span className="text-[11px] font-bold uppercase tracking-wider text-white">Entry Criteria</span></div>
              <div className="px-4 py-2.5" style={{ background: GREEN }}><span className="text-[11px] font-bold uppercase tracking-wider text-white">Exit Criteria</span></div>
            </div>
            <div className="grid grid-cols-2 gap-4 p-4" style={{ background: '#fff', fontFamily: SERIF, fontSize: '12.5px' }}>
              <ul className="space-y-1">
                {entryItems.length > 0 ? entryItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-gray-700">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CRIMSON }} />{item}
                  </li>
                )) : empty('None')}
              </ul>
              <ul className="space-y-1">
                {exitItems.length > 0 ? exitItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-gray-700">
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

        {leftAdditional && sCard('Additional Information', <p className="text-gray-700 whitespace-pre-wrap">{leftAdditional}</p>)}
      </div>

      <div className="shrink-0" style={{ width: 200 }}>
        {(status || phase || owner || version || tags.length > 0) && sCard('Metadata',
          <div className="space-y-2.5">
            {status && <div><p className="text-[10px] font-bold uppercase" style={{ color: CRIMSON }}>Status</p><p className="text-gray-700 text-xs mt-0.5">{status}</p></div>}
            {phase && <div><p className="text-[10px] font-bold uppercase" style={{ color: CRIMSON }}>Phase</p><p className="text-gray-700 text-xs mt-0.5">{phase}</p></div>}
            {owner && <div><p className="text-[10px] font-bold uppercase" style={{ color: CRIMSON }}>Owner</p><p className="text-gray-700 text-xs mt-0.5">{owner}</p></div>}
            {version && <div><p className="text-[10px] font-bold uppercase" style={{ color: CRIMSON }}>Version</p><p className="text-gray-700 text-xs mt-0.5">{version}</p></div>}
            {tags.length > 0 && <div>
              <p className="text-[10px] font-bold uppercase mb-1.5" style={{ color: CRIMSON }}>Tags</p>
              <div className="flex flex-wrap gap-1">{tags.map((tag, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded text-[10px]" style={{ background: ROSE, color: CRIMSON, border: `1px solid ${BORDER}` }}>{tag}</span>
              ))}</div>
            </div>}
          </div>
        )}
        {otherRefs.length > 0 && sCard('References',
          <ul className="space-y-1.5">{otherRefs.map((ref, i) => (
            <li key={i}><a href={ref.url} target="_blank" rel="noopener noreferrer"
              className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
              <ExternalLink size={10} className="mt-0.5 shrink-0" />{ref.label || ref.url}
            </a></li>
          ))}</ul>
        )}
        {templateLinks.length > 0 && sCard('Templates',
          <ul className="space-y-1.5">{templateLinks.map((link, i) => (
            <li key={i}><a href={link.url} target="_blank" rel="noopener noreferrer"
              className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
              <ArrowUpRight size={10} className="mt-0.5 shrink-0" />{link.label || link.url}
            </a></li>
          ))}</ul>
        )}
        {sideAdditional && sCard('Additional Info', <p className="text-gray-700 text-xs whitespace-pre-wrap">{sideAdditional}</p>)}
        {learningLinks.length > 0 && sCard('Learning Links',
          <ul className="space-y-1.5">{learningLinks.map((link, i) => (
            <li key={i}><a href={link.url} target="_blank" rel="noopener noreferrer"
              className="text-xs flex items-start gap-1 hover:underline" style={{ color: CRIMSON }}>
              <ExternalLink size={10} className="mt-0.5 shrink-0" />{link.label || link.url}
            </a></li>
          ))}</ul>
        )}
      </div>
    </div>
  );
}
