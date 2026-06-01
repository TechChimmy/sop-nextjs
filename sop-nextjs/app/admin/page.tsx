'use client';
import { useState, useEffect } from 'react';
import { Users, BookOpen, FileText, Plus, Loader, Trash2, Shield, ChevronDown, LayoutTemplate } from 'lucide-react';
import RoadmapWorkspace from '@/components/shared/RoadmapWorkspace';
import TemplateBuilder from '@/components/admin/TemplateBuilder';
import { useToast, Toast } from '@/components/shared/Toast';
import type { User, Content, UserRole } from '@/types';

type Tab = 'roadmap' | 'users' | 'contents' | 'templates';

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-draft', submitted: 'badge-submitted',
  approved: 'badge-approved', rejected: 'badge-rejected',
};

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<Tab>('roadmap');
  const { toast, showToast, hideToast } = useToast();

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Sub-nav */}
      <div className="bg-white border-b border-brand-border px-6">
        <div className="flex gap-1">
          {([
            { key: 'roadmap', icon: BookOpen, label: 'Roadmap & SOPs' },
            { key: 'users', icon: Users, label: 'User Management' },
            { key: 'contents', icon: FileText, label: 'All Content' },
            { key: 'templates', icon: LayoutTemplate, label: 'Templates' },
          ] as { key: Tab; icon: React.ElementType; label: string }[]).map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors ${activeTab === key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'roadmap' && <RoadmapWorkspace readOnly={false} />}
        {activeTab === 'users' && <UserManagement showToast={showToast} />}
        {activeTab === 'contents' && <ContentOverview showToast={showToast} />}
        {activeTab === 'templates' && <TemplateBuilder />}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={hideToast} />}
    </div>
  );
}

/* ── User Management Panel ── */
function UserManagement({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'sme' as UserRole });
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    const res = await fetch('/api/users');
    const data = await res.json();
    setUsers(data);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async () => {
    if (!form.name || !form.email || !form.password) return showToast('All fields required', 'error');
    setSaving(true);
    try {
      const res = await fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`User "${form.name}" created`);
      setShowForm(false); setForm({ name: '', email: '', password: '', role: 'sme' });
      fetchUsers();
    } catch (err: unknown) { showToast((err as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  const ROLE_COLORS: Record<UserRole, string> = {
    admin: 'bg-purple-100 text-purple-700',
    sme: 'bg-blue-100 text-blue-700',
    reviewer: 'bg-green-100 text-green-700',
    publisher: 'bg-amber-100 text-amber-700',
    consumer: 'bg-teal-100 text-teal-700',
  };

  return (
    <div className="p-8 overflow-y-auto flex-1">
      <div className="max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">User Management</h2>
            <p className="text-sm text-gray-500 mt-0.5">Manage Admin, SME, Reviewer, Publisher, and Consumer accounts</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
            <Plus size={15} /> Add User
          </button>
        </div>

        {showForm && (
          <div className="card p-5 mb-6 border-primary bg-primary-light/10">
            <h3 className="font-semibold text-gray-800 mb-4 text-sm">New User</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="form-label">Full Name</label>
                <input className="form-input" placeholder="Jane Doe" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Email</label>
                <input type="email" className="form-input" placeholder="jane@kaartech.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Password</label>
                <input type="password" className="form-input" placeholder="Min 8 chars" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
              </div>
              <div>
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))}>
                  <option value="sme">Subject Matter Expert</option>
                  <option value="reviewer">Reviewer</option>
                  <option value="publisher">Publisher</option>
                  <option value="consumer">Consumer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? <Loader size={13} className="animate-spin" /> : null} Create User
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12"><Loader size={24} className="animate-spin text-primary" /></div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-brand-border">
                <tr>
                  {['Name', 'Email', 'Role', 'Joined'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 flex items-center gap-2">
                      <Shield size={13} className="text-gray-300 shrink-0" />{u.name}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${ROLE_COLORS[u.role]}`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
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

/* ── Content Overview Panel ── */
function ContentOverview({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchContents = async () => {
    setLoading(true);
    const q = filter !== 'all' ? `?status=${filter}` : '';
    const res = await fetch(`/api/contents${q}`);
    const data = await res.json();
    setContents(data);
    setLoading(false);
  };

  useEffect(() => { fetchContents(); }, [filter]);

  return (
    <div className="p-8 overflow-y-auto flex-1">
      <div className="max-w-5xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">All Content</h2>
            <p className="text-sm text-gray-500 mt-0.5">Content submitted by SMEs for review</p>
          </div>
          <div className="relative">
            <select className="form-select pr-8 text-sm" value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader size={24} className="animate-spin text-primary" /></div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-brand-border">
                <tr>
                  {['Title', 'Created By', 'Reviewer', 'Status', 'Updated'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {contents.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-12 text-gray-400 text-sm italic">No content found.</td></tr>
                ) : contents.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[200px] truncate">{c.title}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{c.created_by_name || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{c.reviewer_name || <span className="italic text-gray-300">Unassigned</span>}</td>
                    <td className="px-4 py-3">
                      <span className={STATUS_BADGE[c.status] || 'badge-generic'}>{c.status}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{new Date(c.updated_at).toLocaleDateString()}</td>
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
