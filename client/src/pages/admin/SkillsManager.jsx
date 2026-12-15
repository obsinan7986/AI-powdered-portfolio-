import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowDown, ArrowUp, CheckCircle2, Cpu, Plus, Search } from 'lucide-react';
import api from '../../services/api';
import {
  AdminConfirmButton,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
} from '../../components/admin/AdminUI';

export const SKILL_CATEGORY_OPTIONS = [
  { value: 'frontend',  label: 'Frontend Development'  },
  { value: 'backend',   label: 'Backend Development'   },
  { value: 'languages', label: 'Programming Languages' },
  { value: 'database',  label: 'Database Management'   },
  { value: 'design',    label: 'Graphic Design'        },
  { value: 'tools',     label: 'Development Tools'     },
  { value: 'other',     label: 'Other'                 },
];

const CATEGORY_LABELS = Object.fromEntries(
  SKILL_CATEGORY_OPTIONS.map((opt) => [opt.value, opt.label])
);

const EMPTY_FORM = {
  name: '',
  category: 'frontend',
  hasLevel: false,
  level: 75,
  order: 0,
  enabled: true,
};

export default function SkillsManager() {
  const { refreshOverview } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef(null);

  const [skills, setSkills]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [feedback, setFeedback]       = useState({ type: '', text: '' });

  // Filters
  const [query, setQuery]                   = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter]     = useState('all');

  // Modal & Form
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem]   = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/skills');
      setSkills(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load skills.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = useCallback(() => {
    const nextOrder = skills.length > 0 ? Math.max(...skills.map((s) => s.order || 0)) + 1 : 0;
    setForm({ ...EMPTY_FORM, order: nextOrder });
    setEditItem(null);
    setFormError('');
    setShowModal(true);
  }, [skills]);

  // Support Quick Action: /admin/skills?focus=new
  useEffect(() => {
    if (searchParams.get('focus') === 'new') {
      openNew();
      searchParams.delete('focus');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, openNew]);

  const openEdit = (skill) => {
    setForm({
      name:     skill.name,
      category: skill.category,
      hasLevel: skill.level != null,
      level:    skill.level ?? 75,
      order:    skill.order ?? 0,
      enabled:  skill.enabled !== false,
    });
    setEditItem(skill);
    setFormError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('Skill name is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name:     form.name.trim(),
        category: form.category,
        level:    form.hasLevel ? Number(form.level) : null,
        order:    Number(form.order) || 0,
        enabled:  Boolean(form.enabled),
      };

      if (editItem) {
        await api.put(`/admin/skills/${editItem._id}`, payload);
        setFeedback({ type: 'success', text: `Updated skill "${payload.name}".` });
      } else {
        await api.post('/admin/skills', payload);
        setFeedback({ type: 'success', text: `Added skill "${payload.name}".` });
      }

      setShowModal(false);
      await load();
      refreshOverview?.();
    } catch (err) {
      setFormError(err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Failed to save skill.');
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (skill) => {
    setFeedback({ type: '', text: '' });
    try {
      const nextEnabled = skill.enabled === false;
      await api.put(`/admin/skills/${skill._id}`, {
        name:     skill.name,
        category: skill.category,
        level:    skill.level,
        order:    skill.order ?? 0,
        enabled:  nextEnabled,
      });
      setFeedback({
        type: 'success',
        text: `${skill.name} ${nextEnabled ? 'enabled' : 'disabled'} on public portfolio.`,
      });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update skill status.' });
    }
  };

  const moveOrder = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= filtered.length) return;

    const current = filtered[index];
    const swapWith = filtered[targetIdx];

    const currentOrder = current.order ?? index;
    const swapOrder = swapWith.order ?? targetIdx;

    const items = [
      { id: current._id, order: currentOrder === swapOrder ? targetIdx : swapOrder },
      { id: swapWith._id, order: currentOrder === swapOrder ? index : currentOrder },
    ];

    try {
      await api.patch('/admin/skills/reorder', { items });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to reorder skills.' });
    }
  };

  const del = async (skill) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/admin/skills/${skill._id}`);
      setFeedback({ type: 'success', text: `Deleted skill "${skill.name}".` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to delete skill.' });
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q)) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (statusFilter === 'enabled' && s.enabled === false) return false;
      if (statusFilter === 'disabled' && s.enabled !== false) return false;
      return true;
    });
  }, [skills, query, categoryFilter, statusFilter]);

  return (
    <>
      <Helmet>
        <title>Skills Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Skills Management ({skills.length})
            </h2>
            <p className="text-sm text-slate-500">
              Manage categories, optional proficiency levels, display order, and visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add Skill
          </button>
        </div>

        {feedback.text && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 border ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {error && <AdminErrorState message={error} onRetry={load} />}

        {/* Search & Filters */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills by name..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              aria-label="Search skills"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All Categories</option>
            {SKILL_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="enabled">Enabled</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>

        {/* Table / Cards */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <AdminEmptyState
            icon={Cpu}
            title="No skills match your filters"
            description="Add a new skill or adjust your search and category filters."
            action={
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#0f254d]"
              >
                <Plus className="w-4 h-4" />
                Add Skill
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Order</th>
                    <th className="py-3.5 px-4">Skill</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Proficiency</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((s, idx) => (
                    <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1">
                          <span className="w-7 text-xs font-semibold text-slate-500">{s.order ?? 0}</span>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                            aria-label={`Move ${s.name} up`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, 1)}
                            disabled={idx === filtered.length - 1}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                            aria-label={`Move ${s.name} down`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                          {CATEGORY_LABELS[s.category] || s.category}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {s.level != null ? (
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div className="h-full bg-[#0f254d] rounded-full" style={{ width: `${s.level}%` }} />
                            </div>
                            <span className="text-xs font-medium text-slate-600">{s.level}%</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Not specified</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleEnabled(s)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
                            s.enabled !== false
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                          }`}
                        >
                          {s.enabled !== false ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 transition-colors"
                          >
                            Edit
                          </button>
                          <AdminConfirmButton onConfirm={() => del(s)} label="Delete" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {filtered.map((s, idx) => (
                <div key={s._id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading font-semibold text-sm text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {CATEGORY_LABELS[s.category] || s.category} · Order {s.order ?? 0}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleEnabled(s)}
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        s.enabled !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {s.enabled !== false ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <div className="text-xs text-slate-600">
                    Proficiency: {s.level != null ? `${s.level}%` : 'Not specified'}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                        aria-label={`Move ${s.name} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, 1)}
                        disabled={idx === filtered.length - 1}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                        aria-label={`Move ${s.name} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50"
                      >
                        Edit
                      </button>
                      <AdminConfirmButton onConfirm={() => del(s)} label="Delete" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Add / Edit Skill Modal */}
        {showModal && (
          <AdminModal title={editItem ? 'Edit Skill' : 'Add New Skill'} onClose={() => setShowModal(false)}>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="skill-name-input" className="block text-xs font-semibold text-slate-700 mb-1">
                  Skill Name *
                </label>
                <input
                  id="skill-name-input"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. TypeScript, PHP, MySQL"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="skill-cat-select" className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    id="skill-cat-select"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  >
                    {SKILL_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="skill-order-input" className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    id="skill-order-input"
                    type="number"
                    value={form.order}
                    onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.hasLevel)}
                    onChange={(e) => setForm((f) => ({ ...f, hasLevel: e.target.checked }))}
                    className="w-4 h-4 accent-[#0f254d]"
                  />
                  Include proficiency percentage (optional)
                </label>

                {form.hasLevel && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                      <span>Proficiency Level</span>
                      <span>{form.level}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={form.level}
                      onChange={(e) => setForm((f) => ({ ...f, level: Number(e.target.value) }))}
                      className="w-full accent-[#0f254d]"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.enabled)}
                  onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                  className="w-4 h-4 accent-[#0f254d]"
                />
                Enabled on public portfolio
              </label>

              {formError && (
                <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Add Skill'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </AdminModal>
        )}
      </div>
    </>
  );
}
