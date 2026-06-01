'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft, Plus, Trash2, ChevronRight, ChevronDown,
  Loader, LayoutTemplate, BookOpen, FileText, MoveUp, MoveDown,
  Save, CheckCircle, Clock, X, Users, Package, Info,
  ExternalLink, Tag, Link2, LogIn, LogOut, Flag,
} from 'lucide-react';
import type { Entity, ReferenceLink, AdditionalLink } from '@/types';
import { useToast, Toast } from '@/components/shared/Toast';

/* ─────────────────────────────────────────────────────────────
   Types
   ───────────────────────────────────────────────────────────── */
interface TNode {
  id: string;
  name: string;
  entity_type: 'entity' | 'task';
  parent_id: string | null;
  overview_content: string | null;
  entry_criteria: string | null;
  exit_criteria: string | null;
  metadata_json: Record<string, unknown> | null;
  references_json: ReferenceLink[] | null;
  additional_links_json: AdditionalLink[] | null;
  order_index: number;
  children: TNode[];
}

interface RaciRow {
  role: string;
  responsibility: string;
  type: '' | 'R' | 'A' | 'C' | 'I';
  notes: string;
}

interface LinkRow { label: string; url: string; }

type ViewMode = 'list' | 'editor';

/* ─────────────────────────────────────────────────────────────
   Style tokens
   ───────────────────────────────────────────────────────────── */
const CRIMSON = '#8B1A1A';
const GREEN   = '#27503A';
const BORDER  = '#ddc8c8';
const ROSE    = '#F9F0F0';
const SERIF   = 'Georgia, serif';

const cardHdr = (bg = CRIMSON): React.CSSProperties => ({
  background: bg, color: '#fff',
  fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
  textTransform: 'uppercase' as const,
  padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 6,
});

const cardBody: React.CSSProperties = { background: '#fff', padding: 12 };
const cardWrap: React.CSSProperties = { border: `1px solid ${BORDER}`, borderRadius: 8, overflow: 'hidden' };

const inputBase: React.CSSProperties = {
  fontFamily: SERIF, fontSize: 12.5, width: '100%',
  padding: '5px 8px', border: `1px solid ${BORDER}`, borderRadius: 5,
  outline: 'none', background: '#fff', color: '#2c1a1a', boxSizing: 'border-box',
};

/* ─────────────────────────────────────────────────────────────
   Focus-aware micro-components (defined outside — no re-render churn)
   ───────────────────────────────────────────────────────────── */
function FInput({ style, ...p }: React.InputHTMLAttributes<HTMLInputElement>) {
  const [on, setOn] = useState(false);
  return (
    <input
      {...p}
      onFocus={e => { setOn(true); p.onFocus?.(e); }}
      onBlur={e => { setOn(false); p.onBlur?.(e); }}
      style={{ ...inputBase, ...style, boxShadow: on ? `0 0 0 2px ${CRIMSON}33` : undefined }}
    />
  );
}

