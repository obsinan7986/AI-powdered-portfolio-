import { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Camera, CheckCircle2, RotateCcw, Save, User } from 'lucide-react';
import api from '../../services/api';
import { resolveMediaUrl } from '../../utils/media';
import { AdminErrorState } from '../../components/admin/AdminUI';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export default function ProfileManager() {
  const { refreshOverview } = useOutletContext() || {};
  const fileInputRef = useRef(null);

  const [savedProfile, setSavedProfile] = useState(null);
  const [form, setForm]                 = useState({
    fullName: '',
    professionalTitle: '',
    aboutMe: '',
    profilePhoto: '/images/profile.png',
    phone: '',
    email: '',
    location: '',
    linkedinUrl: '',
    githubUrl: '',
    availability: '',
    openToWork: true,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading]         = useState(true);
  const [loadError, setLoadError]     = useState('');
  const [saving, setSaving]           = useState(false);
  const [uploading, setUploading]     = useState(false);
  const [feedback, setFeedback]       = useState({ type: '', text: '' });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.get('/admin/profile');
      const data = res.data.data;
      setSavedProfile(data);
      setForm({
        fullName:          data.fullName || '',
        professionalTitle: data.professionalTitle || '',
        aboutMe:           data.aboutMe || '',
        profilePhoto:      data.profilePhoto || '/images/profile.png',
        phone:             data.phone || '',
        email:             data.email || '',
        location:          data.location || '',
        linkedinUrl:       data.linkedinUrl || '',
        githubUrl:         data.githubUrl || '',
        availability:      data.availability || 'Open to Work',
        openToWork:        data.openToWork !== false,
      });
    } catch (err) {
      setLoadError(err.response?.data?.error || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const validate = (vals) => {
    const errs = {};
    if (!vals.fullName.trim()) errs.fullName = 'Full name is required.';
    if (!vals.professionalTitle.trim()) errs.professionalTitle = 'Professional title is required.';
    if (!vals.aboutMe.trim()) errs.aboutMe = 'About Me text is required.';
    if (!vals.email.trim()) errs.email = 'Email address is required.';
    else if (!EMAIL_RE.test(vals.email.trim())) errs.email = 'Enter a valid email address.';
    if (!isValidOptionalUrl(vals.linkedinUrl)) errs.linkedinUrl = 'Enter a valid http:// or https:// URL.';
    if (!isValidOptionalUrl(vals.githubUrl)) errs.githubUrl = 'Enter a valid http:// or https:// URL.';
    if (!isValidOptionalUrl(vals.profilePhoto)) errs.profilePhoto = 'Enter a valid image path or URL.';
    return errs;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (feedback.text) setFeedback({ type: '', text: '' });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFeedback({ type: 'error', text: 'Only JPEG, PNG, and WebP images are supported.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Profile photo must be 5 MB or smaller.' });
      return;
    }

    setUploading(true);
    setFeedback({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/admin/profile/photo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const updated = res.data.data;
      setSavedProfile(updated);
      setForm((prev) => ({ ...prev, profilePhoto: updated.profilePhoto }));
      setFeedback({ type: 'success', text: 'Profile photo uploaded and saved.' });
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to upload profile photo.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFeedback({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/admin/profile', {
        ...form,
        fullName:          form.fullName.trim(),
        professionalTitle: form.professionalTitle.trim(),
        aboutMe:           form.aboutMe.trim(),
        email:             form.email.trim(),
        phone:             form.phone.trim(),
        location:          form.location.trim(),
        linkedinUrl:       form.linkedinUrl.trim(),
        githubUrl:         form.githubUrl.trim(),
        availability:      form.availability.trim(),
      });
      setSavedProfile(res.data.data);
      setFeedback({ type: 'success', text: 'Profile changes saved and synchronized with the public portfolio.' });
      refreshOverview?.();
    } catch (err) {
      const msg = err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Failed to save profile.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!savedProfile) return;
    setForm({
      fullName:          savedProfile.fullName || '',
      professionalTitle: savedProfile.professionalTitle || '',
      aboutMe:           savedProfile.aboutMe || '',
      profilePhoto:      savedProfile.profilePhoto || '/images/profile.png',
      phone:             savedProfile.phone || '',
      email:             savedProfile.email || '',
      location:          savedProfile.location || '',
      linkedinUrl:       savedProfile.linkedinUrl || '',
      githubUrl:         savedProfile.githubUrl || '',
      availability:      savedProfile.availability || 'Open to Work',
      openToWork:        savedProfile.openToWork !== false,
    });
    setFieldErrors({});
    setFeedback({ type: 'info', text: 'Changes discarded. Restored last saved profile.' });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        <div className="h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (loadError) {
    return <AdminErrorState message={loadError} onRetry={loadProfile} />;
  }

  return (
    <>
      <Helmet>
        <title>Profile Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-6">
        <div>
          <h2 className="font-heading font-bold text-xl text-slate-900">Profile Management</h2>
          <p className="text-sm text-slate-500">
            Update your personal information, bio, contact links, and photo. Changes sync live to the public portfolio.
          </p>
        </div>

        {feedback.text && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 border ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-blue-50 border-blue-200 text-[#1e3a8a]'
            }`}
          >
            {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Profile Photo Card */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0 flex items-center justify-center">
            {form.profilePhoto ? (
              <img
                src={resolveMediaUrl(form.profilePhoto)}
                alt={form.fullName || 'Profile preview'}
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <User className="w-10 h-10 text-slate-400" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-heading font-semibold text-base text-slate-900">Profile Photo</h3>
            <p className="text-xs text-slate-500 mt-1">
              Upload a JPEG, PNG, or WebP photo (max 5 MB). Saved permanently in the database.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
                aria-label="Choose profile photo file"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Photo'}
              </button>
              {form.profilePhoto !== '/images/profile.png' && (
                <button
                  type="button"
                  onClick={() => handleChange('profilePhoto', '/images/profile.png')}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  Use Default Photo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Profile Form */}
        <form onSubmit={handleSave} noValidate className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name *
              </label>
              <input
                id="profile-name"
                type="text"
                value={form.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                  fieldErrors.fullName ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                }`}
                required
              />
              {fieldErrors.fullName && <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="profile-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Professional Title *
              </label>
              <input
                id="profile-title"
                type="text"
                value={form.professionalTitle}
                onChange={(e) => handleChange('professionalTitle', e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                  fieldErrors.professionalTitle ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                }`}
                required
              />
              {fieldErrors.professionalTitle && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.professionalTitle}</p>
              )}
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address *
              </label>
              <input
                id="profile-email"
                type="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                  fieldErrors.email ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                }`}
                required
              />
              {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="text"
                value={form.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                placeholder="+251 900 000 000"
              />
            </div>

            <div>
              <label htmlFor="profile-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Location
              </label>
              <input
                id="profile-location"
                type="text"
                value={form.location}
                onChange={(e) => handleChange('location', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                placeholder="City, Country"
              />
            </div>

            <div>
              <label htmlFor="profile-availability" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Professional Availability
              </label>
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                <input
                  id="profile-availability"
                  type="text"
                  value={form.availability}
                  onChange={(e) => handleChange('availability', e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  placeholder="Open to Work"
                />
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={Boolean(form.openToWork)}
                    onChange={(e) => handleChange('openToWork', e.target.checked)}
                    className="w-4 h-4 accent-[#0f254d]"
                  />
                  Available badge
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="profile-linkedin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                LinkedIn URL
              </label>
              <input
                id="profile-linkedin"
                type="url"
                value={form.linkedinUrl}
                onChange={(e) => handleChange('linkedinUrl', e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                  fieldErrors.linkedinUrl ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                }`}
                placeholder="https://www.linkedin.com/in/..."
              />
              {fieldErrors.linkedinUrl && <p className="text-xs text-red-600 mt-1">{fieldErrors.linkedinUrl}</p>}
            </div>

            <div>
              <label htmlFor="profile-github" className="block text-xs font-semibold text-slate-700 mb-1.5">
                GitHub URL
              </label>
              <input
                id="profile-github"
                type="url"
                value={form.githubUrl}
                onChange={(e) => handleChange('githubUrl', e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none ${
                  fieldErrors.githubUrl ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
                }`}
                placeholder="https://github.com/..."
              />
              {fieldErrors.githubUrl && <p className="text-xs text-red-600 mt-1">{fieldErrors.githubUrl}</p>}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="profile-about" className="block text-xs font-semibold text-slate-700">
                About Me * (separate paragraphs with a blank line)
              </label>
              <span className="text-xs text-slate-400">{form.aboutMe.length}/5000</span>
            </div>
            <textarea
              id="profile-about"
              rows={6}
              maxLength={5000}
              value={form.aboutMe}
              onChange={(e) => handleChange('aboutMe', e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none leading-relaxed ${
                fieldErrors.aboutMe ? 'border-red-500' : 'border-slate-300 focus:border-[#1e3a8a]'
              }`}
              required
            />
            {fieldErrors.aboutMe && <p className="text-xs text-red-600 mt-1">{fieldErrors.aboutMe}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-60"
            >
              <RotateCcw className="w-4 h-4" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
