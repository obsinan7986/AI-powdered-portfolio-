import { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Globe,
  RefreshCw,
  Save,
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

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CvManager() {
  const { refreshOverview } = useOutletContext() || {};
  const fileInputRef = useRef(null);

  const [cvs, setCvs]                   = useState([]);
  const [activeCv, setActiveCv]         = useState(null);
  const [totalDownloads, setTotalDownloads] = useState(0);
  const [settings, setSettings]         = useState({
    publicCvEnabled: true,
    cvButtonLabel: 'Download CV',
    allowOldCvAccess: false,
  });

  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [feedback, setFeedback]         = useState({ type: '', text: '' });

  // Upload & Replace confirmation state
  const [selectedFile, setSelectedFile] = useState(null);
  const [cvTitle, setCvTitle]           = useState('');
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [confirmReplace, setConfirmReplace]   = useState(false);
  const [uploading, setUploading]       = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Settings saving & preview modal
  const [savingSettings, setSavingSettings] = useState(false);
  const [previewCv, setPreviewCv]           = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/cv');
      const d = res.data.data;
      setCvs(d.cvs || []);
      setActiveCv(d.activeCv || null);
      setTotalDownloads(d.totalDownloads || 0);
      setSettings(d.settings || {
        publicCvEnabled: true,
        cvButtonLabel: 'Download CV',
        allowOldCvAccess: false,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load CV management data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setFeedback({ type: '', text: '' });
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFeedback({ type: 'error', text: 'Only PDF files (.pdf) are allowed for CV uploads.' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'CV PDF must be 10 MB or smaller.' });
      return;
    }

    setSelectedFile(file);
    setCvTitle(file.name.replace(/\.pdf$/i, ''));
    setUploadProgress(0);
  };

  const executeUpload = async () => {
    if (!selectedFile) return;

    setConfirmReplace(false);
    setUploading(true);
    setUploadProgress(0);
    setFeedback({ type: '', text: '' });

    try {
      const fd = new FormData();
      fd.append('cv', selectedFile);
      fd.append('title', cvTitle.trim() || selectedFile.name.replace(/\.pdf$/i, ''));
      fd.append('replaceExisting', String(replaceExisting));

      const res = await api.post('/admin/cv/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });

      setUploadProgress(100);
      setSelectedFile(null);
      setCvTitle('');
      setFeedback({
        type: 'success',
        text: res.data.message || (res.data.replaced ? 'CV replaced successfully.' : 'CV uploaded successfully.'),
      });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to upload CV PDF.' });
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleUploadSubmit = (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: 'error', text: 'Please select a PDF file first.' });
      return;
    }
    // Require confirmation before replacing an existing active CV
    if (activeCv) {
      setConfirmReplace(true);
    } else {
      executeUpload();
    }
  };

  const handleActivate = async (cv) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.patch(`/admin/cv/${cv._id}/activate`);
      setFeedback({ type: 'success', text: `"${cv.originalName}" (v${cv.version}) is now the active public CV.` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to activate CV.' });
    }
  };

  const handleDelete = async (cv) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/admin/cv/${cv._id}`);
      setFeedback({ type: 'success', text: `Deleted CV "${cv.originalName}" (v${cv.version}).` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to delete CV.' });
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.patch('/admin/cv/settings', settings);
      setSettings(res.data.data);
      setFeedback({ type: 'success', text: 'Public CV download settings saved.' });
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to save CV settings.' });
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>CV Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">CV Management</h2>
            <p className="text-sm text-slate-500">
              Upload, replace, preview, and control public access to your resume PDF.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 self-start sm:self-auto">
            <Download className="w-4 h-4 text-[#1e3a8a]" />
            <span>Total Tracked Downloads: {totalDownloads}</span>
          </div>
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

        {loading ? (
          <div className="space-y-4">
            <div className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          </div>
        ) : (
          <>
            {/* Top Grid: Active CV + Upload/Replace Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Active Public CV Card */}
              <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="font-heading font-bold text-base text-slate-900">Active Public CV</h3>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        activeCv && settings.publicCvEnabled
                          ? 'bg-emerald-100 text-emerald-800'
                          : activeCv
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {activeCv
                        ? settings.publicCvEnabled
                          ? 'Live on Portfolio'
                          : 'Hidden by Settings'
                        : 'Static Fallback Active'}
                    </span>
                  </div>

                  {activeCv ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 text-red-700 flex flex-col items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5" />
                        <span className="text-[10px] font-bold">PDF</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-heading font-semibold text-sm text-slate-900 truncate">
                          {activeCv.originalName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Version {activeCv.version} · {formatBytes(activeCv.size)} · {activeCv.downloads || 0} download(s)
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Uploaded {new Date(activeCv.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-5 text-center">
                      <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-sm font-medium text-slate-700">No uploaded CV in database yet</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Upload a PDF to serve it dynamically from MongoDB, or preview the static file (`/Obsa_Tesfaye_CV.pdf`).
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100">
                  {activeCv ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setPreviewCv(activeCv)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview CV
                      </button>
                      <a
                        href={resolveMediaUrl(`/api/admin/cv/${activeCv._id}/file`)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Current
                      </a>
                      <AdminConfirmButton onConfirm={() => handleDelete(activeCv)} label="Delete" />
                    </>
                  ) : (
                    <a
                      href="/Obsa_Tesfaye_CV.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Static Fallback PDF
                    </a>
                  )}
                </div>
              </section>

              {/* Upload / Replace CV Form */}
              <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6">
                <h3 className="font-heading font-bold text-base text-slate-900 mb-1">
                  {activeCv ? 'Upload or Replace CV' : 'Upload CV (PDF)'}
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  PDF files only, maximum 10 MB. The latest active CV powers the public Download CV buttons.
                </p>

                <form onSubmit={handleUploadSubmit} className="space-y-4">
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileSelect}
                      className="hidden"
                      aria-label="Choose CV PDF file"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-[#1e3a8a] bg-slate-50/70 p-5 text-center transition-colors"
                    >
                      <Upload className="w-6 h-6 text-[#1e3a8a] mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-800">
                        {selectedFile ? selectedFile.name : 'Click to select a PDF file'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {selectedFile ? `${formatBytes(selectedFile.size)} · Ready to upload` : 'PDF format only (max 10 MB)'}
                      </p>
                    </button>
                  </div>

                  {selectedFile && (
                    <>
                      <div>
                        <label htmlFor="cv-title" className="block text-xs font-semibold text-slate-700 mb-1">
                          Display Title
                        </label>
                        <input
                          id="cv-title"
                          type="text"
                          value={cvTitle}
                          onChange={(e) => setCvTitle(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                        />
                      </div>

                      {activeCv && (
                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={replaceExisting}
                            onChange={(e) => setReplaceExisting(e.target.checked)}
                            className="w-4 h-4 accent-[#0f254d]"
                          />
                          Remove previous active CV file after replacing (uncheck to keep history)
                        </label>
                      )}
                    </>
                  )}

                  {(uploading || uploadProgress > 0) && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-600">
                        <span>{uploading ? 'Uploading CV...' : 'Upload Complete'}</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-[#0f254d] transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!selectedFile || uploading}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-50 transition-colors"
                  >
                    <RefreshCw className={`w-4 h-4 ${uploading ? 'animate-spin' : ''}`} />
                    {uploading ? 'Uploading...' : activeCv ? 'Replace Active CV' : 'Upload & Publish CV'}
                  </button>
                </form>
              </section>
            </div>

            {/* Public Download Button Settings */}
            <section className="rounded-2xl bg-white border border-slate-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Globe className="w-4 h-4 text-[#1e3a8a]" />
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Public CV Download Controls
                </h3>
              </div>

              <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-4">
                  <label htmlFor="cv-btn-label" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Public Button Label
                  </label>
                  <input
                    id="cv-btn-label"
                    type="text"
                    maxLength={60}
                    value={settings.cvButtonLabel}
                    onChange={(e) => setSettings((s) => ({ ...s, cvButtonLabel: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                    required
                  />
                </div>

                <div className="md:col-span-3 pb-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.publicCvEnabled)}
                      onChange={(e) => setSettings((s) => ({ ...s, publicCvEnabled: e.target.checked }))}
                      className="w-4 h-4 accent-[#0f254d]"
                    />
                    Show public Download CV
                  </label>
                </div>

                <div className="md:col-span-3 pb-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.allowOldCvAccess)}
                      onChange={(e) => setSettings((s) => ({ ...s, allowOldCvAccess: e.target.checked }))}
                      className="w-4 h-4 accent-[#0f254d]"
                    />
                    Allow old version links
                  </label>
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingSettings ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </section>

            {/* Uploaded CV History */}
            <section className="space-y-3">
              <h3 className="font-heading font-bold text-base text-slate-900">
                Uploaded CV Files ({cvs.length})
              </h3>

              {cvs.length === 0 ? (
                <AdminEmptyState
                  icon={FileText}
                  title="No CV versions uploaded yet"
                  description="Uploaded PDF resumes will appear here with upload dates and version history."
                />
              ) : (
                <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-4">Version</th>
                        <th className="py-3.5 px-4">File</th>
                        <th className="py-3.5 px-4">Uploaded</th>
                        <th className="py-3.5 px-4">Downloads</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {cvs.map((cv) => (
                        <tr key={cv._id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-semibold text-slate-700">v{cv.version}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{cv.originalName}</p>
                            <p className="text-xs text-slate-500">{formatBytes(cv.size)}</p>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {new Date(cv.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold text-slate-700">
                            {cv.downloads || 0}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                                cv.isActive
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {cv.isActive ? 'Active' : 'Archived'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewCv(cv)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                              >
                                Preview
                              </button>
                              <a
                                href={resolveMediaUrl(`/api/admin/cv/${cv._id}/file`)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100"
                              >
                                Download
                              </a>
                              {!cv.isActive && (
                                <button
                                  type="button"
                                  onClick={() => handleActivate(cv)}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                                >
                                  Set Active
                                </button>
                              )}
                              <AdminConfirmButton onConfirm={() => handleDelete(cv)} label="Delete" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* Replace Confirmation Modal */}
        {confirmReplace && (
          <AdminModal title="Replace Active CV?" onClose={() => setConfirmReplace(false)}>
            <div className="space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                You already have an active CV (<strong>{activeCv?.originalName}</strong>).
                Uploading <strong>{selectedFile?.name}</strong> will immediately update the public Download CV button on your portfolio.
                {replaceExisting
                  ? ' The previous active CV will be permanently removed.'
                  : ' The previous version will be archived and blocked from public access.'}
              </p>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={executeUpload}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b]"
                >
                  Confirm &amp; Upload
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReplace(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </AdminModal>
        )}

        {/* PDF Preview Modal */}
        {previewCv && (
          <AdminModal title={`CV Preview — ${previewCv.originalName}`} onClose={() => setPreviewCv(null)}>
            <div className="space-y-4">
              <iframe
                title={`Preview ${previewCv.originalName}`}
                src={resolveMediaUrl(`/api/admin/cv/${previewCv._id}/file?inline=1`)}
                className="w-full h-[65vh] rounded-xl border border-slate-200"
              />
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>Version {previewCv.version} · {formatBytes(previewCv.size)}</span>
                <a
                  href={resolveMediaUrl(`/api/admin/cv/${previewCv._id}/file`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-white bg-[#0f254d]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </a>
              </div>
            </div>
          </AdminModal>
        )}
      </div>
    </>
  );
}
