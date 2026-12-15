import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Monitor,
  ShieldCheck,
} from 'lucide-react';
import api, { setCsrfToken } from '../../services/api';
import { AdminConfirmButton, AdminErrorState } from '../../components/admin/AdminUI';

function checkStrength(pw) {
  return [
    { label: 'At least 8 characters', ok: pw.length >= 8 },
    { label: 'Uppercase letter (A–Z)', ok: /[A-Z]/.test(pw) },
    { label: 'Lowercase letter (a–z)', ok: /[a-z]/.test(pw) },
    { label: 'Number (0–9)', ok: /\d/.test(pw) },
    { label: 'Special character (!@#$...)', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

export default function SecurityManager() {
  const { refreshOverview } = useOutletContext() || {};

  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Password form
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPw, setShowPw]       = useState(false);
  const [savingPw, setSavingPw]   = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/security/overview');
      setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load security overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const strengthChecks = checkStrength(pwForm.newPassword);
  const isStrong = strengthChecks.every((c) => c.ok);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (!isStrong) {
      setFeedback({ type: 'error', text: 'Please meet all password strength requirements.' });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setSavingPw(true);
    try {
      const res = await api.post('/admin/security/change-password', pwForm);
      if (res.data?.csrfToken) {
        setCsrfToken(res.data.csrfToken);
      }
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFeedback({ type: 'success', text: res.data.message || 'Password updated successfully.' });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update password.' });
    } finally {
      setSavingPw(false);
    }
  };

  const revokeSession = async (sessionId) => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.delete(`/admin/security/sessions/${sessionId}`);
      setFeedback({ type: 'success', text: res.data.message || 'Session revoked.' });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to revoke session.' });
    }
  };

  const revokeOthers = async () => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.post('/admin/security/sessions/revoke-others');
      setFeedback({ type: 'success', text: res.data.message || 'Other sessions revoked.' });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to revoke other sessions.' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) return <AdminErrorState message={error} onRetry={load} />;

  const account = data?.account || {};
  const sessions = data?.sessions || [];
  const events = data?.recentSecurityEvents || [];
  const protections = data?.protections || {};
  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <>
      <Helmet>
        <title>Security Settings | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-6">
        <div>
          <h2 className="font-heading font-bold text-xl text-slate-900">Security Settings</h2>
          <p className="text-sm text-slate-500">
            Manage administrator password, active login sessions, and monitor security events.
          </p>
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

        {/* Security Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center gap-2 text-[#1e3a8a] mb-2">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Session &amp; CSRF</span>
            </div>
            <p className="text-sm font-semibold text-slate-900">HTTP-Only Cookies + CSRF Active</p>
            <p className="text-xs text-slate-500 mt-1">
              Rate limit: {protections.rateLimitMaxFailures} failed attempts / {protections.rateLimitWindowMinutes} min · Lockout at {protections.accountLockThreshold} failures.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Last Successful Login</p>
            <p className="text-sm font-semibold text-slate-900">
              {account.lastLoginAt ? new Date(account.lastLoginAt).toLocaleString() : 'Never recorded'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              IP: {account.lastLoginIp || 'Not recorded'}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Failed Attempt Monitor</p>
            <p className="text-sm font-semibold text-slate-900">
              {account.failedLoginAttempts || 0} recent consecutive failure(s)
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Account status: {account.isLocked ? 'Temporarily Locked' : 'Active & Healthy'}
            </p>
          </div>
        </div>

        {/* Password Change + Active Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Change Password */}
          <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6">
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#1e3a8a]" />
                <h3 className="font-heading font-bold text-base text-slate-900">Change Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="text-xs font-semibold text-[#1e3a8a] hover:underline"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label htmlFor="sec-cur-pw" className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Password *
                </label>
                <input
                  id="sec-cur-pw"
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="sec-new-pw" className="block text-xs font-semibold text-slate-700 mb-1">
                  New Password *
                </label>
                <input
                  id="sec-new-pw"
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  required
                />
              </div>

              {/* Password strength checklist */}
              <ul className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1 text-xs">
                {strengthChecks.map((c) => (
                  <li key={c.label} className={`flex items-center gap-2 ${c.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
                    <span>{c.ok ? '✓' : '○'}</span>
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>

              <div>
                <label htmlFor="sec-conf-pw" className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New Password *
                </label>
                <input
                  id="sec-conf-pw"
                  type={showPw ? 'text' : 'password'}
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={savingPw}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60"
              >
                {savingPw ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </section>

          {/* Active Sessions */}
          <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-[#1e3a8a]" />
                <h3 className="font-heading font-bold text-base text-slate-900">
                  Active Sessions ({sessions.length})
                </h3>
              </div>

              {otherSessionsCount > 0 && (
                <AdminConfirmButton
                  onConfirm={revokeOthers}
                  label={`Revoke All Other (${otherSessionsCount})`}
                />
              )}
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {sessions.map((s) => (
                <div
                  key={s._id}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ backgroundColor: s.isCurrent ? '#eff6ff' : '#f8fafc' }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        IP: {s.ip}
                      </p>
                      {s.isCurrent && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#0f254d] text-white">
                          Current Session
                        </span>
                      )}
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                        {s.rememberMe ? '7-day session' : '12-hour session'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-1">{s.userAgent}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Last active: {new Date(s.lastActiveAt).toLocaleString()} · Expires: {new Date(s.expiresAt).toLocaleString()}
                    </p>
                  </div>

                  {!s.isCurrent && (
                    <div className="flex-shrink-0">
                      <AdminConfirmButton onConfirm={() => revokeSession(s._id)} label="Revoke" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Account Security Notifications / Events */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <AlertTriangle className="w-4 h-4 text-[#1e3a8a]" />
            <h3 className="font-heading font-bold text-base text-slate-900">
              Recent Security &amp; Login Events
            </h3>
          </div>

          {events.length === 0 ? (
            <p className="text-sm text-slate-500">No security events recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {events.map((ev) => (
                <div key={ev._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          ev.result === 'failure'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {ev.action}
                      </span>
                      <span className="text-sm font-medium text-slate-900">{ev.summary}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Actor: {ev.actorName}{ev.ip ? ` · IP: ${ev.ip}` : ''}
                    </p>
                  </div>
                  <time className="text-xs text-slate-400 flex-shrink-0">
                    {new Date(ev.createdAt).toLocaleString()}
                  </time>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
