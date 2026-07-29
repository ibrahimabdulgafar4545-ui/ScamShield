import { useState, useEffect, Fragment } from 'react';
import axios from 'axios';
import { Users, FileText, Activity, Server, ClipboardList, Search, AlertCircle, Loader, CheckCircle, XCircle, Trash2, ChevronDown, ChevronRight, MessageSquare, Database, Clock, Activity as ActivityIcon } from 'lucide-react';

const api = axios.create({ baseURL: '/api/admin' });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: Activity },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'audit', label: 'Audit Logs', icon: ClipboardList },
  { id: 'system', label: 'System', icon: Server },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2 border-b border-gray-200 dark:border-[#334155] overflow-x-auto pb-px">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center space-x-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors ${activeTab === tab.id ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-[#94A3B8]'}`}>
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      {activeTab === 'dashboard' && <AdminDashboardTab />}
      {activeTab === 'users' && <AdminUsersTab />}
      {activeTab === 'reports' && <AdminReportsTab />}
      {activeTab === 'audit' && <AdminAuditLogsTab />}
      {activeTab === 'system' && <AdminSystemTab />}
    </div>
  );
}

function AdminDashboardTab() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await api.get('/dashboard');
        setStats(res.data.data);
      } catch { /* ignore */ }
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader className="h-8 w-8 animate-spin text-primary-600" /></div>;

  const cards = [
    { label: 'Total Users', value: stats?.totalUsers || 0, color: 'bg-blue-500' },
    { label: 'Pending Reports', value: stats?.pendingReports || 0, color: 'bg-yellow-500' },
    { label: 'Open Cases', value: stats?.openCases || 0, color: 'bg-orange-500' },
    { label: 'Total Scans', value: stats?.totalScans || 0, color: 'bg-green-500' },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9]">Admin Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-sm text-gray-500 dark:text-[#64748B]">{c.label}</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mt-1">{c.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminUsersTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = search ? { search } : {};
      const res = await api.get(`/users${Object.keys(params).length ? '?' + new URLSearchParams(params) : ''}`);
      setUsers(res.data.data.users);
    } catch (e) { setError(e.response?.data?.message || 'Failed to load users'); }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleSuspend = async (id) => {
    try {
      await api.put(`/users/${id}/suspend`, { reason: 'Suspended by admin' });
      fetchUsers();
    } catch (e) { setError(e.response?.data?.message || 'Action failed'); }
  };

  const handleUnsuspend = async (id) => {
    try { await api.put(`/users/${id}/unsuspend`); fetchUsers(); } catch (e) { setError(e.response?.data?.message || 'Action failed'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try { await api.delete(`/users/${id}`); fetchUsers(); } catch (e) { setError(e.response?.data?.message || 'Delete failed'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9]">User Management</h2>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users..." className="input-field pl-9 py-1.5 text-sm" />
        </div>
      </div>
      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 text-red-700 p-3 rounded-lg text-sm">{error}</div>}
      <div className="bg-white dark:bg-[#1E293B] rounded-lg border border-gray-200 dark:border-[#334155] overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-[#334155]">
          <thead className="bg-gray-50 dark:bg-[#0B1220]">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-[#334155]">
            {loading ? <tr><td colSpan="5" className="p-8 text-center text-gray-500">Loading...</td></tr>
            : users.length === 0 ? <tr><td colSpan="5" className="p-8 text-center text-gray-500">No users found</td></tr>
            : users.map((u) => (
              <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-[#273449]">
                <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900 dark:text-[#F1F5F9]">{u.name}</td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">{u.email}</td>
                <td className="px-4 py-3 whitespace-nowrap text-sm capitalize text-gray-600">{u.role}</td>
                <td className="px-4 py-3 whitespace-nowrap">{u.isSuspended ? <span className="text-red-600 text-xs font-medium">Suspended</span> : <span className="text-green-600 text-xs font-medium">Active</span>}</td>
                <td className="px-4 py-3 whitespace-nowrap text-right text-sm space-x-2">
                  {u.isSuspended ? <button onClick={() => handleUnsuspend(u._id)} className="text-green-600 hover:text-green-800 text-xs">Unsuspend</button>
                  : <button onClick={() => handleSuspend(u._id)} className="text-orange-600 hover:text-orange-800 text-xs">Suspend</button>}
                  <button onClick={() => handleDelete(u._id)} className="text-red-600 hover:text-red-800 text-xs"><Trash2 className="h-3 w-3 inline mr-0.5" />Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminReportsTab() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ page: 1, limit: 20, status: '', search: '' });
  const [expandedId, setExpandedId] = useState(null);
  const [actionModal, setActionModal] = useState({ open: false, id: null, action: '', reason: '', isScam: true });

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v); });
      const res = await api.get(`/reports?${params.toString()}`);
      setReports(res.data.data.reports);
    } catch (e) { setError(e.response?.data?.message || 'Failed to load reports'); }
    setLoading(false);
  };

  useEffect(() => { fetchReports(); }, [filters]);

  const confirmAction = () => {
    const { id, action, reason, isScam } = actionModal;
    if (!id) return;
    const fn = action === 'approve' ? api.put(`/reports/${id}/approve`, { reason, isScam }) : action === 'reject' ? api.put(`/reports/${id}/reject`, { reason }) : null;
    if (fn) fn.then(() => { setActionModal({ open: false, id: null, action: '', reason: '', isScam: true }); fetchReports(); }).catch(e => setError(e.response?.data?.message || 'Action failed'));
  };

  const handleDelete = (id) => {
    if (!window.confirm('Delete this report?')) return;
    api.delete(`/reports/${id}`).then(fetchReports).catch(e => setError(e.response?.data?.message || 'Delete failed'));
  };

  const statusColor = (s) => ({ pending: 'bg-yellow-100 text-yellow-700', under_review: 'bg-blue-100 text-blue-700', resolved: 'bg-green-100 text-green-700', rejected: 'bg-red-100 text-red-700' })[s] || 'bg-gray-100';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9]">Report Moderation</h2>
        <select className="input-field w-40 text-sm" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under Review</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 text-red-700 p-3 rounded-lg text-sm">{error}</div>}
      <div className="bg-white dark:bg-[#1E293B] rounded-lg border border-gray-200 dark:border-[#334155] overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-[#334155]">
          <thead className="bg-gray-50 dark:bg-[#0B1220]">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase w-6"></th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-[#334155]">
            {loading ? <tr><td colSpan="5" className="p-8 text-center text-gray-500">Loading...</td></tr>
            : reports.length === 0 ? <tr><td colSpan="5" className="p-8 text-center text-gray-500">No reports found</td></tr>
            : reports.map((r) => (
              <Fragment key={r._id}>
                <tr className="hover:bg-gray-50 dark:hover:bg-[#273449] cursor-pointer" onClick={() => setExpandedId(expandedId === r._id ? null : r._id)}>
                  <td className="px-4 py-3">{expandedId === r._id ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}</td>
                  <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900 dark:text-[#F1F5F9]">{r.title}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm capitalize text-gray-600">{r.category || '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(r.status)}`}>{r.status?.replace(/_/g, ' ')}</span></td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm space-x-2" onClick={e => e.stopPropagation()}>
                    {r.status === 'pending' && <><button onClick={() => setActionModal({ open: true, id: r._id, action: 'approve', reason: '', isScam: r.aiAnalysis?.isLikelyScam ?? true })} className="text-green-600 hover:text-green-800 text-xs"><CheckCircle className="h-3 w-3 inline mr-0.5" />Approve</button><button onClick={() => setActionModal({ open: true, id: r._id, action: 'reject', reason: '', isScam: true })} className="text-red-600 hover:text-red-800 text-xs"><XCircle className="h-3 w-3 inline mr-0.5" />Reject</button></>}
                    <button onClick={() => handleDelete(r._id)} className="text-red-600 hover:text-red-800 text-xs"><Trash2 className="h-3 w-3 inline mr-0.5" />Delete</button>
                  </td>
                </tr>
                {expandedId === r._id && (
                  <tr key={`${r._id}-details`}>
                    <td colSpan="5" className="px-8 py-4 bg-gray-50 dark:bg-gray-850">
                      <div className="space-y-3 text-sm">
                        <div><span className="font-semibold text-gray-700 dark:text-[#94A3B8]">Description:</span><p className="mt-1 text-gray-600 dark:text-[#64748B] whitespace-pre-wrap">{r.description}</p></div>
                        {r.evidence?.length > 0 && <div><span className="font-semibold text-gray-700 dark:text-[#94A3B8]">Evidence:</span><ul className="mt-1 list-disc list-inside text-gray-600 dark:text-[#64748B]">{r.evidence.map((e, i) => <li key={i}>{e.content || e.fileUrl || e.type}</li>)}</ul></div>}
                        {r.rejectReason && <div><span className="font-semibold text-red-600">Rejection Reason:</span><p className="mt-1 text-red-600">{r.rejectReason}</p></div>}
                        {r.adminNote && <div><span className="font-semibold text-green-700 dark:text-green-400">Admin Note:</span><p className="mt-1 text-gray-600 dark:text-[#64748B]">{r.adminNote}</p></div>}
                        {r.aiAnalysis && (
                          <div className="border-t border-gray-200 dark:border-[#334155] pt-3">
                            <span className="font-semibold text-gray-700 dark:text-[#94A3B8]">AI Analysis:</span>
                            <div className="mt-1 flex flex-wrap gap-2 items-center">
                              <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${r.aiAnalysis.isLikelyScam ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{r.aiAnalysis.isLikelyScam ? 'Likely Scam' : 'Legitimate'}</span>
                              {r.aiAnalysis.confidence != null && <span className="text-gray-500 text-xs">Confidence: {(r.aiAnalysis.confidence * 100).toFixed(0)}%</span>}
                              {r.aiAnalysis.riskLevel && <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${r.aiAnalysis.riskLevel === 'high' ? 'bg-red-100 text-red-700' : r.aiAnalysis.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{r.aiAnalysis.riskLevel} risk</span>}
                            </div>
                            {r.aiAnalysis.reasoning && <p className="mt-1 text-gray-600 dark:text-[#64748B] italic">{r.aiAnalysis.reasoning}</p>}
                            {r.aiAnalysis.error && <p className="mt-1 text-red-500 text-xs">AI analysis error: {r.aiAnalysis.error}</p>}
                          </div>
                        )}
                        <div className="text-xs text-gray-400 pt-1">Submitted by: {r.userId?.name || r.userId?.email || (r.isAnonymous ? 'Anonymous' : 'Unknown')} &middot; {new Date(r.createdAt).toLocaleString()}</div>
                      </div>
                    </td>
                  </tr>
                )}
                </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {actionModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-[#1E293B] rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2 capitalize">{actionModal.action} Report</h3>

            {actionModal.action === 'approve' && (
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-3">Mark this phone number as:</p>
                <div className="flex gap-3">
                  <label className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border-2 cursor-pointer text-sm font-medium transition-colors ${actionModal.isScam ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                    <input type="radio" name="isScam" checked={actionModal.isScam} onChange={() => setActionModal({ ...actionModal, isScam: true })} className="sr-only" />
                    <XCircle className="h-4 w-4" />Is a Scam
                  </label>
                  <label className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border-2 cursor-pointer text-sm font-medium transition-colors ${!actionModal.isScam ? 'border-green-500 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                    <input type="radio" name="isScam" checked={!actionModal.isScam} onChange={() => setActionModal({ ...actionModal, isScam: false })} className="sr-only" />
                    <CheckCircle className="h-4 w-4" />Not a Scam
                  </label>
                </div>
              </div>
            )}

            <p className="text-sm text-gray-500 mb-4">Add a note explaining your decision (optional):</p>
            <textarea value={actionModal.reason} onChange={e => setActionModal({ ...actionModal, reason: e.target.value })} rows={3} placeholder="Reason for this action..." className="input-field w-full text-sm mb-4" />
            <div className="flex justify-end gap-3">
              <button onClick={() => setActionModal({ open: false, id: null, action: '', reason: '', isScam: true })} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancel</button>
              <button onClick={confirmAction} className={`px-4 py-2 text-sm text-white rounded-lg ${actionModal.action === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                {actionModal.action === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminAuditLogsTab() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = async (p) => {
    setLoading(true);
    try {
      const res = await api.get(`/audit-logs?page=${p}&limit=30`);
      setLogs(res.data.data.logs);
      setTotalPages(res.data.data.pagination?.pages || 1);
    } catch (e) { setError(e.response?.data?.message || 'Failed to load audit logs'); }
    setLoading(false);
  };

  useEffect(() => { fetchLogs(page); }, [page]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9]">Audit Logs</h2>
        <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
      </div>
      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 text-red-700 p-3 rounded-lg text-sm">{error}</div>}
      <div className="bg-white dark:bg-[#1E293B] rounded-lg border border-gray-200 dark:border-[#334155] overflow-x-auto">
        <div className="divide-y divide-gray-200 dark:divide-[#334155] max-h-[600px] overflow-y-auto">
          {loading ? <div className="p-8 text-center text-gray-500"><Loader className="h-5 w-5 animate-spin mx-auto mb-2" />Loading...</div>
          : logs.length === 0 ? <div className="p-8 text-center text-gray-500">No audit logs found</div>
          : logs.map((log) => (
            <div key={log._id} className="p-4 hover:bg-gray-50 dark:hover:bg-[#273449]">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-[#F1F5F9] truncate">{log.description || log.action}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    <span className="font-mono bg-gray-100 dark:bg-[#1E293B] px-1.5 py-0.5 rounded">{log.action}</span>
                    {log.adminId && <span className="ml-2">by {log.adminId.name || log.adminId.email || 'Unknown'}</span>}
                  </p>
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap ml-4">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-[#273449]">Previous</button>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-[#273449]">Next</button>
        </div>
      )}
    </div>
  );
}

function AdminSystemTab() {
  const [status, setStatus] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/system/status').then(r => setStatus(r.data.data)).catch(() => {}),
      api.get('/system/jobs').then(r => setJobs(r.data.data.jobs)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader className="h-8 w-8 animate-spin text-primary-600" /></div>;

  return (
    <div className="space-y-4 max-w-2xl">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9]">System Health</h2>

      <div className="bg-white dark:bg-[#1E293B] rounded-lg border border-gray-200 dark:border-[#334155] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-[#94A3B8] flex items-center"><Database className="h-4 w-4 mr-2" />Database</h3>
        <div className="flex items-center space-x-2">
          <span className={`w-2.5 h-2.5 rounded-full ${status?.dbStatus?.status === 'connected' ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-sm text-gray-600 dark:text-[#64748B]">{status?.dbStatus?.status === 'connected' ? 'Connected' : 'Disconnected'}</span>
        </div>
      </div>

      <div className="bg-white dark:bg-[#1E293B] rounded-lg border border-gray-200 dark:border-[#334155] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-[#94A3B8] flex items-center"><ActivityIcon className="h-4 w-4 mr-2" />Server</h3>
        {status?.memory && (
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div><span className="text-gray-500">RSS</span><p className="font-medium text-gray-900 dark:text-[#F1F5F9]">{status.memory.rss} MB</p></div>
            <div><span className="text-gray-500">Heap Used</span><p className="font-medium text-gray-900 dark:text-[#F1F5F9]">{status.memory.heapUsed} MB</p></div>
            <div><span className="text-gray-500">Heap Total</span><p className="font-medium text-gray-900 dark:text-[#F1F5F9]">{status.memory.heapTotal} MB</p></div>
          </div>
        )}
        {status?.uptime != null && (
          <div className="text-sm"><span className="text-gray-500">Uptime</span><p className="font-medium text-gray-900 dark:text-[#F1F5F9]">{Math.floor(status.uptime / 3600)}h {Math.floor((status.uptime % 3600) / 60)}m</p></div>
        )}
      </div>

      <div className="bg-white dark:bg-[#1E293B] rounded-lg border border-gray-200 dark:border-[#334155] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-[#94A3B8] flex items-center"><Clock className="h-4 w-4 mr-2" />Background Jobs</h3>
        {jobs.map((job) => (
          <div key={job.name} className="flex items-center justify-between py-1.5">
            <span className="text-sm text-gray-700 dark:text-[#94A3B8]">{job.name}</span>
            <div className="flex items-center space-x-2">
              {job.pending != null && <span className="text-xs text-gray-500">{job.pending} pending</span>}
              <span className={`w-2 h-2 rounded-full ${job.status === 'active' || job.status === 'running' ? 'bg-green-500' : job.status === 'idle' ? 'bg-gray-300' : 'bg-yellow-500'}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


