import { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Cpu } from 'lucide-react';
import api from '../../services/api';
import { AdminConfirmButton, AdminEmptyState, AdminErrorState } from '../../components/admin/AdminUI';

export default function SkillsManager() {
  const { refreshOverview } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const nameInputRef = useRef(null);

  const [skills, setSkills]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [form, setForm]       = useState({ name: '', category: 'frontend', level: 80 });
  const [editId, setEditId]   = useState(null);
  const [saving, setSaving]   = useState(false);
  const [formMsg, setFormMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/skills');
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

  // Support Quick Action: /admin/skills?focus=new
  useEffect(() => {
    if (searchParams.get('focus') === 'new') {
      nameInputRef.current?.focus();
      searchParams.delete('focus');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormMsg('');
    try {
      if (editId) {
        await api.put(`/admin/skills/${editId}`, form);
      } else {
        await api.post('/admin/skills', form);
      }
      setForm({ name: '', category: 'frontend', level: 80 });
      setEditId(null);
      await load();
      refreshOverview?.();
    } catch (err) {
      setFormMsg(err.response?.data?.error || 'Failed to save skill.');
    } finally {
      setSaving(false);
    }
  };

  const del = async (id) => {
    try {
      await api.delete(`/admin/skills/${id}`);
      await load();
      refreshOverview?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete skill.');
    }
  };

  return (
    <>
      <Helmet>
        <title>Skills Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div>
          <h2 className="font-heading font-bold text-xl text-slate-900">Skills ({skills.length})</h2>
          <p className="text-sm text-slate-500">Manage technical skills and proficiency percentages.</p>
        </div>

        {error && <AdminErrorState message={error} onRetry={load} />}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-2.5">
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-white border border-slate-200 animate-pulse" />
              ))
            ) : skills.length === 0 ? (
              <AdminEmptyState
                icon={Cpu}
                title="No skills recorded"
                description="Use the form to add your first technical skill."
              />
            ) : (
              skills.map((s) => (
                <div
                  key={s._id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{s.name}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {s.category} {s.level != null && `· ${s.level}%`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ name: s.name, category: s.category, level: s.level ?? 80 });
                        setEditId(s._id);
                        setFormMsg('');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 transition-colors"
                    >
                      Edit
                    </button>
                    <AdminConfirmButton onConfirm={() => del(s._id)} label="Delete" />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={save} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <h3 className="font-heading font-bold text-base text-slate-900">
                {editId ? 'Edit Skill' : 'Add New Skill'}
              </h3>

              <div className="flex flex-col gap-1">
                <label htmlFor="skill-name" className="text-xs font-semibold text-slate-700">Name *</label>
                <input
                  ref={nameInputRef}
                  id="skill-name"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. React, TypeScript, Docker"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="skill-category" className="text-xs font-semibold text-slate-700">Category</label>
                <select
                  id="skill-category"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {['frontend', 'backend', 'database', 'design', 'tools', 'other'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="skill-level" className="text-xs font-semibold text-slate-700">
                  Proficiency: {form.level}%
                </label>
                <input
                  id="skill-level"
                  type="range"
                  min="0"
                  max="100"
                  value={form.level}
                  onChange={(e) => setForm((f) => ({ ...f, level: Number(e.target.value) }))}
                  className="w-full accent-[#0f254d]"
                />
              </div>

              {formMsg && (
                <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5" role="alert">
                  {formMsg}
                </p>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editId ? 'Update Skill' : 'Add Skill'}
                </button>
                {editId && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ name: '', category: 'frontend', level: 80 });
                      setEditId(null);
                      setFormMsg('');
                    }}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
