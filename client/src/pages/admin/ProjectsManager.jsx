import { useState, useEffect, useCallback } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FolderKanban, Plus, Star } from 'lucide-react';
import api from '../../services/api';
import {
  AdminConfirmButton,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
} from '../../components/admin/AdminUI';

export default function ProjectsManager() {
  const { refreshOverview } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [editItem, setEditItem] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]         = useState({});
  const [saving, setSaving]     = useState(false);
  const [formMsg, setFormMsg]   = useState('');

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
    setForm({ category: 'fullstack', featured: false, published: true });
    setEditItem(null);
    setFormMsg('');
    setShowForm(true);
  }, []);

  // Support Quick Action: /admin/projects?action=new
  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openNew();
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, openNew]);

  const openEdit = (p) => {
    setForm({
      ...p,
      published: p.published !== false,
      techStack: Array.isArray(p.techStack) ? p.techStack.join(', ') : p.techStack || '',
    });
    setEditItem(p);
    setFormMsg('');
    setShowForm(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormMsg('');
    try {
      const payload = {
        ...form,
        techStack: typeof form.techStack === 'string'
          ? form.techStack.split(',').map((s) => s.trim()).filter(Boolean)
          : form.techStack || [],
      };
      if (editItem) {
        await api.put(`/admin/projects/${editItem._id}`, payload);
      } else {
        await api.post('/admin/projects', payload);
      }
      await load();
      refreshOverview?.();
      setShowForm(false);
    } catch (err) {
      setFormMsg(err.response?.data?.error || 'Error saving project.');
    } finally {
      setSaving(false);
    }
  };

  const del = async (id) => {
    try {
      await api.delete(`/admin/projects/${id}`);
      await load();
      refreshOverview?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Error deleting project.');
    }
  };

  return (
    <>
      <Helmet>
        <title>Projects Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Projects ({projects.length})
            </h2>
            <p className="text-sm text-slate-500">Add, edit, publish, or remove portfolio projects.</p>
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

        {error && <AdminErrorState message={error} onRetry={load} />}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <AdminEmptyState
            icon={FolderKanban}
            title="No projects found"
            description="Create your first portfolio project to showcase your work."
            action={
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#0f254d]"
              >
                <Plus className="w-4 h-4" />
                Add Project
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {projects.map((p) => (
              <div
                key={p._id}
                className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-heading font-semibold text-sm text-slate-900 truncate">{p.title}</p>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 capitalize">
                      {p.category}
                    </span>
                    {p.published === false ? (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        Draft
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Published
                      </span>
                    )}
                    {p.featured && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#1e3a8a]">
                        <Star className="w-3 h-3" />
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">{p.description}</p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 transition-colors"
                  >
                    Edit
                  </button>
                  <AdminConfirmButton onConfirm={() => del(p._id)} label={`Delete`} />
                </div>
              </div>
            ))}
          </div>
        )}

        {showForm && (
          <AdminModal title={editItem ? 'Edit Project' : 'New Project'} onClose={() => setShowForm(false)}>
            <form onSubmit={save} className="space-y-4">
              {[
                ['title', 'Title *'],
                ['slug', 'Slug'],
                ['liveUrl', 'Live URL'],
                ['githubUrl', 'GitHub URL'],
                ['image', 'Image Path'],
              ].map(([key, lbl]) => (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-700">{lbl}</label>
                  <input
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                    value={form[key] || ''}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    required={key === 'title'}
                  />
                </div>
              ))}

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700">Description *</label>
                <textarea
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none resize-none"
                  value={form.description || ''}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700">Tech Stack (comma separated)</label>
                <input
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  value={form.techStack || ''}
                  onChange={(e) => setForm((f) => ({ ...f, techStack: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-700">Category</label>
                  <select
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                    value={form.category || 'fullstack'}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {['fullstack', 'frontend', 'design', 'other'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700 sm:mt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.featured)}
                    onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                    className="w-4 h-4 accent-[#0f254d]"
                  />
                  Featured
                </label>

                <label className="flex items-center gap-2 text-sm text-slate-700 sm:mt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.published !== false}
                    onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                    className="w-4 h-4 accent-[#0f254d]"
                  />
                  Published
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
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Project'}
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
