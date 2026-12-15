import { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { ClipboardList, Download, Eye, Lock, Search } from 'lucide-react';
import api from '../../services/api';
import { resolveMediaUrl } from '../../utils/media';
import { AdminEmptyState, AdminErrorState, AdminModal } from '../../components/admin/AdminUI';

export default function AuditLogs() {
  const [logs, setLogs]         = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [filterOpts, setFilterOpts] = useState({ modules: [], actions: [], admins: [] });
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [selected, setSelected] = useState(null);

  const [filters, setFilters] = useState({
    search:    '',
    module:    'all',
    action:    'all',
    result:    'all',
    adminId:   'all',
    startDate: '',
    endDate:   '',
    page:      1,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/audit-logs', {
        params: {
          search:    filters.search || undefined,
          module:    filters.module !== 'all' ? filters.module : undefined,
          action:    filters.action !== 'all' ? filters.action : undefined,
          result:    filters.result !== 'all' ? filters.result : undefined,
          adminId:   filters.adminId !== 'all' ? filters.adminId : undefined,
          startDate: filters.startDate || undefined,
          endDate:   filters.endDate || undefined,
          page:      filters.page,
          limit:     20,
        },
      });
      setLogs(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
      if (res.data.filterOptions) setFilterOpts(res.data.filterOptions);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const buildExportUrl = () => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.module !== 'all') params.set('module', filters.module);
    if (filters.action !== 'all') params.set('action', filters.action);
    if (filters.result !== 'all') params.set('result', filters.result);
    if (filters.adminId !== 'all') params.set('adminId', filters.adminId);
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
    const qs = params.toString();
    return resolveMediaUrl(`/api/admin/audit-logs/export${qs ? `?${qs}` : ''}`);
  };

  const updateFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value, page: 1 }));
  };

  return (
    <>
      <Helmet>
        <title>Audit Logs | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Audit Logs ({pagination.total})
            </h2>
            <p className="text-sm text-slate-500">
              Append-only record of all security and administrative actions.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              Immutable
            </span>
            <a
              href={buildExportUrl()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </a>
          </div>
        </div>

        {error && <AdminErrorState message={error} onRetry={load} />}

        {/* Filters */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search action or description..."
                aria-label="Search audit logs"
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <select
              value={filters.module}
              onChange={(e) => updateFilter('module', e.target.value)}
              aria-label="Filter by module"
              className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            >
              <option value="all">All Modules</option>
              {filterOpts.modules.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            <select
              value={filters.action}
              onChange={(e) => updateFilter('action', e.target.value)}
              aria-label="Filter by action"
              className="md:col-span-3 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            >
              <option value="all">All Actions</option>
              {filterOpts.actions.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>

            <select
              value={filters.result}
              onChange={(e) => updateFilter('result', e.target.value)}
              aria-label="Filter by result"
              className="md:col-span-3 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            >
              <option value="all">All Results</option>
              <option value="success">Success</option>
              <option value="failure">Failure</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={filters.adminId}
              onChange={(e) => updateFilter('adminId', e.target.value)}
              aria-label="Filter by administrator"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            >
              <option value="all">All Administrators</option>
              {filterOpts.admins.map((a) => (
                <option key={a._id} value={a._id}>{a.name} ({a.email})</option>
              ))}
            </select>

            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => updateFilter('startDate', e.target.value)}
              aria-label="Start date"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => updateFilter('endDate', e.target.value)}
              aria-label="End date"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            />
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <AdminEmptyState
            icon={ClipboardList}
            title="No audit logs found"
            description="Adjust your filters or perform administrative actions to view audit entries."
          />
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Admin</th>
                  <th className="py-3 px-4">Module</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                      {log.actorName || 'Administrator'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold capitalize">
                        {log.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#1e3a8a] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                          log.result === 'failure'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {log.result || 'success'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">{log.summary}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Detail Modal */}
        {selected && (
          <AdminModal title="Audit Log Details" onClose={() => setSelected(null)}>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ['Log ID', selected._id],
                ['Timestamp', new Date(selected.createdAt).toLocaleString()],
                ['Administrator ID', selected.adminId || 'N/A'],
                ['Actor', selected.actorName],
                ['Module', selected.category],
                ['Action Type', selected.action],
                ['Result', selected.result || 'success'],
                ['IP Address', selected.ip || 'Not recorded'],
                ['Affected Entity', selected.entity || 'N/A'],
                ['Affected Record ID', selected.entityId || 'N/A'],
              ].map(([k, v]) => (
                <div key={k} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <dt className="font-semibold text-slate-500">{k}</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 break-all">{v}</dd>
                </div>
              ))}
              <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="font-semibold text-slate-500">Description</dt>
                <dd className="mt-1 text-slate-900 text-sm">{selected.summary}</dd>
              </div>
            </dl>
          </AdminModal>
        )}
      </div>
    </>
  );
}
