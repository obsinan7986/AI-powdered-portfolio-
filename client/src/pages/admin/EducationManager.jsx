import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowDown, ArrowUp, CheckCircle2, GraduationCap, Plus, Search } from 'lucide-react';
import api from '../../services/api';
import {
  AdminConfirmButton,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
} from '../../components/admin/AdminUI';

const EMPTY_FORM = {
  institution: '',
  degree: '',
  department: '',
  academicLevel: '',
  location: '',
  startYear: '',
  graduationYear: '',
  description: '',
  status: 'current',
  published: true,
  order: 0,
};

export default function EducationManager() {
  const { refreshOverview } = useOutletContext() || {};

  const [records, setRecords]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Search & filters
  const [query, setQuery]               = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [visFilter, setVisFilter]       = useState('all');

  // Modal state
  const [showModal, setShowModal]     = useState(false);
  const [editItem, setEditItem]       = useState(null);
  const [form, setForm]               = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving]           = useState(false);
  const [formError, setFormError]     = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/education');
      setRecords(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load education records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    const nextOrder = records.length > 0 ? Math.max(...records.map((r) => r.order || 0)) + 1 : 0;
    setForm({ ...EMPTY_FORM, order: nextOrder });
    setEditItem(null);
    setFieldErrors({});
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (item) => {
    setForm({
      institution:    item.institution || '',
      degree:         item.degree || '',
      department:     item.department || '',
      academicLevel:  item.academicLevel || '',
      location:       item.location || '',
      startYear:      item.startYear || '',
      graduationYear: item.graduationYear || '',
      description:    item.description || '',
      status:         item.status || 'current',
      published:      item.published !== false,
      order:          item.order ?? 0,
    });
    setEditItem(item);
    setFieldErrors({});
    setFormError('');
    setShowModal(true);
  };

  const validate = (vals) => {
    const errs = {};
    if (!vals.institution.trim()) errs.institution = 'Institution name is required.';
    if (!vals.degree.trim()) errs.degree = 'Degree is required.';
    if (!vals.startYear.trim()) errs.startYear = 'Start year is required.';
    return errs;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFormError('Please complete all required fields.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        institution:    form.institution.trim(),
        degree:         form.degree.trim(),
        department:     form.department.trim(),
        academicLevel:  form.academicLevel.trim(),
        location:       form.location.trim(),
        startYear:      form.startYear.trim(),
        graduationYear: form.graduationYear.trim(),
        description:    form.description.trim(),
        status:         form.status,
        published:      Boolean(form.published),
        order:          Number(form.order) || 0,
      };

      if (editItem) {
        await api.put(`/admin/education/${editItem._id}`, payload);
        setFeedback({ type: 'success', text: `Updated "${payload.degree}" at ${payload.institution}.` });
      } else {
        await api.post('/admin/education', payload);
        setFeedback({ type: 'success', text: `Added "${payload.degree}" at ${payload.institution}.` });
      }

      setShowModal(false);
      await load();
      refreshOverview?.();
    } catch (err) {
      setFormError(err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Failed to save education record.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (item) => {
    setFeedback({ type: '', text: '' });
    try {
      const nextPublished = item.published === false;
      await api.put(`/admin/education/${item._id}`, {
        institution:    item.institution,
        degree:         item.degree,
        department:     item.department || '',
        academicLevel:  item.academicLevel || '',
        location:       item.location || '',
        startYear:      item.startYear,
        graduationYear: item.graduationYear || '',
        description:    item.description || '',
        status:         item.status || 'current',
        published:      nextPublished,
        order:          item.order ?? 0,
      });
      setFeedback({
        type: 'success',
        text: `${item.institution} ${nextPublished ? 'published' : 'hidden from public portfolio'}.`,
      });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update visibility.' });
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
      await api.patch('/admin/education/reorder', { items });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to reorder education records.' });
    }
  };

  const del = async (item) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/admin/education/${item._id}`);
      setFeedback({ type: 'success', text: `Deleted "${item.degree}" at ${item.institution}.` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to delete education record.' });
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (q) {
        const hay = [r.institution, r.degree, r.department, r.academicLevel, r.location]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (visFilter === 'published' && r.published === false) return false;
      if (visFilter === 'draft' && r.published !== false) return false;
      return true;
    });
  }, [records, query, statusFilter, visFilter]);

  return (
    <>
      <Helmet>
        <title>Education Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Education Management ({records.length})
            </h2>
            <p className="text-sm text-slate-500">
              Manage academic degrees, institutions, timelines, and display order.
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add Education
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

        {/* Search & Filter Bar */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by institution, degree, or department..."
              aria-label="Search education records"
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by study status"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="current">Current</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={visFilter}
            onChange={(e) => setVisFilter(e.target.value)}
            aria-label="Filter by publication status"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All Visibility</option>
            <option value="published">Published</option>
            <option value="draft">Hidden / Draft</option>
          </select>
        </div>

        {/* Table / Cards */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <AdminEmptyState
            icon={GraduationCap}
            title="No education records found"
            description="Add your current or past education details to display on your portfolio."
            action={
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#0f254d]"
              >
                <Plus className="w-4 h-4" />
                Add Education
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Order</th>
                    <th className="py-3.5 px-4">Degree &amp; Department</th>
                    <th className="py-3.5 px-4">Institution</th>
                    <th className="py-3.5 px-4">Timeline</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Visibility</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((item, idx) => (
                    <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1">
                          <span className="w-6 text-xs font-semibold text-slate-500">{item.order ?? 0}</span>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                            aria-label={`Move ${item.institution} up`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, 1)}
                            disabled={idx === filtered.length - 1}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                            aria-label={`Move ${item.institution} down`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-heading font-semibold text-slate-900">{item.degree}</p>
                        {item.department && <p className="text-xs text-slate-500">{item.department}</p>}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800">{item.institution}</p>
                        {item.academicLevel && <p className="text-xs text-slate-500">{item.academicLevel}</p>}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {item.startYear} — {item.graduationYear || 'Present'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                            item.status === 'current'
                              ? 'bg-blue-100 text-[#1e3a8a]'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => togglePublished(item)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
                            item.published !== false
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          }`}
                        >
                          {item.published !== false ? 'Published' : 'Hidden'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100"
                          >
                            Edit
                          </button>
                          <AdminConfirmButton onConfirm={() => del(item)} label="Delete" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden space-y-3">
              {filtered.map((item, idx) => (
                <div key={item._id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading font-semibold text-sm text-slate-900">
                        {item.degree}{item.department ? ` — ${item.department}` : ''}
                      </p>
                      <p className="text-xs font-medium text-[#1e3a8a] mt-0.5">{item.institution}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.startYear} — {item.graduationYear || 'Present'}
                        {item.academicLevel ? ` · ${item.academicLevel}` : ''}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                        item.status === 'current' ? 'bg-blue-100 text-[#1e3a8a]' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, 1)}
                        disabled={idx === filtered.length - 1}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePublished(item)}
                        className={`text-[11px] font-semibold px-2 py-1 rounded-lg ${
                          item.published !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.published !== false ? 'Published' : 'Hidden'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50"
                      >
                        Edit
                      </button>
                      <AdminConfirmButton onConfirm={() => del(item)} label="Delete" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Add / Edit Education Modal */}
        {showModal && (
          <AdminModal title={editItem ? 'Edit Education Record' : 'Add Education Record'} onClose={() => setShowModal(false)}>
            <form onSubmit={handleSave} noValidate className="space-y-4">
              <div>
                <label htmlFor="edu-inst" className="block text-xs font-semibold text-slate-700 mb-1">
                  Institution Name *
                </label>
                <input
                  id="edu-inst"
                  type="text"
                  value={form.institution}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, institution: e.target.value }));
                    if (fieldErrors.institution) setFieldErrors((fe) => ({ ...fe, institution: '' }));
                  }}
                  placeholder="Haramaya University"
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                    fieldErrors.institution ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                  }`}
                  required
                />
                {fieldErrors.institution && <p className="text-xs text-red-600 mt-1">{fieldErrors.institution}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edu-degree" className="block text-xs font-semibold text-slate-700 mb-1">
                    Degree *
                  </label>
                  <input
                    id="edu-degree"
                    type="text"
                    value={form.degree}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, degree: e.target.value }));
                      if (fieldErrors.degree) setFieldErrors((fe) => ({ ...fe, degree: '' }));
                    }}
                    placeholder="Bachelor of Science (B.Sc.)"
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                      fieldErrors.degree ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                    }`}
                    required
                  />
                  {fieldErrors.degree && <p className="text-xs text-red-600 mt-1">{fieldErrors.degree}</p>}
                </div>

                <div>
                  <label htmlFor="edu-dept" className="block text-xs font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    id="edu-dept"
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                    placeholder="Computer Science"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edu-level" className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Level
                  </label>
                  <input
                    id="edu-level"
                    type="text"
                    value={form.academicLevel}
                    onChange={(e) => setForm((f) => ({ ...f, academicLevel: e.target.value }))}
                    placeholder="Third-Year Student"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="edu-loc" className="block text-xs font-semibold text-slate-700 mb-1">
                    Location / College
                  </label>
                  <input
                    id="edu-loc"
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="College of Computing and Informatics, Ethiopia"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edu-start" className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Year *
                  </label>
                  <input
                    id="edu-start"
                    type="text"
                    value={form.startYear}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, startYear: e.target.value }));
                      if (fieldErrors.startYear) setFieldErrors((fe) => ({ ...fe, startYear: '' }));
                    }}
                    placeholder="2024"
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                      fieldErrors.startYear ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                    }`}
                    required
                  />
                  {fieldErrors.startYear && <p className="text-xs text-red-600 mt-1">{fieldErrors.startYear}</p>}
                </div>

                <div>
                  <label htmlFor="edu-grad" className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected / Graduation Year
                  </label>
                  <input
                    id="edu-grad"
                    type="text"
                    value={form.graduationYear}
                    onChange={(e) => setForm((f) => ({ ...f, graduationYear: e.target.value }))}
                    placeholder="2026/2027 G.C. (2019 E.C.)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edu-status" className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    id="edu-status"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  >
                    <option value="current">Current (In Progress)</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="edu-order" className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    id="edu-order"
                    type="number"
                    value={form.order}
                    onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edu-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                  Academic Description
                </label>
                <textarea
                  id="edu-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Coursework, honors, projects, and academic highlights..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.published)}
                  onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                  className="w-4 h-4 accent-[#0f254d]"
                />
                Published on public portfolio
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
                  {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Add Education'}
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
