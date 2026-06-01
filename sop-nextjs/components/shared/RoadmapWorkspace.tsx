'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  FolderTree, ChevronRight, ChevronDown, Plus, Edit3, Trash2, FileText,
  Layout, Image as ImageIcon, Link as LinkIcon, Video, ExternalLink, Loader,
  Search, ArrowLeft, BookOpen, CheckSquare, Upload, FileSpreadsheet,
  CheckCircle, Folder, MoreVertical,
} from 'lucide-react';
import type { Entity, Folder as FolderType, Accelerator } from '@/types';
import { computeTreeLevels, findNodeInTree, getEntityDepth } from '@/lib/tree';
import EntityModal from '@/components/shared/EntityModal';
import AcceleratorModal from '@/components/shared/AcceleratorModal';
import FolderModal from '@/components/shared/FolderModal';
import ImportExcelModal from '@/components/shared/ImportExcelModal';
import { useToast, Toast } from '@/components/shared/Toast';

interface Props {
  readOnly?: boolean; // SME = readOnly for tree edits, but can add accelerators
  canCreateContent?: boolean;
}

type ViewMode = 'home' | 'methodology';
type ActiveTab = 'overview' | 'content' | 'accelerators';

export default function RoadmapWorkspace({ readOnly = false }: Props) {
  const { toast, showToast, hideToast } = useToast();

  const [viewMode, setViewMode] = useState<ViewMode>('home');
  const [currentMethodologyId, setCurrentMethodologyId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [entities, setEntities] = useState<Entity[]>([]);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  const [folders, setFolders] = useState<FolderType[]>([]);
  const [folderMethodologies, setFolderMethodologies] = useState<Entity[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [folderPath, setFolderPath] = useState<{ id: string | null; name: string }[]>([{ id: null, name: 'Library' }]);

  const [entityModal, setEntityModal] = useState<{ open: boolean; mode: 'create' | 'edit'; parentId?: string | null; data?: Entity | null }>({ open: false, mode: 'create' });
  const [accModal, setAccModal] = useState<{ open: boolean; entityId: string }>({ open: false, entityId: '' });
  const [folderModal, setFolderModal] = useState<{ open: boolean; mode: 'create' | 'edit'; data?: FolderType | null }>({ open: false, mode: 'create' });
  const [importModal, setImportModal] = useState(false);

  const fetchTree = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/entities');
      const data = await res.json();
      setEntities(computeTreeLevels(data));
    } catch { showToast('Failed to load tree', 'error'); }
    finally { setLoading(false); }
  }, []);

  const fetchFolders = useCallback(async () => {
    try {
      const pid = currentFolderId || 'root';
      const res = await fetch(`/api/folders?parent_folder_id=${pid}`);
      const data = await res.json();
      setFolders(data.folders || []);
      setFolderMethodologies((data.methodologies || []).map((m: Entity) => ({ ...m, calculatedLevel: 'L1' })));
    } catch { showToast('Failed to load folders', 'error'); }
  }, [currentFolderId]);

  const fetchEntityDetail = useCallback(async (id: string) => {
    try {
      setDetailLoading(true);
      const res = await fetch(`/api/entities/${id}`);
      const data = await res.json();
      const depth = getEntityDepth(entities, id);
      data.calculatedLevel = data.entity_type === 'task' ? 'Task' : `L${depth}`;
      setSelectedEntity(data);
    } catch { showToast('Failed to load entity', 'error'); }
    finally { setDetailLoading(false); }
  }, [entities]);

  useEffect(() => { fetchTree(); }, [fetchTree]);
  useEffect(() => { fetchFolders(); }, [fetchFolders]);
  useEffect(() => {
    if (selectedEntityId) fetchEntityDetail(selectedEntityId);
    else setSelectedEntity(null);
  }, [selectedEntityId]);

  const handleDeleteEntity = async (id: string) => {
    if (!confirm('Delete this item and all sub-entities, tasks, and accelerators?')) return;
    try {
      await fetch(`/api/entities/${id}`, { method: 'DELETE' });
      showToast('Item deleted');
      const node = findNodeInTree(entities, id);
      if (node?.parent_id) setSelectedEntityId(node.parent_id);
      else setSelectedEntityId(currentMethodologyId);
      fetchTree();
    } catch { showToast('Delete failed', 'error'); }
  };

  const getBadgeClass = (level?: string) => {
    if (!level) return 'badge-generic';
    if (level === 'Task') return 'badge-task';
    const n = level.replace('L', '');
    if (n === '1') return 'badge-l1';
    if (n === '2') return 'badge-l2';
    if (n === '3') return 'badge-l3';
    return 'badge-generic';
  };

  const navigateToFolder = (id: string | null, name: string) => {
    if (id === null) { setFolderPath([{ id: null, name: 'Library' }]); }
    else {
      const idx = folderPath.findIndex(p => p.id === id);
      if (idx >= 0) setFolderPath(folderPath.slice(0, idx + 1));
      else setFolderPath([...folderPath, { id, name }]);
    }
    setCurrentFolderId(id);
  };

  const handleOpenMethodology = (id: string) => {
    setCurrentMethodologyId(id);
    setSelectedEntityId(id);
    setActiveTab('overview');
    setViewMode('methodology');
    setExpandedNodes(p => ({ ...p, [id]: true }));
  };

  const renderTree = (nodes: Entity[], indent = 0): React.ReactNode => {
    return nodes.map(node => {
      const isExpanded = !!expandedNodes[node.id];
      const hasChildren = (node.children?.length || 0) > 0;
      const isActive = selectedEntityId === node.id;

      return (
        <div key={node.id} style={{ marginLeft: indent * 10 }}>
          <div
            className={`tree-node-row ${isActive ? 'tree-node-row-active' : ''}`}
            onClick={() => setSelectedEntityId(node.id)}
          >
            <button
              className="w-5 h-5 flex items-center justify-center rounded text-gray-400 hover:bg-gray-200 shrink-0"
              style={{ visibility: hasChildren ? 'visible' : 'hidden' }}
              onClick={e => { e.stopPropagation(); setExpandedNodes(p => ({ ...p, [node.id]: !p[node.id] })); }}
            >
              {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            </button>
            {node.entity_type === 'task' ? <CheckSquare size={13} className="shrink-0 text-gray-400" /> : <FolderTree size={13} className="shrink-0 text-gray-400" />}
            <span className="text-xs truncate flex-1">{node.name}</span>
            <span className={`${getBadgeClass(node.calculatedLevel)} text-[9px] shrink-0`}>{node.calculatedLevel}</span>
          </div>
          {hasChildren && isExpanded && renderTree(node.children!, indent)}
        </div>
      );
    });
  };

  const filteredMethodologies = folderMethodologies.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredFolders = folders.filter(f =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const activeMethodologyTree = entities.filter(n => n.id === currentMethodologyId);

  return (
    <div className="flex-1 overflow-hidden">
      {/* HOME VIEW */}
      {viewMode === 'home' && (
        <div className="p-8 overflow-y-auto h-full">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-medium text-gray-500 mb-2">
                {folderPath.map((crumb, idx) => (
                  <span key={crumb.id || 'root'} className="flex items-center gap-1.5">
                    <button
                      className={idx === folderPath.length - 1 ? 'text-gray-900 font-semibold' : 'text-primary hover:underline'}
                      onClick={() => navigateToFolder(crumb.id, crumb.name)}
                    >{crumb.name}</button>
                    {idx < folderPath.length - 1 && <ChevronRight size={13} />}
                  </span>
                ))}
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                {folderPath[folderPath.length - 1].name}
              </h1>
            </div>
            {!readOnly && (
              <div className="flex gap-2">
                <button className="btn btn-secondary" onClick={() => setFolderModal({ open: true, mode: 'create' })}>
                  <Folder size={15} /> New Folder
                </button>
                <button className="btn btn-secondary" onClick={() => setImportModal(true)}>
                  <FileSpreadsheet size={15} /> Import Excel
                </button>
                <button className="btn btn-primary" onClick={() => setEntityModal({ open: true, mode: 'create', parentId: null })}>
                  <Plus size={15} /> New Roadmap
                </button>
              </div>
            )}
          </div>

          {/* Search */}
          <div className="relative mb-6">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="form-input pl-9"
              placeholder="Search roadmaps and methodologies..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Loader size={28} className="animate-spin text-primary" /></div>
          ) : (
            <>
              {/* Folders */}
              {filteredFolders.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 mb-6">
                  {filteredFolders.map(f => (
                    <div key={f.id}
                      className="card p-4 flex items-center justify-between cursor-pointer hover:border-primary hover:shadow-md transition-all group"
                      onClick={() => navigateToFolder(f.id, f.name)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary-light flex items-center justify-center">
                          <Folder size={18} className="text-primary" />
                        </div>
                        <span className="font-semibold text-sm text-gray-800">{f.name}</span>
                      </div>
                      {!readOnly && (
                        <div className="relative" onClick={e => e.stopPropagation()}>
                          <button className="p-1 rounded hover:bg-gray-100 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical size={14} className="text-gray-400" />
                          </button>
                          <div className="absolute right-0 top-full mt-1 bg-white border border-brand-border rounded-lg shadow-lg z-10 hidden group-hover:block min-w-[120px]">
                            <button className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50"
                              onClick={() => setFolderModal({ open: true, mode: 'edit', data: f })}>Rename</button>
                            <button className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 text-red-600"
                              onClick={async () => {
                                if (!confirm('Delete folder?')) return;
                                await fetch(`/api/folders/${f.id}`, { method: 'DELETE' });
                                fetchFolders();
                              }}>Delete</button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Methodology cards */}
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
                {filteredMethodologies.map(m => (
                  <div key={m.id}
                    className="card p-5 cursor-pointer hover:border-primary hover:shadow-md transition-all flex flex-col justify-between"
                    onClick={() => handleOpenMethodology(m.id)}
                  >
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className={`${getBadgeClass(m.calculatedLevel)}`}>{m.calculatedLevel}</span>
                        <BookOpen size={15} className="text-primary" />
                      </div>
                      <h3 className="font-bold text-gray-900 text-base mb-2">{m.name}</h3>
                      <p className="text-xs text-gray-500 line-clamp-2">
                        {m.overview_content || 'No overview provided. Click to open and add information.'}
                      </p>
                    </div>
                    <div className="flex justify-between items-center mt-4 pt-3 border-t border-brand-border text-xs text-gray-400">
                      <span>By {m.created_by || 'system'}</span>
                      <ChevronRight size={13} />
                    </div>
                  </div>
                ))}

                {!readOnly && (
                  <div
                    className="card p-5 border-dashed cursor-pointer hover:border-primary hover:bg-primary-light/20 transition-all flex flex-col items-center justify-center gap-2 min-h-[140px]"
                    onClick={() => setEntityModal({ open: true, mode: 'create', parentId: null })}
                  >
                    <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center">
                      <Plus size={18} className="text-primary" />
                    </div>
                    <span className="text-sm font-semibold text-gray-500">Add New Methodology</span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* METHODOLOGY WORKSPACE VIEW */}
      {viewMode === 'methodology' && (
        <div className="flex h-full">
          {/* Sidebar */}
          <aside className="w-[260px] shrink-0 border-r border-brand-border bg-white flex flex-col h-full">
            <div className="p-4 border-b border-brand-border space-y-3">
              <button className="btn btn-secondary w-full justify-start text-xs py-1.5"
                onClick={() => { setViewMode('home'); setCurrentMethodologyId(null); setSelectedEntityId(null); }}>
                <ArrowLeft size={13} /> Back to Library
              </button>
              {activeMethodologyTree.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Active Roadmap</p>
                  <p className="text-sm font-bold text-gray-900 truncate" title={activeMethodologyTree[0].name}>
                    {activeMethodologyTree[0].name}
                  </p>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {loading ? (
                <div className="flex justify-center py-8"><Loader size={18} className="animate-spin text-primary" /></div>
              ) : renderTree(activeMethodologyTree)}
            </div>
          </aside>

          {/* Detail Pane */}
          <main className="flex-1 overflow-y-auto p-6">
            {detailLoading ? (
              <div className="flex justify-center py-20"><Loader size={24} className="animate-spin text-primary" /></div>
            ) : selectedEntity ? (
              <div className="card p-6 max-w-4xl">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-xl font-bold text-gray-900">{selectedEntity.name}</h2>
                      <span className={getBadgeClass(selectedEntity.calculatedLevel)}>{selectedEntity.calculatedLevel}</span>
                    </div>
                    <p className="text-xs text-gray-400">ID: {selectedEntity.id}</p>
                  </div>
                  {!readOnly && (
                    <div className="flex gap-1.5">
                      {selectedEntity.entity_type !== 'task' && (
                        <button className="btn btn-secondary p-1.5" title="Add child"
                          onClick={() => setEntityModal({ open: true, mode: 'create', parentId: selectedEntity.id })}>
                          <Plus size={14} />
                        </button>
                      )}
                      <button className="btn btn-secondary p-1.5" title="Edit"
                        onClick={() => setEntityModal({ open: true, mode: 'edit', data: selectedEntity })}>
                        <Edit3 size={13} />
                      </button>
                      <button className="btn btn-danger p-1.5" title="Delete"
                        onClick={() => handleDeleteEntity(selectedEntity.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Tabs */}
                <div className="flex border-b border-brand-border mb-5 gap-1">
                  {(['overview', 'content', 'accelerators'] as ActiveTab[]).map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)}
                      className={`tab-btn capitalize ${activeTab === tab ? 'tab-btn-active' : 'tab-btn-inactive'}`}>
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700 min-h-[80px] border border-brand-border">
                    {selectedEntity.overview_content || (
                      <span className="italic text-gray-400">No overview written for this item. {!readOnly && 'Edit it to add context.'}</span>
                    )}
                  </div>
                )}

                {/* Content Tab */}
                {activeTab === 'content' && (
                  <ContentBrowser activeNode={selectedEntity} entitiesTree={entities} onNavigate={setSelectedEntityId} onAddChild={!readOnly ? () => setEntityModal({ open: true, mode: 'create', parentId: selectedEntity.id }) : undefined} />
                )}

                {/* Accelerators Tab */}
                {activeTab === 'accelerators' && (
                  <div>
                    <div className="flex justify-end mb-4">
                      <button className="btn btn-primary text-xs"
                        onClick={() => setAccModal({ open: true, entityId: selectedEntity.id })}>
                        <Plus size={13} /> Add Accelerator
                      </button>
                    </div>
                    {selectedEntity.accelerators?.length ? (
                      <div className="space-y-2">
                        {selectedEntity.accelerators.map(acc => (
                          <AcceleratorRow key={acc.id} acc={acc} />
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-10 text-gray-400 text-sm italic">No accelerators linked to this item.</div>
                    )}
                  </div>
                )}

                {/* Audit */}
                <div className="flex gap-6 mt-6 pt-4 border-t border-brand-border text-xs text-gray-400">
                  <span>Created: {new Date(selectedEntity.created_at).toLocaleString()} by {selectedEntity.created_by}</span>
                  <span>Updated: {new Date(selectedEntity.updated_at).toLocaleString()}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <FolderTree size={48} className="text-gray-200 mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No selection</h3>
                <p className="text-sm text-gray-400 max-w-xs">Select an item from the sidebar tree to view its details.</p>
              </div>
            )}
          </main>
        </div>
      )}

      {/* Modals */}
      {entityModal.open && (
        <EntityModal
          mode={entityModal.mode}
          parentId={entityModal.parentId}
          currentFolderId={currentFolderId}
          data={entityModal.data}
          readOnly={readOnly}
          onClose={() => setEntityModal({ open: false, mode: 'create' })}
          onSave={async (saved) => {
            await fetchTree(); await fetchFolders();
            setSelectedEntityId(saved.id);
            if (!saved.parent_id && entityModal.mode === 'create') handleOpenMethodology(saved.id);
            showToast(`"${saved.name}" saved.`);
            setEntityModal({ open: false, mode: 'create' });
          }}
          showToast={showToast}
        />
      )}
      {folderModal.open && (
        <FolderModal
          mode={folderModal.mode}
          data={folderModal.data}
          currentFolderId={currentFolderId}
          onClose={() => setFolderModal({ open: false, mode: 'create' })}
          onSave={async () => { await fetchFolders(); showToast(folderModal.mode === 'create' ? 'Folder created' : 'Folder renamed'); setFolderModal({ open: false, mode: 'create' }); }}
          showToast={showToast}
        />
      )}
      {accModal.open && (
        <AcceleratorModal
          entityId={accModal.entityId}
          onClose={() => setAccModal({ open: false, entityId: '' })}
          onSave={() => { fetchEntityDetail(accModal.entityId); showToast('Accelerator added.'); setAccModal({ open: false, entityId: '' }); }}
          showToast={showToast}
        />
      )}
      {importModal && (
        <ImportExcelModal
          currentFolderId={currentFolderId}
          onClose={() => setImportModal(false)}
          onImportComplete={async () => { await fetchTree(); await fetchFolders(); showToast('Excel imported!'); setImportModal(false); }}
          showToast={showToast}
        />
      )}

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={hideToast} />}
    </div>
  );
}

function AcceleratorRow({ acc }: { acc: Accelerator }) {
  const icons: Record<string, React.ReactNode> = {
    document: <FileText size={15} />, template: <Layout size={15} />, image: <ImageIcon size={15} />,
    link: <LinkIcon size={15} />, video: <Video size={15} />,
  };
  const colors: Record<string, string> = {
    document: 'bg-blue-50 text-blue-600', template: 'bg-purple-50 text-purple-600',
    image: 'bg-green-50 text-green-600', link: 'bg-gray-50 text-gray-600', video: 'bg-red-50 text-red-600',
  };
  return (
    <a href={acc.url} target="_blank" rel="noopener noreferrer"
      className="flex items-center justify-between p-3 border border-brand-border rounded-lg hover:border-primary hover:bg-primary-light/20 transition-all group">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colors[acc.accelerator_type] || colors.link}`}>
          {icons[acc.accelerator_type] || icons.link}
        </div>
        <span className="text-sm font-semibold text-gray-800">{acc.name}</span>
      </div>
      <div className="flex items-center gap-2 text-xs text-gray-400 uppercase font-bold">
        <span>{acc.accelerator_type}</span>
        <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </a>
  );
}

function ContentBrowser({ activeNode, entitiesTree, onNavigate, onAddChild }: {
  activeNode: Entity; entitiesTree: Entity[];
  onNavigate: (id: string) => void;
  onAddChild?: () => void;
}) {
  const findNode = (nodes: Entity[], id: string): Entity | null => {
    for (const n of nodes) {
      if (n.id === id) return n;
      if (n.children?.length) { const f = findNode(n.children, id); if (f) return f; }
    }
    return null;
  };

  const nodeInTree = findNode(entitiesTree, activeNode.id);
  const children = nodeInTree?.children || [];
  const childEntities = children.filter(c => c.entity_type === 'entity');
  const childTasks = children.filter(c => c.entity_type === 'task');
  const [activeSubId, setActiveSubId] = useState(childEntities[0]?.id || null);

  useEffect(() => { setActiveSubId(childEntities[0]?.id || null); }, [activeNode.id]);

  if (!children.length) {
    return (
      <div className="text-center py-10">
        <CheckSquare size={28} className="mx-auto text-gray-200 mb-2" />
        <p className="text-sm text-gray-500 mb-3">No content items configured.</p>
        {onAddChild && <button className="btn btn-secondary text-xs" onClick={onAddChild}><Plus size={12} /> Add First Item</button>}
      </div>
    );
  }

  if (childEntities.length > 0) {
    const activeSubNode = childEntities.find(c => c.id === activeSubId);
    return (
      <div className="flex border border-brand-border rounded-lg overflow-hidden">
        <div className="w-48 shrink-0 border-r border-brand-border bg-gray-50">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 py-2">Categories</p>
          {childEntities.map(e => (
            <button key={e.id} onClick={() => setActiveSubId(e.id)}
              className={`w-full text-left px-3 py-2.5 text-xs font-medium transition-colors flex items-center justify-between ${activeSubId === e.id ? 'bg-primary-light text-primary' : 'text-gray-700 hover:bg-gray-100'}`}>
              <span className="truncate">{e.name}</span>
              <span className="text-[10px] bg-gray-200 text-gray-600 rounded-full px-1.5 ml-1 shrink-0">{e.children?.length || 0}</span>
            </button>
          ))}
        </div>
        <div className="flex-1 p-4">
          {activeSubNode ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-700">{activeSubNode.name} Items</h4>
                <button className="text-xs text-primary hover:underline" onClick={() => onNavigate(activeSubNode.id)}>Go to node →</button>
              </div>
              {activeSubNode.children?.length ? (
                <div className="space-y-1">
                  {activeSubNode.children.map(task => (
                    <button key={task.id} className="w-full flex items-center gap-2 p-2.5 rounded hover:bg-gray-50 text-left"
                      onClick={() => onNavigate(task.id)}>
                      {task.entity_type === 'task' ? <CheckSquare size={13} className="text-gray-400 shrink-0" /> : <FolderTree size={13} className="text-gray-400 shrink-0" />}
                      <span className="text-xs text-gray-700 flex-1">{task.name}</span>
                      <span className="badge-task text-[9px]">{task.entity_type === 'task' ? 'Task' : 'Entity'}</span>
                    </button>
                  ))}
                </div>
              ) : <p className="text-xs text-gray-400 italic">No sub-items under this category.</p>}
            </>
          ) : <p className="text-xs text-gray-400 italic">Select a category.</p>}
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 mb-3">Checklist Items ({childTasks.length})</p>
      <div className="space-y-1">
        {childTasks.map(task => (
          <button key={task.id} className="w-full flex items-center gap-2 p-2.5 rounded hover:bg-gray-50 text-left"
            onClick={() => onNavigate(task.id)}>
            <CheckSquare size={13} className="text-gray-400 shrink-0" />
            <span className="text-xs text-gray-700 flex-1">{task.name}</span>
            <span className="badge-task text-[9px]">Task</span>
          </button>
        ))}
      </div>
    </div>
  );
}
