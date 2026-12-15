import { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { Activity, Search } from 'lucide-react';
import api from '../../services/api';
import { AdminEmptyState, AdminErrorState } from '../../components/admin/AdminUI';

const CATEGORIES = [
  { value: 'all',         label: 'All Categories' },
  { value: 'project',     label: 'Projects'       },
  { value: 'skill',       label: 'Skills'         },
  { value: 'profile',     label: 'Profile'        },
  { value: 'education',   label: 'Education'      },
  { value: 'certificate', label: 'Certificates'   },
  { value: 'cv',          label: 'CV Management'  },
  { value: 'message',     label: 'Messages'       },
  { value: 'auth',        label: 'Login & Logout' },
  { value: 'settings',    label: 'Settings'       },
  { value: 'security',    label: 'Security'       },
  { value: 'backup',      label: 'Backup'         },
];

export default function ActivityLogs() {
  const [items, setItems]           = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');

  const [filters, setFilters] = useState({
    search:    '',
    category:  'all',
    startDate: '',
    endDate:   '',
    page:      1,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/activity-logs', {
        params: {
          search:    filters.search || undefined,
          category:  filters.category !== 'all' ? filters.category : undefined,
          startDate: filters.startDate || undefined,
          endDate:   filters.endDate || undefined,
          page:      filters.page,
          limit:     25,
        },
      });
      setItems(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, limit: 25, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load activity logs.');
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
        <title>Activity Logs | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div>
          <h2 className="font-heading font-bold text-xl text-slate-900">
            Activity Logs ({pagination.total})
          </h2>
          <p className="text-sm text-slate-500">
            Chronological administrative timeline sourced directly from verified audit events.
          </p>
        </div>

        {error && <AdminErrorState message={error} onRetry={load} />}

        {/* Search & Filters */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Search activity description or admin..."
              aria-label="Search activity logs"
              className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            aria-label="Filter by category"
            className="md:col-span-3 px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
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

        {/* Chronological Timeline */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <AdminEmptyState
            icon={Activity}
            title="No activities recorded for this filter"
            description="Administrative updates will appear here in chronological order."
          />
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 p-6">
            <ol className="relative border-l-2 border-slate-200 ml-3 space-y-6">
              {items.map((item) => (
                <li key={item._id} className="pl-6 relative">
                  <span
                    className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 border-white ${
                      item.result === 'failure' ? 'bg-red-500' : 'bg-[#0f254d]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.summary}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1e3a8a] font-semibold capitalize">
                          {item.category}
                        </span>
                        <span>by {item.actorName || 'Administrator'}</span>
                        <span className="font-mono text-[11px] text-slate-400">({item.action})</span>
                      </div>
                    </div>
                    <time className="text-xs text-slate-400 flex-shrink-0">
                      {new Date(item.createdAt).toLocaleString()}
                    </time>
                  </div>
                </li>
              ))}
            </ol>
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
      </div>
    </>
  );
}
