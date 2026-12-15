import { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { Clock, Eye, Search, ServerCrash } from 'lucide-react';
import api from '../../services/api';
import { AdminEmptyState, AdminErrorState, AdminModal } from '../../components/admin/AdminUI';

const LEVEL_STYLES = {
  error: { bg: '#fee2e2', color: '#b91c1c' },
  warn:  { bg: '#fef3c7', color: '#92400e' },
  info:  { bg: '#dbeafe', color: '#1e3a8a' },
};

export default function SystemLogs() {
  const [logs, setLogs]               = useState([]);
  const [levelCounts, setLevelCounts] = useState({ error: 0, warn: 0, info: 0 });
  const [retentionDays, setRetentionDays] = useState(30);
  const [pagination, setPagination]   = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [selected, setSelected]       = useState(null);

  const [filters, setFilters] = useState({
    search:    '',
    level:     'all',
    source:    'all',
    startDate: '',
    endDate:   '',
    page:      1,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/system-logs', {
        params: {
          search:    filters.search || undefined,
          level:     filters.level !== 'all' ? filters.level : undefined,
          source:    filters.source !== 'all' ? filters.source : undefined,
          startDate: filters.startDate || undefined,
          endDate:   filters.endDate || undefined,
          page:      filters.page,
          limit:     25,
        },
      });
      setLogs(res.data.data || []);
      setLevelCounts(res.data.levelCounts || { error: 0, warn: 0, info: 0 });
      setRetentionDays(res.data.retentionDays || 30);
      setPagination(res.data.pagination || { page: 1, limit: 25, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load system logs.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const updateFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value, page: 1 }));
  };

  return (
    <>
      <Helmet>
        <title>System Logs | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              System Logs ({pagination.total})
            </h2>
            <p className="text-sm text-slate-500">
              Technical backend errors, database alerts, failed API requests, and upload warnings.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-[#1e3a8a]" />
            Auto-rotation: {retentionDays}-day TTL
          </span>
        </div>

        {/* Level Summary Badges */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-xl font-heading font-bold text-red-700">{levelCounts.error}</p>
            <p className="text-xs text-slate-500">Errors</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-xl font-heading font-bold text-amber-700">{levelCounts.warn}</p>
            <p className="text-xs text-slate-500">Warnings</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-xl font-heading font-bold text-[#1e3a8a]">{levelCounts.info}</p>
            <p className="text-xs text-slate-500">Info Events</p>
          </div>
        </div>

        {error && <AdminErrorState message={error} onRetry={load} />}

        {/* Search & Filters */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Search message or API path..."
              aria-label="Search system logs"
              className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            />
          </div>

          <select
            value={filters.level}
            onChange={(e) => updateFilter('level', e.target.value)}
            aria-label="Filter by log level"
            className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All Levels</option>
            <option value="error">Error</option>
            <option value="warn">Warning</option>
            <option value="info">Info</option>
          </select>

          <select
            value={filters.source}
            onChange={(e) => updateFilter('source', e.target.value)}
            aria-label="Filter by source"
            className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All Sources</option>
            <option value="api">API</option>
            <option value="database">Database</option>
            <option value="upload">Uploads</option>
            <option value="backup">Backup</option>
            <option value="auth">Auth</option>
            <option value="app">App</option>
          </select>

          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => updateFilter('startDate', e.target.value)}
            aria-label="Start date"
            className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => updateFilter('endDate', e.target.value)}
            aria-label="End date"
            className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          />
        </div>

        {/* Logs Table */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <AdminEmptyState
            icon={ServerCrash}
            title="No system errors or warnings"
            description="Technical errors, failed requests, and upload warnings will appear here automatically."
          />
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Request</th>
                  <th className="py-3 px-4">Message</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((log) => {
                  const tone = LEVEL_STYLES[log.level] || LEVEL_STYLES.info;
                  return (
                    <tr key={log._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className="px-2 py-0.5 rounded-full font-bold uppercase text-[10px]"
                          style={{ backgroundColor: tone.bg, color: tone.color }}
                        >
                          {log.level}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700 uppercase text-[11px]">
                        {log.source}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {log.method || log.path ? `${log.method} ${log.path}` : '—'}
                        {log.statusCode ? ` (${log.statusCode})` : ''}
                      </td>
                      <td className="py-3 px-4 text-slate-800 max-w-sm truncate">{log.message}</td>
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
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Page {pagination.page} of {pagination.totalPages}</span>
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

        {selected && (
          <AdminModal title="System Event Details" onClose={() => setSelected(null)}>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ['Log ID', selected._id],
                ['Timestamp', new Date(selected.createdAt).toLocaleString()],
                ['Level', selected.level?.toUpperCase()],
                ['Source', selected.source?.toUpperCase()],
                ['HTTP Request', selected.method || selected.path ? `${selected.method} ${selected.path}` : 'N/A'],
                ['Status Code', selected.statusCode ?? 'N/A'],
              ].map(([k, v]) => (
                <div key={k} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <dt className="font-semibold text-slate-500">{k}</dt>
                  <dd className="mt-0.5 font-mono text-slate-900 break-all">{v}</dd>
                </div>
              ))}
              <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="font-semibold text-slate-500">Sanitized Message</dt>
                <dd className="mt-1 text-slate-900 text-sm break-words">{selected.message}</dd>
              </div>
            </dl>
          </AdminModal>
        )}
      </div>
    </>
  );
}
