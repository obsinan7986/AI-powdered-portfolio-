import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import api from '../../services/api';
import { resolveMediaUrl } from '../../utils/media';
import {
  AdminConfirmButton,
  AdminEmptyState,
  AdminErrorState,
  AdminModal,
} from '../../components/admin/AdminUI';

const EMPTY_FORM = {
  title: '',
  subtitle: '',
  issuer: '',
  orgDetails: '',
  issueDate: '',
  credentialId: '',
  verifyUrl: '',
  description: '',
  fileUrl: '',
  fileMediaId: null,
  fileType: 'none',
  fileName: '',
  color: '#1e3a8a',
  emoji: '🏆',
  published: true,
  order: 0,
};

function isValidOptionalUrl(value) {
  if (!value || !value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function CertificatesManager() {
  const { refreshOverview } = useOutletContext() || {};
  const fileInputRef = useRef(null);

  const [certs, setCerts]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Search & filter state
  const [query, setQuery]           = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [visFilter, setVisFilter]   = useState('all');

  // Add/Edit Modal
  const [showModal, setShowModal]         = useState(false);
  const [editItem, setEditItem]           = useState(null);
  const [form, setForm]                   = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors]     = useState({});
  const [saving, setSaving]               = useState(false);
  const [uploading, setUploading]         = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formError, setFormError]         = useState('');

  // Preview Modal
  const [previewCert, setPreviewCert] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/certificates');
      setCerts(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load certificates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    const nextOrder = certs.length > 0 ? Math.max(...certs.map((c) => c.order || 0)) + 1 : 0;
    setForm({ ...EMPTY_FORM, order: nextOrder });
    setEditItem(null);
    setFieldErrors({});
    setFormError('');
    setUploadProgress(0);
    setShowModal(true);
  };

  const openEdit = (cert) => {
    setForm({
      title:        cert.title || '',
      subtitle:     cert.subtitle || '',
      issuer:       cert.issuer || '',
      orgDetails:   cert.orgDetails || '',
      issueDate:    cert.issueDate || '',
      credentialId: cert.credentialId || '',
      verifyUrl:    cert.verifyUrl || '',
      description:  cert.description || '',
      fileUrl:      cert.fileUrl || '',
      fileMediaId:  cert.fileMediaId || null,
      fileType:     cert.fileType || 'none',
      fileName:     cert.fileName || '',
      color:        cert.color || '#1e3a8a',
      emoji:        cert.emoji || '🏆',
      published:    cert.published !== false,
      order:        cert.order ?? 0,
    });
    setEditItem(cert);
    setFieldErrors({});
    setFormError('');
    setUploadProgress(0);
    setShowModal(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowed = ['application/pdf', 'image/png', 'image/jpeg'];
    if (!allowed.includes(file.type)) {
      setFormError('Only PDF, PNG, and JPG/JPEG files are supported.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError('Certificate file must be 10 MB or smaller.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setFormError('');

    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/admin/certificates/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });

      const uploaded = res.data.data;
      setForm((prev) => ({
        ...prev,
        fileUrl:     uploaded.url,
        fileMediaId: uploaded.id,
        fileType:    uploaded.fileType,
        fileName:    uploaded.fileName,
      }));
      setUploadProgress(100);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to upload certificate file.');
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const validate = (vals) => {
    const errs = {};
    if (!vals.title.trim()) errs.title = 'Certificate title is required.';
    if (!vals.issuer.trim()) errs.issuer = 'Issuing organization is required.';
    if (!vals.issueDate.trim()) errs.issueDate = 'Issue date is required.';
    if (!isValidOptionalUrl(vals.verifyUrl)) errs.verifyUrl = 'Verification URL must start with http:// or https://.';
    return errs;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFormError('Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title:        form.title.trim(),
        subtitle:     form.subtitle.trim(),
        issuer:       form.issuer.trim(),
        orgDetails:   form.orgDetails.trim(),
        issueDate:    form.issueDate.trim(),
        credentialId: form.credentialId.trim(),
        verifyUrl:    form.verifyUrl.trim(),
        description:  form.description.trim(),
        fileUrl:      form.fileUrl || '',
        fileMediaId:  form.fileMediaId || null,
        fileType:     form.fileType || 'none',
        fileName:     form.fileName || '',
        color:        form.color || '#1e3a8a',
        emoji:        form.emoji || '🏆',
        published:    Boolean(form.published),
        order:        Number(form.order) || 0,
      };

      if (editItem) {
        await api.put(`/admin/certificates/${editItem._id}`, payload);
        setFeedback({ type: 'success', text: `Updated certificate "${payload.title}".` });
      } else {
        await api.post('/admin/certificates', payload);
        setFeedback({ type: 'success', text: `Added certificate "${payload.title}".` });
      }

      setShowModal(false);
      await load();
      refreshOverview?.();
    } catch (err) {
      setFormError(err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Failed to save certificate.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (cert) => {
    setFeedback({ type: '', text: '' });
    try {
      const nextPublished = cert.published === false;
      await api.put(`/admin/certificates/${cert._id}`, {
        title:        cert.title,
        subtitle:     cert.subtitle || '',
        issuer:       cert.issuer,
        orgDetails:   cert.orgDetails || '',
        issueDate:    cert.issueDate,
        credentialId: cert.credentialId || '',
        verifyUrl:    cert.verifyUrl || '',
        description:  cert.description || '',
        fileUrl:      cert.fileUrl || '',
        fileMediaId:  cert.fileMediaId || null,
        fileType:     cert.fileType || 'none',
        fileName:     cert.fileName || '',
        color:        cert.color || '#1e3a8a',
        emoji:        cert.emoji || '🏆',
        published:    nextPublished,
        order:        cert.order ?? 0,
      });
      setFeedback({
        type: 'success',
        text: `"${cert.title}" ${nextPublished ? 'published' : 'hidden from public portfolio'}.`,
      });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update certificate status.' });
    }
  };

  const del = async (cert) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/admin/certificates/${cert._id}`);
      setFeedback({ type: 'success', text: `Deleted certificate "${cert.title}".` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to delete certificate.' });
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return certs.filter((c) => {
      if (q) {
        const hay = [c.title, c.issuer, c.subtitle, c.credentialId, c.description]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (typeFilter !== 'all' && (c.fileType || 'none') !== typeFilter) return false;
      if (visFilter === 'published' && c.published === false) return false;
      if (visFilter === 'draft' && c.published !== false) return false;
      return true;
    });
  }, [certs, query, typeFilter, visFilter]);

  return (
    <>
      <Helmet>
        <title>Certificates Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Certificates Management ({certs.length})
            </h2>
            <p className="text-sm text-slate-500">
              Upload PDF or image certificates, manage credential IDs, verification links, and visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add Certificate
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
              placeholder="Search certificates by title, issuer, or credential ID..."
              aria-label="Search certificates"
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by attachment type"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
          >
            <option value="all">All File Types</option>
            <option value="pdf">PDF Attached</option>
            <option value="image">Image Attached</option>
            <option value="none">No File</option>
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

        {/* Certificates Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <AdminEmptyState
            icon={Award}
            title="No certificates match your filters"
            description="Add a certificate record and attach a PDF or image file."
            action={
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#0f254d]"
              >
                <Plus className="w-4 h-4" />
                Add Certificate
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filtered.map((cert) => (
              <article
                key={cert._id}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  {/* Preview Thumb or Icon */}
                  {cert.fileType === 'image' && cert.fileUrl ? (
                    <img
                      src={resolveMediaUrl(cert.fileUrl)}
                      alt={cert.title}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 flex-shrink-0 bg-slate-50"
                    />
                  ) : cert.fileType === 'pdf' && cert.fileUrl ? (
                    <div className="w-16 h-16 rounded-xl bg-red-50 border border-red-200 text-red-700 flex flex-col items-center justify-center flex-shrink-0">
                      <FileText className="w-6 h-6" />
                      <span className="text-[10px] font-bold mt-0.5">PDF</span>
                    </div>
                  ) : (
                    <div
                      className="w-16 h-16 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                      style={{ backgroundColor: `${cert.color || '#1e3a8a'}18` }}
                      aria-hidden="true"
                    >
                      {cert.emoji || '🏆'}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-heading font-bold text-base text-slate-900 leading-snug">
                        {cert.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => togglePublished(cert)}
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex-shrink-0 ${
                          cert.published !== false
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                      >
                        {cert.published !== false ? 'Published' : 'Hidden'}
                      </button>
                    </div>

                    <p className="text-xs font-semibold text-[#1e3a8a] mt-0.5">
                      {cert.issuer}
                      {cert.subtitle ? ` · ${cert.subtitle}` : ''}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Issued: {cert.issueDate}
                      {cert.credentialId ? ` · ID: ${cert.credentialId}` : ''}
                    </p>
                    {cert.description && (
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2">{cert.description}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    {cert.fileUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewCert(cert)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview {cert.fileType === 'pdf' ? 'PDF' : 'Image'}
                      </button>
                    )}
                    {cert.verifyUrl && (
                      <a
                        href={cert.verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1e3a8a] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Verify
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(cert)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 transition-colors"
                    >
                      Edit
                    </button>
                    <AdminConfirmButton onConfirm={() => del(cert)} label="Delete" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Add / Edit Certificate Modal */}
        {showModal && (
          <AdminModal title={editItem ? 'Edit Certificate' : 'Add Certificate'} onClose={() => setShowModal(false)}>
            <form onSubmit={handleSave} noValidate className="space-y-4">
              <div>
                <label htmlFor="cert-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Certificate Title *
                </label>
                <input
                  id="cert-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, title: e.target.value }));
                    if (fieldErrors.title) setFieldErrors((fe) => ({ ...fe, title: '' }));
                  }}
                  placeholder="e.g. Data Analysis Fundamentals"
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                    fieldErrors.title ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                  }`}
                  required
                />
                {fieldErrors.title && <p className="text-xs text-red-600 mt-1">{fieldErrors.title}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cert-issuer" className="block text-xs font-semibold text-slate-700 mb-1">
                    Issuing Organization *
                  </label>
                  <input
                    id="cert-issuer"
                    type="text"
                    value={form.issuer}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, issuer: e.target.value }));
                      if (fieldErrors.issuer) setFieldErrors((fe) => ({ ...fe, issuer: '' }));
                    }}
                    placeholder="e.g. Udacity, HUCISA"
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                      fieldErrors.issuer ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                    }`}
                    required
                  />
                  {fieldErrors.issuer && <p className="text-xs text-red-600 mt-1">{fieldErrors.issuer}</p>}
                </div>

                <div>
                  <label htmlFor="cert-date" className="block text-xs font-semibold text-slate-700 mb-1">
                    Issue Date *
                  </label>
                  <input
                    id="cert-date"
                    type="text"
                    value={form.issueDate}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, issueDate: e.target.value }));
                      if (fieldErrors.issueDate) setFieldErrors((fe) => ({ ...fe, issueDate: '' }));
                    }}
                    placeholder="e.g. August 22, 2025"
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                      fieldErrors.issueDate ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                    }`}
                    required
                  />
                  {fieldErrors.issueDate && <p className="text-xs text-red-600 mt-1">{fieldErrors.issueDate}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cert-cred" className="block text-xs font-semibold text-slate-700 mb-1">
                    Credential ID (optional)
                  </label>
                  <input
                    id="cert-cred"
                    type="text"
                    value={form.credentialId}
                    onChange={(e) => setForm((f) => ({ ...f, credentialId: e.target.value }))}
                    placeholder="e.g. CERT-2025-1234"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cert-order" className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    id="cert-order"
                    type="number"
                    value={form.order}
                    onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cert-verify" className="block text-xs font-semibold text-slate-700 mb-1">
                  Verification URL (optional)
                </label>
                <input
                  id="cert-verify"
                  type="url"
                  value={form.verifyUrl}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, verifyUrl: e.target.value }));
                    if (fieldErrors.verifyUrl) setFieldErrors((fe) => ({ ...fe, verifyUrl: '' }));
                  }}
                  placeholder="https://..."
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                    fieldErrors.verifyUrl ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                  }`}
                />
                {fieldErrors.verifyUrl && <p className="text-xs text-red-600 mt-1">{fieldErrors.verifyUrl}</p>}
              </div>

              <div>
                <label htmlFor="cert-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  id="cert-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Summary of skills or coursework covered..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                />
              </div>

              {/* Certificate Upload & Inline Preview */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Certificate File (PDF, PNG, JPG)</p>
                    <p className="text-[11px] text-slate-500">Maximum size 10 MB. Uploading replaces any previous file.</p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf,image/png,image/jpeg"
                    onChange={handleFileUpload}
                    className="hidden"
                    aria-label="Upload certificate PDF or image"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60 flex-shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : form.fileUrl ? 'Replace File' : 'Upload File'}
                  </button>
                </div>

                {(uploading || uploadProgress > 0) && (
                  <div className="space-y-1" aria-label="Upload progress">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                      <span>{uploading ? 'Uploading file...' : 'Upload complete'}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-[#0f254d] transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {form.fileUrl && (
                  <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {form.fileType === 'pdf' ? (
                          <FileText className="w-4 h-4 text-red-600 flex-shrink-0" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-[#1e3a8a] flex-shrink-0" />
                        )}
                        <span className="text-xs font-medium text-slate-800 truncate">
                          {form.fileName || 'Attached certificate'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            fileUrl: '',
                            fileMediaId: null,
                            fileType: 'none',
                            fileName: '',
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline flex-shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>

                    {form.fileType === 'image' && (
                      <img
                        src={resolveMediaUrl(form.fileUrl)}
                        alt="Certificate preview"
                        className="w-full max-h-48 object-contain rounded-lg bg-slate-50 border border-slate-100"
                      />
                    )}
                    {form.fileType === 'pdf' && (
                      <iframe
                        title="Certificate PDF preview"
                        src={resolveMediaUrl(form.fileUrl)}
                        className="w-full h-48 rounded-lg border border-slate-200"
                      />
                    )}
                  </div>
                )}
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
                  disabled={saving || uploading}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editItem ? 'Save Changes' : 'Add Certificate'}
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

        {/* Full Certificate File Preview Modal */}
        {previewCert && (
          <AdminModal title={previewCert.title} onClose={() => setPreviewCert(null)}>
            <div className="space-y-4">
              {previewCert.fileType === 'pdf' ? (
                <iframe
                  title={`PDF preview for ${previewCert.title}`}
                  src={resolveMediaUrl(previewCert.fileUrl)}
                  className="w-full h-[60vh] rounded-xl border border-slate-200"
                />
              ) : (
                <img
                  src={resolveMediaUrl(previewCert.fileUrl)}
                  alt={previewCert.title}
                  className="w-full max-h-[60vh] object-contain rounded-xl bg-slate-50 border border-slate-200"
                />
              )}
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>{previewCert.issuer} · {previewCert.issueDate}</span>
                <a
                  href={resolveMediaUrl(previewCert.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#1e3a8a] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in New Tab
                </a>
              </div>
            </div>
          </AdminModal>
        )}
      </div>
    </>
  );
}
