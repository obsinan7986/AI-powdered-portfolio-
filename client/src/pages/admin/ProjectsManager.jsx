import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FolderKanban,
  ImagePlus,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import api from '../../services/api';
import { resolveMediaUrl } from '../../utils/media';
import {
  AdminConfirmButton,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
} from '../../components/admin/AdminUI';

export const PROJECT_CATEGORY_OPTIONS = [
  { value: 'fullstack', label: 'Full-Stack'     },
  { value: 'frontend',  label: 'Frontend'       },
  { value: 'backend',   label: 'Backend'        },
  { value: 'iot',       label: 'IoT / Hardware' },
  { value: 'design',    label: 'Design'         },
  { value: 'other',     label: 'Other'          },
];

const CATEGORY_LABELS = Object.fromEntries(
  PROJECT_CATEGORY_OPTIONS.map((opt) => [opt.value, opt.label])
);

const EMPTY_FORM = {
  title: '',
  slug: '',
  shortDescription: '',
  description: '',
  image: '/images/placeholder.svg',
  techStack: '',
  githubUrl: '',
  liveUrl: '',
  category: 'fullstack',
  featured: false,
  published: true,
  order: 0,
};

function isValidOptionalUrl(value) {
  if (!value || !value.trim()) return true;
  const trimmed = value.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function ProjectsManager() {
  const { refreshOverview } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const thumbInputRef = useRef(null);

  const [projects, setProjects] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Search & filter state
  const [query, setQuery]                   = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter]     = useState('all');

  // Form modal state
  const [showForm, setShowForm]     = useState(false);
  const [editItem, setEditItem]     = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving]         = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [formMsg, setFormMsg]       = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/projects');
      setProjects(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = useCallback(() => {
    const nextOrder = projects.length > 0 ? Math.max(...projects.map((p) => p.order || 0)) + 1 : 0;
    setForm({ ...EMPTY_FORM, order: nextOrder });
    setEditItem(null);
    setFieldErrors({});
    setFormMsg('');
    setShowForm(true);
  }, [projects]);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openNew();
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, openNew]);

  const openEdit = (p) => {
    setForm({
      title:            p.title || '',
      slug:             p.slug || '',
      shortDescription: p.shortDescription || '',
      description:      p.description || '',
      image:            p.image || '/images/placeholder.svg',
      techStack:        Array.isArray(p.techStack) ? p.techStack.join(', ') : p.techStack || '',
      githubUrl:        p.githubUrl || '',
      liveUrl:          p.liveUrl || '',
      category:         p.category || 'fullstack',
      featured:         Boolean(p.featured),
      published:        p.published !== false,
      order:            p.order ?? 0,
    });
    setEditItem(p);
    setFieldErrors({});
    setFormMsg('');
    setShowForm(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormMsg('Only JPEG, PNG, and WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormMsg('Thumbnail image must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    setFormMsg('');
    try {
      const fd = new FormData();
      fd.append('purpose', 'project');
      fd.append('image', file);
      const res = await api.post('/admin/media', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, image: res.data.data.url }));
    } catch (err) {
      setFormMsg(err.response?.data?.error || 'Failed to upload project thumbnail.');
    } finally {
      setUploading(false);
    }
  };

  const validateForm = (vals) => {
    const errs = {};
    if (!vals.title.trim()) errs.title = 'Project title is required.';
    if (!vals.shortDescription.trim()) errs.shortDescription = 'Short description is required.';
    if (!vals.description.trim()) errs.description = 'Full description is required.';
    if (!isValidOptionalUrl(vals.githubUrl)) errs.githubUrl = 'GitHub URL must start with http:// or https://.';
    if (!isValidOptionalUrl(vals.liveUrl)) errs.liveUrl = 'Live demo URL must start with http:// or https://.';
    if (!isValidOptionalUrl(vals.image)) errs.image = 'Image must be a valid URL or / path.';
    return errs;
  };

  const save = async (e) => {
    e.preventDefault();
    setFormMsg('');
    const errs = validateForm(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFormMsg('Please complete all required fields.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title:            form.title.trim(),
        slug:             form.slug.trim(),
        shortDescription: form.shortDescription.trim(),
        description:      form.description.trim(),
        image:            form.image.trim() || '/images/placeholder.svg',
        techStack:        typeof form.techStack === 'string'
          ? form.techStack.split(',').map((s) => s.trim()).filter(Boolean)
          : form.techStack || [],
        githubUrl:        form.githubUrl.trim(),
        liveUrl:          form.liveUrl.trim(),
        category:         form.category,
        featured:         Boolean(form.featured),
        published:        Boolean(form.published),
        order:            Number(form.order) || 0,
      };

      if (editItem) {
        await api.put(`/admin/projects/${editItem._id}`, payload);
        setFeedback({ type: 'success', text: `Updated project "${payload.title}".` });
      } else {
        await api.post('/admin/projects', payload);
        setFeedback({ type: 'success', text: `Created project "${payload.title}".` });
      }

      setShowForm(false);
      await load();
      refreshOverview?.();
    } catch (err) {
      setFormMsg(err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Error saving project.');
    } finally {
      setSaving(false);
    }
  };

  const quickUpdateField = async (project, patch, successText) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.put(`/admin/projects/${project._id}`, {
        title:            project.title,
        slug:             project.slug,
        shortDescription: project.shortDescription || project.description?.slice(0, 220) || '',
        description:      project.description,
        image:            project.image,
        techStack:        project.techStack || [],
        githubUrl:        project.githubUrl || '',
        liveUrl:          project.liveUrl || '',
        category:         project.category,
        featured:         Boolean(project.featured),
        published:        project.published !== false,
        order:            project.order ?? 0,
        ...patch,
      });
      setFeedback({ type: 'success', text: successText });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update project.' });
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
      await api.patch('/admin/projects/reorder', { items });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to reorder projects.' });
    }
  };

  const del = async (project) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/admin/projects/${project._id}`);
      setFeedback({ type: 'success', text: `Deleted project "${project.title}".` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Error deleting project.' });
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (q) {
        const haystack = [
          p.title,
          p.shortDescription,
          p.description,
          ...(Array.isArray(p.techStack) ? p.techStack : []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (statusFilter === 'published' && p.published === false) return false;
      if (statusFilter === 'draft' && p.published !== false) return false;
      if (statusFilter === 'featured' && !p.featured) return false;
      return true;
    });
  }, [projects, query, categoryFilter, statusFilter]);

  return (
    <>
      <Helmet>
        <title>Projects Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Projects Management ({projects.length})
            </h2>
            <p className="text-sm text-slate-500">
              Manage project details, thumbnails, featured flags, publication state, and order.
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add New Project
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
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects by title or tech stack..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              aria-label="Search projects"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All Categories</option>
            {PROJECT_CATEGORY_OPTIONS.map((opt) => (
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
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
            <option value="featured">Featured</option>
          </select>
        </div>

        {/* Projects List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <AdminEmptyState
            icon={FolderKanban}
            title="No projects match your filters"
            description="Add a new project or adjust your search and filter criteria."
            action={
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#0f254d]"
              >
                <Plus className="w-4 h-4" />
                Add New Project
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
                    <th className="py-3.5 px-4">Project</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Featured</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((p, idx) => (
                    <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1">
                          <span className="w-6 text-xs font-semibold text-slate-500">{p.order ?? 0}</span>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                            aria-label={`Move ${p.title} up`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveOrder(idx, 1)}
                            disabled={idx === filtered.length - 1}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
                            aria-label={`Move ${p.title} down`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 max-w-md">
                          <img
                            src={resolveMediaUrl(p.image) || '/images/placeholder.svg'}
                            alt={p.title}
                            className="w-16 h-10 rounded-lg object-cover bg-slate-100 border border-slate-200 flex-shrink-0"
                            onError={(e) => {
                              e.currentTarget.src = '/images/placeholder.svg';
                            }}
                          />
                          <div className="min-w-0">
                            <p className="font-heading font-semibold text-slate-900 truncate">{p.title}</p>
                            <p className="text-xs text-slate-500 truncate">
                              {p.shortDescription || p.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                          {CATEGORY_LABELS[p.category] || p.category}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            quickUpdateField(
                              p,
                              { featured: !p.featured },
                              `${p.title} ${!p.featured ? 'marked as featured' : 'removed from featured'}.`
                            )
                          }
                          className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
                            p.featured
                              ? 'bg-blue-100 text-[#1e3a8a] hover:bg-blue-200'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          <Star className="w-3 h-3" />
                          {p.featured ? 'Featured' : 'Standard'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            const nextPublished = p.published === false;
                            quickUpdateField(
                              p,
                              { published: nextPublished },
                              `${p.title} ${nextPublished ? 'published' : 'unpublished (saved as draft)'}.`
                            );
                          }}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${
                            p.published !== false
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          }`}
                        >
                          {p.published !== false ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 transition-colors"
                          >
                            Edit
                          </button>
                          <AdminConfirmButton onConfirm={() => del(p)} label="Delete" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Cards */}
            <div className="lg:hidden space-y-3">
              {filtered.map((p, idx) => (
                <div key={p._id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={resolveMediaUrl(p.image) || '/images/placeholder.svg'}
                      alt={p.title}
                      className="w-20 h-14 rounded-xl object-cover bg-slate-100 border border-slate-200 flex-shrink-0"
                      onError={(e) => {
                        e.currentTarget.src = '/images/placeholder.svg';
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-heading font-semibold text-sm text-slate-900 truncate">{p.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {p.shortDescription || p.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {CATEGORY_LABELS[p.category] || p.category}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        quickUpdateField(
                          p,
                          { published: p.published === false },
                          `${p.title} ${p.published === false ? 'published' : 'moved to draft'}.`
                        )
                      }
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        p.published !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.published !== false ? 'Published' : 'Draft'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        quickUpdateField(
                          p,
                          { featured: !p.featured },
                          `${p.title} ${!p.featured ? 'featured' : 'unfeatured'}.`
                        )
                      }
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        p.featured ? 'bg-blue-100 text-[#1e3a8a]' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {p.featured ? '★ Featured' : 'Standard'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="inline-flex items-center gap-1">
                      <span className="text-xs text-slate-500 mr-1">Order {p.order ?? 0}</span>
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                        aria-label={`Move ${p.title} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrder(idx, 1)}
                        disabled={idx === filtered.length - 1}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-600 disabled:opacity-30"
                        aria-label={`Move ${p.title} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50"
                      >
                        Edit
                      </button>
                      <AdminConfirmButton onConfirm={() => del(p)} label="Delete" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Project Form Modal */}
        {showForm && (
          <AdminModal title={editItem ? 'Edit Project' : 'New Project'} onClose={() => setShowForm(false)}>
            <form onSubmit={save} noValidate className="space-y-4">
              <div>
                <label htmlFor="proj-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Project Title *
                </label>
                <input
                  id="proj-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, title: e.target.value }));
                    if (fieldErrors.title) setFieldErrors((fe) => ({ ...fe, title: '' }));
                  }}
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                    fieldErrors.title ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                  }`}
                  required
                />
                {fieldErrors.title && <p className="text-xs text-red-600 mt-1">{fieldErrors.title}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-category" className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Category *
                  </label>
                  <select
                    id="proj-category"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  >
                    {PROJECT_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="proj-order" className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    id="proj-order"
                    type="number"
                    value={form.order}
                    onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="proj-short-desc" className="text-xs font-semibold text-slate-700">
                    Short Description *
                  </label>
                  <span className="text-[11px] text-slate-400">{form.shortDescription.length}/300</span>
                </div>
                <textarea
                  id="proj-short-desc"
                  rows={2}
                  maxLength={300}
                  value={form.shortDescription}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, shortDescription: e.target.value }));
                    if (fieldErrors.shortDescription) setFieldErrors((fe) => ({ ...fe, shortDescription: '' }));
                  }}
                  placeholder="Concise summary shown on project cards..."
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none resize-none ${
                    fieldErrors.shortDescription ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                  }`}
                  required
                />
                {fieldErrors.shortDescription && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.shortDescription}</p>
                )}
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="proj-full-desc" className="text-xs font-semibold text-slate-700">
                    Full Description *
                  </label>
                  <span className="text-[11px] text-slate-400">{form.description.length}/3000</span>
                </div>
                <textarea
                  id="proj-full-desc"
                  rows={4}
                  maxLength={3000}
                  value={form.description}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, description: e.target.value }));
                    if (fieldErrors.description) setFieldErrors((fe) => ({ ...fe, description: '' }));
                  }}
                  placeholder="Detailed overview shown in the project modal..."
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                    fieldErrors.description ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                  }`}
                  required
                />
                {fieldErrors.description && <p className="text-xs text-red-600 mt-1">{fieldErrors.description}</p>}
              </div>

              {/* Project Image Upload + Path */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveMediaUrl(form.image) || '/images/placeholder.svg'}
                    alt="Thumbnail preview"
                    className="w-20 h-12 rounded-lg object-cover bg-white border border-slate-200 flex-shrink-0"
                    onError={(e) => {
                      e.currentTarget.src = '/images/placeholder.svg';
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700">Project Thumbnail</p>
                    <p className="text-[11px] text-slate-500">Upload JPEG, PNG, or WebP (max 5 MB) or paste path.</p>
                  </div>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                    aria-label="Upload project thumbnail"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => thumbInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                </div>

                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                  placeholder="/images/projects/example.png"
                  aria-label="Project image path or URL"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                />
                {fieldErrors.image && <p className="text-xs text-red-600">{fieldErrors.image}</p>}
              </div>

              <div>
                <label htmlFor="proj-tech" className="block text-xs font-semibold text-slate-700 mb-1">
                  Technologies Used (comma separated)
                </label>
                <input
                  id="proj-tech"
                  type="text"
                  value={form.techStack}
                  onChange={(e) => setForm((f) => ({ ...f, techStack: e.target.value }))}
                  placeholder="React, Node.js, Express, MongoDB"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="proj-github" className="block text-xs font-semibold text-slate-700 mb-1">
                    GitHub URL
                  </label>
                  <input
                    id="proj-github"
                    type="url"
                    value={form.githubUrl}
                    onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))}
                    placeholder="https://github.com/..."
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                      fieldErrors.githubUrl ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                    }`}
                  />
                  {fieldErrors.githubUrl && <p className="text-xs text-red-600 mt-1">{fieldErrors.githubUrl}</p>}
                </div>

                <div>
                  <label htmlFor="proj-live" className="block text-xs font-semibold text-slate-700 mb-1">
                    Live Demo URL
                  </label>
                  <input
                    id="proj-live"
                    type="url"
                    value={form.liveUrl}
                    onChange={(e) => setForm((f) => ({ ...f, liveUrl: e.target.value }))}
                    placeholder="https://..."
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                      fieldErrors.liveUrl ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                    }`}
                  />
                  {fieldErrors.liveUrl && <p className="text-xs text-red-600 mt-1">{fieldErrors.liveUrl}</p>}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.featured)}
                    onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                    className="w-4 h-4 accent-[#0f254d]"
                  />
                  Featured project
                </label>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.published)}
                    onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                    className="w-4 h-4 accent-[#0f254d]"
                  />
                  Published on public portfolio
                </label>
              </div>

              {formMsg && (
                <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5" role="alert">
                  {formMsg}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Create Project'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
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
