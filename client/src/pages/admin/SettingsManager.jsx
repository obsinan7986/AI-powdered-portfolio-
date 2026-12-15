import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle2, Eye, Globe, Lock, RotateCcw, Save, Settings as SettingsIcon, User } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { AdminErrorState } from '../../components/admin/AdminUI';

export default function SettingsManager() {
  const { refreshOverview } = useOutletContext() || {};
  const { refreshSession } = useAuth();

  const [initialData, setInitialData] = useState(null);
  const [adminAccount, setAdminAccount] = useState({ name: '', email: '', currentPassword: '' });
  const [portfolioContact, setPortfolioContact] = useState({
    email: '',
    phone: '',
    location: '',
    githubUrl: '',
    linkedinUrl: '',
    telegramUrl: '',
    availability: '',
    openToWork: true,
  });
  const [siteSettings, setSiteSettings] = useState({
    maintenanceMode: false,
    maintenanceMessage: '',
    showServices: true,
    showTestimonials: true,
    showCertifications: true,
    aiChatEnabled: true,
    publicCvEnabled: true,
    emailNotificationsEnabled: true,
    defaultTheme: 'dark',
    defaultAccent: 'blue',
    seoTitle: '',
    seoDescription: '',
  });

  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [saving, setSaving]     = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const applyResponseData = useCallback((d) => {
    setInitialData(d);
    setAdminAccount({
      name:            d.admin?.name || '',
      email:           d.admin?.email || '',
      currentPassword: '',
    });
    setPortfolioContact({
      email:        d.profile?.email || '',
      phone:        d.profile?.phone || '',
      location:     d.profile?.location || '',
      githubUrl:    d.profile?.githubUrl || '',
      linkedinUrl:  d.profile?.linkedinUrl || '',
      telegramUrl:  d.profile?.telegramUrl || '',
      availability: d.profile?.availability || 'Open to Work',
      openToWork:   d.profile?.openToWork !== false,
    });
    setSiteSettings({
      maintenanceMode:           Boolean(d.siteSettings?.maintenanceMode),
      maintenanceMessage:        d.siteSettings?.maintenanceMessage || '',
      showServices:              d.siteSettings?.showServices !== false,
      showTestimonials:          d.siteSettings?.showTestimonials !== false,
      showCertifications:        d.siteSettings?.showCertifications !== false,
      aiChatEnabled:             d.siteSettings?.aiChatEnabled !== false,
      publicCvEnabled:           d.siteSettings?.publicCvEnabled !== false,
      emailNotificationsEnabled: d.siteSettings?.emailNotificationsEnabled !== false,
      defaultTheme:              d.siteSettings?.defaultTheme || 'dark',
      defaultAccent:             d.siteSettings?.defaultAccent || 'blue',
      seoTitle:                  d.siteSettings?.seoTitle || '',
      seoDescription:            d.siteSettings?.seoDescription || '',
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/settings');
      applyResponseData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }, [applyResponseData]);

  useEffect(() => {
    load();
  }, [load]);

  const emailChanged =
    initialData &&
    adminAccount.email.trim().toLowerCase() !== (initialData.admin?.email || '').toLowerCase();

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (!adminAccount.name.trim() || !adminAccount.email.trim()) {
      setFeedback({ type: 'error', text: 'Administrator name and email are required.' });
      return;
    }

    if (emailChanged && !adminAccount.currentPassword) {
      setFeedback({ type: 'error', text: 'Please enter your current password to confirm the email change.' });
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/admin/settings', {
        adminAccount: {
          name:  adminAccount.name.trim(),
          email: adminAccount.email.trim(),
          ...(emailChanged ? { currentPassword: adminAccount.currentPassword } : {}),
        },
        portfolioContact,
        siteSettings,
      });

      applyResponseData(res.data.data);
      await refreshSession();
      refreshOverview?.();
      setFeedback({ type: 'success', text: res.data.message || 'Settings saved successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.details?.[0]?.message || err.response?.data?.error || 'Failed to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!initialData) return;
    applyResponseData(initialData);
    setFeedback({ type: 'info', text: 'Unsaved changes reverted.' });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) return <AdminErrorState message={error} onRetry={load} />;

  return (
    <>
      <Helmet>
        <title>General Settings | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">General Settings</h2>
            <p className="text-sm text-slate-500">
              Manage administrator account details, public contact links, visibility, and SEO preferences.
            </p>
          </div>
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

        {/* 1. Administrator Account Profile */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <User className="w-4 h-4 text-[#1e3a8a]" />
            <h3 className="font-heading font-bold text-base text-slate-900">Administrator Account</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-admin-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Administrator Display Name *
              </label>
              <input
                id="set-admin-name"
                type="text"
                value={adminAccount.name}
                onChange={(e) => setAdminAccount((a) => ({ ...a, name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="set-admin-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Administrator Login Email *
              </label>
              <input
                id="set-admin-email"
                type="email"
                value={adminAccount.email}
                onChange={(e) => setAdminAccount((a) => ({ ...a, email: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                required
              />
            </div>
          </div>

          {emailChanged && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <Lock className="w-3.5 h-3.5" />
                <span>Current password verification required to change login email</span>
              </div>
              <input
                type="password"
                value={adminAccount.currentPassword}
                onChange={(e) => setAdminAccount((a) => ({ ...a, currentPassword: e.target.value }))}
                placeholder="Enter your current password"
                aria-label="Current password for email change"
                className="w-full md:w-80 px-3.5 py-2 rounded-xl border border-amber-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                required
              />
            </div>
          )}
        </section>

        {/* 2. Portfolio Contact & Social Links */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Globe className="w-4 h-4 text-[#1e3a8a]" />
            <h3 className="font-heading font-bold text-base text-slate-900">Portfolio Contact &amp; Social Media</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-pub-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Public Contact Email
              </label>
              <input
                id="set-pub-email"
                type="email"
                value={portfolioContact.email}
                onChange={(e) => setPortfolioContact((c) => ({ ...c, email: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-pub-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="set-pub-phone"
                type="text"
                value={portfolioContact.phone}
                onChange={(e) => setPortfolioContact((c) => ({ ...c, phone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-pub-loc" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Location
              </label>
              <input
                id="set-pub-loc"
                type="text"
                value={portfolioContact.location}
                onChange={(e) => setPortfolioContact((c) => ({ ...c, location: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-pub-avail" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Availability Label
              </label>
              <input
                id="set-pub-avail"
                type="text"
                value={portfolioContact.availability}
                onChange={(e) => setPortfolioContact((c) => ({ ...c, availability: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-github" className="block text-xs font-semibold text-slate-700 mb-1.5">
                GitHub URL
              </label>
              <input
                id="set-github"
                type="url"
                value={portfolioContact.githubUrl}
                onChange={(e) => setPortfolioContact((c) => ({ ...c, githubUrl: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-linkedin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                LinkedIn URL
              </label>
              <input
                id="set-linkedin"
                type="url"
                value={portfolioContact.linkedinUrl}
                onChange={(e) => setPortfolioContact((c) => ({ ...c, linkedinUrl: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="set-telegram" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Telegram URL
              </label>
              <input
                id="set-telegram"
                type="url"
                value={portfolioContact.telegramUrl}
                onChange={(e) => setPortfolioContact((c) => ({ ...c, telegramUrl: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* 3. Portfolio Visibility & Preferences */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Eye className="w-4 h-4 text-[#1e3a8a]" />
            <h3 className="font-heading font-bold text-base text-slate-900">Portfolio Visibility &amp; Preferences</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              ['showCertifications', 'Show Certifications Section'],
              ['showServices', 'Show Services Section'],
              ['showTestimonials', 'Show Testimonials Section'],
              ['aiChatEnabled', 'Enable AI Chat Assistant'],
              ['publicCvEnabled', 'Enable Public CV Download'],
              ['emailNotificationsEnabled', 'Email Alerts on Contact Form'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(siteSettings[key])}
                  onChange={(e) => setSiteSettings((s) => ({ ...s, [key]: e.target.checked }))}
                  className="w-4 h-4 accent-[#0f254d]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-seo-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                SEO Page Title
              </label>
              <input
                id="set-seo-title"
                type="text"
                maxLength={140}
                value={siteSettings.seoTitle}
                onChange={(e) => setSiteSettings((s) => ({ ...s, seoTitle: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-theme" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Default Theme
                </label>
                <select
                  id="set-theme"
                  value={siteSettings.defaultTheme}
                  onChange={(e) => setSiteSettings((s) => ({ ...s, defaultTheme: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-accent" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Default Accent
                </label>
                <select
                  id="set-accent"
                  value={siteSettings.defaultAccent}
                  onChange={(e) => setSiteSettings((s) => ({ ...s, defaultAccent: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                >
                  <option value="blue">Blue</option>
                  <option value="green">Green</option>
                  <option value="purple">Purple</option>
                  <option value="orange">Orange</option>
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="set-seo-desc" className="block text-xs font-semibold text-slate-700 mb-1.5">
                SEO Meta Description
              </label>
              <textarea
                id="set-seo-desc"
                rows={2}
                maxLength={320}
                value={siteSettings.seoDescription}
                onChange={(e) => setSiteSettings((s) => ({ ...s, seoDescription: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            </div>
          </div>

          {/* Maintenance Mode */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(siteSettings.maintenanceMode)}
                onChange={(e) => setSiteSettings((s) => ({ ...s, maintenanceMode: e.target.checked }))}
                className="w-4 h-4 accent-[#0f254d]"
              />
              <SettingsIcon className="w-4 h-4 text-[#1e3a8a]" />
              <span>Enable Maintenance Mode on Public Portfolio (Admin stays accessible)</span>
            </label>
            {siteSettings.maintenanceMode && (
              <input
                type="text"
                maxLength={300}
                value={siteSettings.maintenanceMessage}
                onChange={(e) => setSiteSettings((s) => ({ ...s, maintenanceMessage: e.target.value }))}
                placeholder="Maintenance banner message shown to visitors..."
                aria-label="Maintenance message"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
              />
            )}
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60"
          >
            <RotateCcw className="w-4 h-4" />
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </>
  );
}