function FTextarea({ style, rows = 4, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { rows?: number }) {
  const [on, setOn] = useState(false);
  return (
    <textarea
      {...p}
      rows={rows}
      onFocus={e => { setOn(true); p.onFocus?.(e); }}
      onBlur={e => { setOn(false); p.onBlur?.(e); }}
      style={{ ...inputBase, resize: 'vertical', minHeight: rows * 22, ...style, boxShadow: on ? `0 0 0 2px ${CRIMSON}33` : undefined }}
    />
  );
}

function FSelect({ style, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const [on, setOn] = useState(false);
  return (
    <select
      {...p}
      onFocus={e => { setOn(true); p.onFocus?.(e); }}
      onBlur={e => { setOn(false); p.onBlur?.(e); }}
      style={{ ...inputBase, height: 28, ...style, boxShadow: on ? `0 0 0 2px ${CRIMSON}33` : undefined }}
    >
      {children}
    </select>
  );
}

/* ─────────────────────────────────────────────────────────────
   Helpers
   ───────────────────────────────────────────────────────────── */
function flattenTree(nodes: TNode[]): TNode[] {
  const out: TNode[] = [];
  const walk = (list: TNode[]) => { for (const n of list) { out.push(n); walk(n.children); } };
  walk(nodes);
  return out;
}

// API returns an already-nested tree — convert to TNode[] preserving hierarchy.
function entitiesToTNodes(entities: Entity[]): TNode[] {
  const convert = (e: Entity): TNode => ({
    id: e.id, name: e.name, entity_type: e.entity_type,
    parent_id: e.parent_id,
    overview_content: e.overview_content ?? null,
    entry_criteria: e.entry_criteria ?? null,
    exit_criteria: e.exit_criteria ?? null,
    metadata_json: (e.metadata_json as Record<string, unknown>) ?? null,
    references_json: e.references_json ?? null,
    additional_links_json: e.additional_links_json ?? null,
    order_index: e.order_index,
    children: (e.children ?? []).map(convert),
  });
  return entities.map(convert);
}

function countTopics(node: TNode): number {
  let c = 0;
  const walk = (n: TNode) => { c++; n.children.forEach(walk); };
  walk(node);
  return c - 1;
}

function depthOf(id: string, nodes: TNode[], d = 0): number {
  for (const n of nodes) {
    if (n.id === id) return d;
    const sub = depthOf(id, n.children, d + 1);
    if (sub >= 0) return sub;
  }
  return -1;
}

/* ─────────────────────────────────────────────────────────────
   Shared dynamic-row renderer used in the right sidebar
   ───────────────────────────────────────────────────────────── */
function LinkRowList({
  rows, setRows, addLabel,
}: {
  rows: LinkRow[];
  setRows: React.Dispatch<React.SetStateAction<LinkRow[]>>;
  addLabel: string;
}) {
  return (
    <div style={cardBody}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: 6, background: ROSE, borderRadius: 5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <FInput
                value={r.label}
                onChange={e => setRows(p => p.map((x, j) => j === i ? { ...x, label: e.target.value } : x))}
                style={{ flex: 1 }}
              />
              <button
                onClick={() => setRows(p => p.filter((_, j) => j !== i))}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: 2, flexShrink: 0 }}
              >
                <X size={12} />
              </button>
            </div>
            <FInput
              value={r.url}
              onChange={e => setRows(p => p.map((x, j) => j === i ? { ...x, url: e.target.value } : x))}
            />
          </div>
        ))}
      </div>
      <button
        onClick={() => setRows(p => [...p, { label: '', url: '' }])}
        style={{ marginTop: rows.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}
      >
        <Plus size={12} /> {addLabel}
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Main Component
   ───────────────────────────────────────────────────────────── */
export default function TemplateBuilder() {
  const { toast, showToast, hideToast } = useToast();
  const toastRef = useRef(showToast);
  toastRef.current = showToast;

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<TNode[]>([]);

  const [rootId, setRootId]   = useState<string | null>(null);
  const rootIdRef              = useRef<string | null>(null);
  const [tree, setTree]        = useState<TNode[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  const [saving, setSaving]             = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [lastSaved, setLastSaved]       = useState<Date | null>(null);
  const [titleFocused, setTitleFocused] = useState(false);
  const [finishing, setFinishing]       = useState(false);

  /* ── Left column ── */
  const [fName,           setFName]           = useState('');
  const [fPrerequisites,  setFPrerequisites]  = useState('');
  const [fProcedure,      setFProcedure]      = useState('');
  const [fDeliverables,   setFDeliverables]   = useState<string[]>([]);
  const [fEntryItems,     setFEntryItems]     = useState<string[]>([]);
  const [fExitItems,      setFExitItems]      = useState<string[]>([]);
  const [fRaci,           setFRaci]           = useState<RaciRow[]>([]);
  const [fLeftAdditional, setFLeftAdditional] = useState('');

  /* ── Right sidebar ── */
  const [fStatus,          setFStatus]          = useState('');
  const [fPhase,           setFPhase]           = useState('');
  const [fOwner,           setFOwner]           = useState('');
  const [fVersion,         setFVersion]         = useState('');
  const [fTags,            setFTags]            = useState<string[]>([]);
  const [fTagInput,        setFTagInput]        = useState('');
  const [fOtherRefs,       setFOtherRefs]       = useState<LinkRow[]>([]);
  const [fTemplateLinks,   setFTemplateLinks]   = useState<LinkRow[]>([]);
  const [fSideAdditional,  setFSideAdditional]  = useState('');
  const [fLearningLinks,   setFLearningLinks]   = useState<LinkRow[]>([]);

  const prevSelectedIdRef = useRef<string | null>(null);
  const quickInputRef     = useRef<HTMLInputElement>(null);
  const saveTimerRef      = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { rootIdRef.current = rootId; }, [rootId]);

  /* ───────────────── Form loader ───────────────── */
  const loadFormFromNode = useCallback((node: TNode) => {
    const m = (node.metadata_json ?? {}) as Record<string, unknown>;
    setFName(node.name);
    setFPrerequisites((m.prerequisites as string) ?? '');
    setFProcedure(node.overview_content ?? '');
    setFDeliverables((m.deliverables as string[]) ?? []);
    setFEntryItems((node.entry_criteria ?? '').split('\n').filter(Boolean));
    setFExitItems((node.exit_criteria ?? '').split('\n').filter(Boolean));
    setFRaci((m.raci_rows as RaciRow[]) ?? []);
    setFLeftAdditional((m.left_additional_info as string) ?? '');
    setFStatus((m.status as string) ?? '');
    setFPhase((m.phase as string) ?? '');
    setFOwner((m.owner as string) ?? '');
    setFVersion((m.version as string) ?? '');
    setFTags((m.tags as string[]) ?? []);
    setFTagInput('');
    setFOtherRefs((node.references_json as LinkRow[]) ?? []);
    setFTemplateLinks((m.template_links as LinkRow[]) ?? []);
    setFSideAdditional((m.side_additional_info as string) ?? '');
    setFLearningLinks((node.additional_links_json as LinkRow[]) ?? []);
  }, []);

  /* ───────────────── Data fetching ───────────────── */
  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/entities?t=${Date.now()}`);
      const data: Entity[] = await res.json();
      setTemplates(entitiesToTNodes(data));
    } catch {
      toastRef.current('Failed to load templates', 'error');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchTree = useCallback(async (id: string, silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch(`/api/entities?t=${Date.now()}`);
      const data: Entity[] = await res.json();
      const full = entitiesToTNodes(data);
      const root = full.find(t => t.id === id);
      if (root) {
        setTree([root]);
        setExpandedNodes(prev => ({ ...prev, [id]: true }));
      }
    } catch {
      toastRef.current('Failed to load template', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  useEffect(() => {
    if (selectedId === prevSelectedIdRef.current) return;
    prevSelectedIdRef.current = selectedId;
    if (!selectedId || !tree.length) return;
    const node = flattenTree(tree).find(n => n.id === selectedId);
    if (!node) return;
    loadFormFromNode(node);
  }, [selectedId, tree, loadFormFromNode]);

  /* ───────────────── API helpers ───────────────── */
  const saveNode = useCallback(async (id: string, payload: Record<string, unknown>, silent = false) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/entities/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Save failed');
      setLastSaved(new Date());
      const rid = rootIdRef.current;
      if (rid && !silent) await fetchTree(rid, true);
    } catch {
      toastRef.current('Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }, [fetchTree]); // eslint-disable-line react-hooks/exhaustive-deps

  const debounceSave = useCallback((id: string, payload: Record<string, unknown>) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveNode(id, payload, true), 1000);
  }, [saveNode]);

  /* ───────────────── CRUD handlers ───────────────── */
  const handleCreateTemplate = async () => {
    try {
      const res = await fetch('/api/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Untitled Template', entity_type: 'entity', parent_id: null, folder_id: null, has_overview: true, overview_content: '', created_by: 'admin' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toastRef.current('Template created!');
      setRootId(data.id); rootIdRef.current = data.id;
      setSelectedId(data.id); prevSelectedIdRef.current = null;
      await fetchTree(data.id, true);
      setViewMode('editor');
    } catch (err: unknown) { toastRef.current((err as Error).message, 'error'); }
  };

  const handleOpenTemplate = async (id: string) => {
    setRootId(id); rootIdRef.current = id;
    setSelectedId(id); prevSelectedIdRef.current = null;
    await fetchTree(id, false);
    setViewMode('editor');
  };

  const handleAddTopic = useCallback(async (parentId: string, name = 'New Topic') => {
    try {
      const res = await fetch('/api/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, entity_type: 'entity', parent_id: parentId, folder_id: null, has_overview: true, overview_content: '', created_by: 'admin' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setExpandedNodes(prev => ({ ...prev, [parentId]: true }));
      const rid = rootIdRef.current;
      if (rid) await fetchTree(rid, true);
      prevSelectedIdRef.current = null;
      setSelectedId(data.id);
    } catch (err: unknown) { toastRef.current((err as Error).message, 'error'); }
  }, [fetchTree]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = useCallback(async (id: string) => {
    const isRoot = id === rootIdRef.current;
    if (!confirm(isRoot ? 'Delete this entire template?' : 'Delete this topic and all sub-topics?')) return;
    try {
      await fetch(`/api/entities/${id}`, { method: 'DELETE' });
      toastRef.current('Deleted');
      if (isRoot) {
        setViewMode('list'); setRootId(null); rootIdRef.current = null;
        setSelectedId(null); prevSelectedIdRef.current = null;
        await fetchTemplates();
      } else {
        setSelectedId(prev => (prev === id ? rootIdRef.current : prev));
        const rid = rootIdRef.current;
        if (rid) await fetchTree(rid, true);
      }
    } catch { toastRef.current('Delete failed', 'error'); }
  }, [fetchTree, fetchTemplates]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleReorder = useCallback(async (id: string, dir: 'up' | 'down') => {
    const all = flattenTree(tree);
    const node = all.find(n => n.id === id);
    if (!node) return;
    const siblings = node.parent_id ? (all.find(n => n.id === node.parent_id)?.children ?? []) : tree;
    const idx = siblings.findIndex(s => s.id === id);
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= siblings.length) return;
    const other = siblings[swapIdx];
    try {
      await Promise.all([
        fetch(`/api/entities/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_index: other.order_index }) }),
        fetch(`/api/entities/${other.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_index: node.order_index }) }),
      ]);
      const rid = rootIdRef.current;
      if (rid) await fetchTree(rid, true);
    } catch { toastRef.current('Reorder failed', 'error'); }
  }, [tree, fetchTree]);

  const handleSaveAll = async () => {
    if (!selectedId) return;
    await saveNode(selectedId, {
      name: fName.trim() || 'Untitled',
      overview_content: fProcedure,
      entry_criteria: fEntryItems.filter(Boolean).join('\n'),
      exit_criteria: fExitItems.filter(Boolean).join('\n'),
      metadata_json: {
        prerequisites: fPrerequisites,
        deliverables: fDeliverables,
        raci_rows: fRaci,
        left_additional_info: fLeftAdditional,
        status: fStatus, phase: fPhase, owner: fOwner, version: fVersion,
        tags: fTags, template_links: fTemplateLinks,
        side_additional_info: fSideAdditional,
      },
      references_json: fOtherRefs,
      additional_links_json: fLearningLinks,
      has_overview: true,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleReset = () => {
    if (!selectedId || !tree.length) return;
    const node = flattenTree(tree).find(n => n.id === selectedId);
    if (node) loadFormFromNode(node);
  };

  const handleFinishTemplate = async () => {
    if (!rootId) return;
    setFinishing(true);
  };

  const handleConfirmFinish = async () => {
    setFinishing(false);
    if (rootId && tree.length > 0) {
      const existingMeta = (tree[0].metadata_json ?? {}) as Record<string, unknown>;
      await fetch(`/api/entities/${rootId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metadata_json: { ...existingMeta, is_published: true } }),
      }).catch(() => null);
    }
    toastRef.current('Template published — now visible to SMEs!');
    setViewMode('list');
    setRootId(null); rootIdRef.current = null;
    setSelectedId(null); prevSelectedIdRef.current = null;
    await fetchTemplates();
  };

  /* ───────────────── Derived ───────────────── */
  const getBreadcrumbs = (id: string) => {
    const all = flattenTree(tree);
    const path: { id: string; name: string }[] = [];
    let cur = all.find(n => n.id === id);
    while (cur) {
      path.unshift({ id: cur.id, name: cur.name });
      cur = cur.parent_id ? all.find(n => n.id === cur!.parent_id) : undefined;
    }
    return path;
  };

  const selectedNode = selectedId ? flattenTree(tree).find(n => n.id === selectedId) ?? null : null;
  const depth = selectedId ? depthOf(selectedId, tree) : 0;

  /* ───────────────── TOC tree renderer ───────────────── */
  const renderTree = (nodes: TNode[], d = 0): React.ReactNode =>
    nodes.map((node, idx) => {
      const isExpanded = !!expandedNodes[node.id];
      const hasChildren = node.children.length > 0;
      const isActive = selectedId === node.id;
      const isRoot = d === 0;
      return (
        <div key={node.id}>
          <div
            className={`flex items-center gap-1 py-1.5 rounded-md cursor-pointer group transition-all select-none ${isActive ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100 text-gray-700'}`}
            style={{ paddingLeft: `${8 + d * 14}px`, paddingRight: 6 }}
            onClick={() => setSelectedId(node.id)}
          >
            <button
              className="w-4 h-4 shrink-0 flex items-center justify-center rounded hover:bg-gray-200"
              style={{ visibility: hasChildren ? 'visible' : 'hidden' }}
              onClick={e => { e.stopPropagation(); setExpandedNodes(p => ({ ...p, [node.id]: !p[node.id] })); }}
            >
              {isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
            </button>
            {isRoot
              ? <LayoutTemplate size={12} className="shrink-0 text-primary" />
              : node.entity_type === 'task'
                ? <FileText size={11} className="shrink-0 text-gray-400" />
                : <BookOpen size={11} className="shrink-0 text-blue-400" />
            }
            <span className="text-xs flex-1 truncate font-medium" title={node.name}>{node.name}</span>
            <span className={`text-[9px] px-1 rounded font-bold shrink-0 ${isRoot ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-500'}`}>
              {isRoot ? 'Root' : `L${d}`}
            </span>
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-0.5">
              {!isRoot && idx > 0 && (
                <button className="p-0.5 rounded hover:bg-gray-200" title="Move up" onClick={e => { e.stopPropagation(); handleReorder(node.id, 'up'); }}>
                  <MoveUp size={9} className="text-gray-400" />
                </button>
              )}
              {!isRoot && idx < nodes.length - 1 && (
                <button className="p-0.5 rounded hover:bg-gray-200" title="Move down" onClick={e => { e.stopPropagation(); handleReorder(node.id, 'down'); }}>
                  <MoveDown size={9} className="text-gray-400" />
                </button>
              )}
              {!isRoot && (
                <button className="p-0.5 rounded hover:bg-blue-100" title="Add sibling" onClick={e => { e.stopPropagation(); handleAddTopic(node.parent_id ?? rootId!); }}>
                  <Plus size={9} className="text-blue-500" />
                </button>
              )}
              <button className="p-0.5 rounded hover:bg-green-100" title="Add child" onClick={e => { e.stopPropagation(); handleAddTopic(node.id); }}>
                <Plus size={9} className="text-green-600" />
              </button>
              {!isRoot && (
                <button className="p-0.5 rounded hover:bg-red-100" title="Delete" onClick={e => { e.stopPropagation(); handleDelete(node.id); }}>
                  <Trash2 size={9} className="text-red-400" />
                </button>
              )}
            </div>
          </div>
          {hasChildren && isExpanded && renderTree(node.children, d + 1)}
        </div>
      );
    });

  /* ─────────────────────────────────────────────────────────────
     RENDER
     ───────────────────────────────────────────────────────────── */
  return (
    <div className="flex-1 overflow-hidden flex flex-col">

      {/* ─── LIST VIEW ─── */}
      {viewMode === 'list' && (
        <div className="p-8 overflow-y-auto flex-1">
          <div className="max-w-5xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <LayoutTemplate size={20} className="text-primary" /> Templates
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">Build structured SOP templates with a table of contents and rich attributes per topic</p>
              </div>
              <button className="btn btn-primary" onClick={handleCreateTemplate}><Plus size={15} /> Create Template</button>
            </div>

            {loading ? (
              <div className="flex justify-center py-20"><Loader size={28} className="animate-spin text-primary" /></div>
            ) : templates.length === 0 ? (
              <div className="text-center py-24">
                <div className="w-20 h-20 rounded-3xl bg-primary-light flex items-center justify-center mx-auto mb-5">
                  <LayoutTemplate size={36} className="text-primary" />
                </div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">No templates yet</h3>
                <p className="text-sm text-gray-500 mb-8 max-w-md mx-auto">Create your first SOP template to define a structured table of contents with rich attributes per topic.</p>
                <button className="btn btn-primary" onClick={handleCreateTemplate}><Plus size={15} /> Create Your First Template</button>
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
                {templates.map(t => {
                  const tc = countTopics(t);
                  return (
                    <div key={t.id}
                      className="card p-5 cursor-pointer hover:border-primary hover:shadow-lg transition-all flex flex-col justify-between group"
                      onClick={() => handleOpenTemplate(t.id)}>
                      <div>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-[10px] px-2.5 py-1 rounded-full font-bold bg-primary/10 text-primary uppercase tracking-wider">Template</span>
                          <LayoutTemplate size={15} className="text-primary opacity-50 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <h3 className="font-bold text-gray-900 text-base mb-1.5">{t.name}</h3>
                        <p className="text-xs text-gray-500 line-clamp-2">{t.overview_content || 'No description. Click to open and start building topics.'}</p>
                      </div>
                      <div className="flex justify-between items-center mt-4 pt-3 border-t border-brand-border text-xs text-gray-400">
                        <span>{tc} topic{tc !== 1 ? 's' : ''}</span>
                        <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  );
                })}
                <div
                  className="card p-5 border-dashed cursor-pointer hover:border-primary hover:bg-primary-light/20 transition-all flex flex-col items-center justify-center gap-2 min-h-[160px]"
                  onClick={handleCreateTemplate}>
                  <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center"><Plus size={18} className="text-primary" /></div>
                  <span className="text-sm font-semibold text-gray-500">Create New Template</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── EDITOR VIEW ─── */}
      {viewMode === 'editor' && (
        <div className="flex h-full flex-1 overflow-hidden">

          {/* ── LEFT: TOC ── */}
          <aside style={{ width: 280, minWidth: 240, maxWidth: 340 }} className="shrink-0 border-r border-brand-border bg-white flex flex-col h-full">
            <div className="p-3 border-b border-brand-border space-y-2">
              <button
                className="btn btn-secondary w-full justify-start text-xs py-1.5"
                onClick={() => { setViewMode('list'); setRootId(null); rootIdRef.current = null; setSelectedId(null); prevSelectedIdRef.current = null; setFinishing(false); fetchTemplates(); }}
              >
                <ArrowLeft size={13} /> Back to Templates
              </button>
              {tree.length > 0 && (
                <div className="px-1">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Editing Template</p>
                  <p className="text-sm font-bold text-gray-900 truncate">{tree[0].name}</p>
                </div>
              )}
            </div>

            <div className="px-3 pt-3 pb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Table of Contents</span>
              {rootId && (
                <button className="flex items-center gap-1 text-[10px] text-primary font-semibold hover:underline" title="Add a top-level topic" onClick={() => handleAddTopic(rootId)}>
                  <Plus size={10} /> Add Topic
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-2">
              {loading ? (
                <div className="flex justify-center py-8"><Loader size={18} className="animate-spin text-primary" /></div>
              ) : tree.length > 0 ? renderTree(tree) : (
                <p className="text-center py-8 text-gray-400 text-xs">No topics yet. Type a name below and press Enter or click +.</p>
              )}
            </div>

            <div className="p-3 border-t border-brand-border bg-gray-50">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Quick Add Topic</p>
              <div className="flex items-center gap-1.5 mb-1.5">
                <input
                  ref={quickInputRef}
                  className="form-input text-xs flex-1 py-1.5"
                  placeholder="New top-level topic name…"
                  onKeyDown={async e => {
                    if (e.key !== 'Enter') return;
                    const val = e.currentTarget.value.trim();
                    if (!val || !rootId) return;
                    e.currentTarget.value = '';
                    await handleAddTopic(rootId, val);
                  }}
                />
                <button
                  className="shrink-0 p-1.5 rounded bg-primary text-white hover:bg-primary/90 transition-colors"
                  onClick={async () => {
                    const val = quickInputRef.current?.value.trim();
                    if (!val || !rootId) return;
                    if (quickInputRef.current) quickInputRef.current.value = '';
                    await handleAddTopic(rootId, val);
                  }}
                >
                  <Plus size={12} />
                </button>
              </div>
              <p className="text-[10px] text-gray-400">
                Adds at top level. Use <span className="text-green-600 font-bold">+</span> on a node to add a child, <span className="text-blue-500 font-bold">+</span> to add a sibling.
              </p>
            </div>

            <div className="px-3 py-2 border-t border-brand-border flex items-center gap-1.5 text-[10px] text-gray-400">
              {saving
                ? <><Loader size={9} className="animate-spin" /> Saving…</>
                : lastSaved
                  ? <><CheckCircle size={9} className="text-green-500" /> Saved {lastSaved.toLocaleTimeString()}</>
                  : <><Clock size={9} /> Auto-save enabled</>
              }
            </div>

            {/* ── Finish Template ── */}
            <div className="p-3 border-t border-brand-border">
              {!finishing ? (
                <button
                  onClick={handleFinishTemplate}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all"
                  style={{ background: '#1a3d2b', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '0.04em' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#163323')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#1a3d2b')}
                >
                  <Flag size={13} /> Finish Template
                </button>
              ) : (
                <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #27503A' }}>
                  <div className="px-3 py-2 text-center" style={{ background: '#f0f7f3' }}>
                    <p className="text-[11px] font-semibold" style={{ color: '#1a3d2b' }}>Mark as complete?</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">You can still edit it later.</p>
                  </div>
                  <div className="flex">
                    <button
                      onClick={() => setFinishing(false)}
                      className="flex-1 py-1.5 text-[11px] font-medium text-gray-500 hover:bg-gray-100 transition-colors"
                      style={{ background: '#fff', border: 'none', borderRight: '1px solid #ddc8c8', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmFinish}
                      className="flex-1 py-1.5 text-[11px] font-semibold transition-colors"
                      style={{ background: '#27503A', color: '#fff', border: 'none', cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#1a3d2b')}
                      onMouseLeave={e => (e.currentTarget.style.background = '#27503A')}
                    >
                      <span className="flex items-center justify-center gap-1.5">
                        <CheckCircle size={11} /> Confirm
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* ── RIGHT: Content editor ── */}
          <main className="flex-1 overflow-y-auto" style={{ background: ROSE }}>
            {selectedNode ? (
              <div style={{ padding: 16 }}>

                {/* Breadcrumbs */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginBottom: 10, fontFamily: SERIF, fontSize: 11, color: '#a07070' }}>
                  {getBreadcrumbs(selectedNode.id).map((crumb, i, arr) => (
                    <span key={crumb.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button
                        onClick={() => { prevSelectedIdRef.current = null; setSelectedId(crumb.id); }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: SERIF, fontSize: 11, color: crumb.id === selectedId ? CRIMSON : '#a07070', fontWeight: crumb.id === selectedId ? 700 : 400, padding: 0 }}
                      >
                        {crumb.name}
                      </button>
                      {i < arr.length - 1 && <ChevronRight size={10} />}
                    </span>
                  ))}
                </div>

                {/* Title row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <input
                    value={fName}
                    onChange={e => { setFName(e.target.value); if (selectedId) debounceSave(selectedId, { name: e.target.value }); }}
                    onFocus={() => setTitleFocused(true)}
                    onBlur={() => { setTitleFocused(false); if (selectedId && fName.trim()) saveNode(selectedId, { name: fName.trim() }, true); }}
                    style={{
                      fontFamily: SERIF, fontSize: 18, fontWeight: 700, flex: 1,
                      background: 'transparent', border: 'none', outline: 'none',
                      borderBottom: `2px solid ${titleFocused ? CRIMSON : BORDER}`,
                      padding: '3px 0', color: '#1a0a0a', transition: 'border-color 0.15s',
                    }}
                  />
                  <span style={{ fontFamily: SERIF, fontSize: 10, background: '#ecd8d8', color: CRIMSON, padding: '2px 8px', borderRadius: 4, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {depth === 0 ? 'Root' : `Level ${depth}`}
                  </span>
                  {selectedNode.id !== rootId && (
                    <button
                      onClick={() => handleDelete(selectedNode.id)}
                      style={{ fontFamily: SERIF, fontSize: 11, color: '#c0392b', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 5, padding: '4px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  )}
                </div>

                {/* Two-column body */}
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>

                  {/* ── Left / center column ── */}
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>

                    {/* CONTENT */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <FileText size={13} /> Content
                      </div>
                      <div style={{ ...cardBody, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div>
                          <label style={{ fontFamily: SERIF, fontSize: 11, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 4 }}>Prerequisites</label>
                          <FTextarea value={fPrerequisites} onChange={e => setFPrerequisites(e.target.value)} rows={4} />
                        </div>
                        <div>
                          <label style={{ fontFamily: SERIF, fontSize: 11, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 4 }}>Procedure / Steps</label>
                          <FTextarea value={fProcedure} onChange={e => setFProcedure(e.target.value)} rows={6} />
                        </div>
                      </div>
                    </div>

                    {/* DELIVERABLES */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <Package size={13} /> Deliverables
                      </div>
                      <div style={cardBody}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {fDeliverables.map((d, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <FInput value={d} onChange={e => setFDeliverables(p => p.map((x, j) => j === i ? e.target.value : x))} />
                              <button onClick={() => setFDeliverables(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: '2px 4px', flexShrink: 0 }}>
                                <X size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                        <button
                          onClick={() => setFDeliverables(p => [...p, ''])}
                          style={{ marginTop: fDeliverables.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}
                        >
                          <Plus size={12} /> Add deliverable
                        </button>
                      </div>
                    </div>

                    {/* ENTRY + EXIT CRITERIA */}
                    <div style={cardWrap}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                        <div style={{ borderRight: `1px solid ${BORDER}` }}>
                          <div style={cardHdr(CRIMSON)}>
                            <LogIn size={13} /> Entry Criteria
                          </div>
                          <div style={cardBody}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {fEntryItems.map((item, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <FInput value={item} onChange={e => setFEntryItems(p => p.map((x, j) => j === i ? e.target.value : x))} />
                                  <button onClick={() => setFEntryItems(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: '2px 4px', flexShrink: 0 }}>
                                    <X size={13} />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <button onClick={() => setFEntryItems(p => [...p, ''])} style={{ marginTop: fEntryItems.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Plus size={12} /> Add
                            </button>
                          </div>
                        </div>
                        <div>
                          <div style={cardHdr(GREEN)}>
                            <LogOut size={13} /> Exit Criteria
                          </div>
                          <div style={cardBody}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {fExitItems.map((item, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <FInput value={item} onChange={e => setFExitItems(p => p.map((x, j) => j === i ? e.target.value : x))} />
                                  <button onClick={() => setFExitItems(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#27503A', padding: '2px 4px', flexShrink: 0 }}>
                                    <X size={13} />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <button onClick={() => setFExitItems(p => [...p, ''])} style={{ marginTop: fExitItems.length > 0 ? 8 : 0, fontFamily: SERIF, fontSize: 12, color: GREEN, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Plus size={12} /> Add
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ROLES & RESPONSIBILITIES */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <Users size={13} /> Roles &amp; Responsibilities
                      </div>
                      <div style={{ background: '#fff', padding: 0 }}>
                        {fRaci.length > 0 && (
                          <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: SERIF, fontSize: 12.5 }}>
                              <thead>
                                <tr style={{ background: '#fdf5f5', borderBottom: `1px solid ${BORDER}` }}>
                                  {['Role', 'Responsibility', 'Type', 'Notes', ''].map(h => (
                                    <th key={h} style={{ padding: '6px 10px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#7a4a4a', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {fRaci.map((row, i) => (
                                  <tr key={i} style={{ borderBottom: `1px solid ${BORDER}` }}>
                                    <td style={{ padding: '5px 8px' }}><FInput value={row.role} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, role: e.target.value } : r))} /></td>
                                    <td style={{ padding: '5px 8px' }}><FInput value={row.responsibility} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, responsibility: e.target.value } : r))} /></td>
                                    <td style={{ padding: '5px 8px', width: 80 }}>
                                      <FSelect value={row.type} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, type: e.target.value as RaciRow['type'] } : r))}>
                                        <option value="">—</option>
                                        <option value="R">R</option>
                                        <option value="A">A</option>
                                        <option value="C">C</option>
                                        <option value="I">I</option>
                                      </FSelect>
                                    </td>
                                    <td style={{ padding: '5px 8px' }}><FInput value={row.notes} onChange={e => setFRaci(p => p.map((r, j) => j === i ? { ...r, notes: e.target.value } : r))} /></td>
                                    <td style={{ padding: '5px 8px', width: 32 }}>
                                      <button onClick={() => setFRaci(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9b4040', padding: 2 }}>
                                        <Trash2 size={13} />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                        <div style={{ padding: '8px 12px', borderTop: fRaci.length > 0 ? `1px solid ${BORDER}` : 'none' }}>
                          <button
                            onClick={() => setFRaci(p => [...p, { role: '', responsibility: '', type: '', notes: '' }])}
                            style={{ fontFamily: SERIF, fontSize: 12, color: CRIMSON, background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 4 }}
                          >
                            <Plus size={12} /> Add role
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* ADDITIONAL INFORMATION */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <Info size={13} /> Additional Information
                      </div>
                      <div style={cardBody}>
                        <FTextarea value={fLeftAdditional} onChange={e => setFLeftAdditional(e.target.value)} rows={4} />
                      </div>
                    </div>

                    {/* Save bar */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 20 }}>
                      <button
                        onClick={handleReset}
                        style={{ fontFamily: SERIF, fontSize: 12.5, color: '#666', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 5, padding: '6px 18px', cursor: 'pointer' }}
                      >
                        Reset
                      </button>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {savedSuccess && (
                          <span style={{ fontFamily: SERIF, fontSize: 12, color: GREEN, display: 'flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#27ae60', display: 'inline-block', flexShrink: 0 }} />
                            Saved successfully
                          </span>
                        )}
                        <button
                          onClick={handleSaveAll}
                          disabled={saving}
                          style={{ fontFamily: SERIF, fontSize: 12.5, color: '#fff', background: CRIMSON, border: 'none', borderRadius: 5, padding: '6px 20px', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6, opacity: saving ? 0.7 : 1 }}
                        >
                          {saving ? <Loader size={13} /> : <Save size={13} />} Save All
                        </button>
                      </div>
                    </div>

                  </div>{/* end left column */}

                  {/* ── Right sidebar ── */}
                  <aside style={{ width: 210, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>

                    {/* METADATA */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <Tag size={12} /> Metadata
                      </div>
                      <div style={{ ...cardBody, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div>
                          <label style={{ fontFamily: SERIF, fontSize: 10, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 3 }}>Status</label>
                          <FSelect value={fStatus} onChange={e => setFStatus(e.target.value)}>
                            <option value=""></option>
                            <option>Draft</option>
                            <option>In Review</option>
                            <option>Approved</option>
                            <option>Published</option>
                            <option>Archived</option>
                          </FSelect>
                        </div>
                        {([
                          ['Phase', fPhase, setFPhase],
                          ['Owner', fOwner, setFOwner],
                          ['Version', fVersion, setFVersion],
                        ] as [string, string, (v: string) => void][]).map(([label, val, set]) => (
                          <div key={label}>
                            <label style={{ fontFamily: SERIF, fontSize: 10, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 3 }}>{label}</label>
                            <FInput value={val} onChange={e => set(e.target.value)} />
                          </div>
                        ))}
                        <div>
                          <label style={{ fontFamily: SERIF, fontSize: 10, color: '#7a4a4a', fontWeight: 600, display: 'block', marginBottom: 4 }}>Tags</label>
                          {fTags.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                              {fTags.map((tag, i) => (
                                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#ecd8d8', color: CRIMSON, fontSize: 11, padding: '2px 7px', borderRadius: 12, fontFamily: SERIF }}>
                                  {tag}
                                  <button onClick={() => setFTags(p => p.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: CRIMSON, display: 'flex', lineHeight: 1 }}>
                                    <X size={10} />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                          <div style={{ display: 'flex', gap: 4 }}>
                            <FInput
                              value={fTagInput}
                              onChange={e => setFTagInput(e.target.value)}
                              onKeyDown={e => { if (e.key === 'Enter' && fTagInput.trim()) { setFTags(p => [...p, fTagInput.trim()]); setFTagInput(''); } }}
                              style={{ flex: 1 }}
                            />
                            <button
                              onClick={() => { if (fTagInput.trim()) { setFTags(p => [...p, fTagInput.trim()]); setFTagInput(''); } }}
                              style={{ background: CRIMSON, color: '#fff', border: 'none', borderRadius: 5, padding: '0 8px', cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center' }}
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* OTHER REFERENCES */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <ExternalLink size={12} /> Other References
                      </div>
                      <LinkRowList rows={fOtherRefs} setRows={setFOtherRefs} addLabel="Add reference" />
                    </div>

                    {/* TEMPLATES */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <FileText size={12} /> Templates
                      </div>
                      <LinkRowList rows={fTemplateLinks} setRows={setFTemplateLinks} addLabel="Add" />
                    </div>

                    {/* ADDITIONAL INFO (sidebar) */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <Info size={12} /> Additional Info
                      </div>
                      <div style={cardBody}>
                        <FTextarea value={fSideAdditional} onChange={e => setFSideAdditional(e.target.value)} rows={3} />
                      </div>
                    </div>

                    {/* LEARNING LINKS */}
                    <div style={cardWrap}>
                      <div style={cardHdr()}>
                        <Link2 size={12} /> Learning Links
                      </div>
                      <LinkRowList rows={fLearningLinks} setRows={setFLearningLinks} addLabel="Add" />
                    </div>

                  </aside>

                </div>{/* end two-column body */}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="w-20 h-20 rounded-3xl bg-gray-100 flex items-center justify-center mb-5">
                  <BookOpen size={32} className="text-gray-300" />
                </div>
                <h3 className="text-lg font-semibold text-gray-600 mb-2">Select a Topic</h3>
                <p className="text-sm text-gray-400 max-w-xs mb-6">Click any item in the Table of Contents to view and edit its attributes.</p>
                {rootId && (
                  <button className="btn btn-primary" onClick={() => handleAddTopic(rootId)}>
                    <Plus size={14} /> Add First Topic
                  </button>
                )}
              </div>
            )}
          </main>

        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={hideToast} />}
    </div>
  );
}
