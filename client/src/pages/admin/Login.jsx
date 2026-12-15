import { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '../../context/AuthContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm({ email, password }) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_RE.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return errors;
}

export default function AdminLogin() {
  const [email, setEmail]               = useState('');
  const [password, setPassword]         = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe]     = useState(false);
  const [fieldErrors, setFieldErrors]   = useState({});
  const [error, setError]               = useState('');
  const [success, setSuccess]           = useState('');
  const [submitting, setSubmitting]     = useState(false);

  const { login, isAuthenticated, loading: authLoading, notice, clearNotice } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    return () => clearNotice();
  }, [clearNotice]);

  // Redirect already-authenticated admins directly to dashboard
  if (!authLoading && isAuthenticated && !success) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleFieldChange = (field, value) => {
    if (field === 'email') setEmail(value);
    if (field === 'password') setPassword(value);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (error) setError('');
    if (notice) clearNotice();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    clearNotice();

    const errors = validateForm({ email, password });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const data = await login(email.trim(), password, rememberMe);
      setSuccess(data?.message || 'Signed in successfully. Redirecting to dashboard...');
      setTimeout(() => {
        navigate('/admin/dashboard', { replace: true });
      }, 450);
    } catch (err) {
      const apiErr = err.response?.data;
      if (Array.isArray(apiErr?.details) && apiErr.details.length > 0) {
        const nextFieldErrors = {};
        for (const item of apiErr.details) {
          if (item.field && !nextFieldErrors[item.field]) {
            nextFieldErrors[item.field] = item.message;
          }
        }
        setFieldErrors(nextFieldErrors);
        setError(apiErr.details[0].message || apiErr.error || 'Please check your input.');
      } else {
        setError(apiErr?.error || 'Unable to sign in. Please verify your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Admin Sign In | Obsa Tesfaye Portfolio</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div
        className="min-h-screen flex flex-col lg:flex-row font-body"
        style={{ backgroundColor: '#f8fafc', color: '#0f172a' }}
      >
        {/* Left Navy Brand Panel (visible on desktop, compact header on mobile) */}
        <aside
          className="relative lg:w-[44%] xl:w-[42%] px-6 py-8 sm:px-10 lg:p-12 flex flex-col justify-between overflow-hidden"
          style={{
            background: 'linear-gradient(145deg, #0b1936 0%, #10254d 55%, #17346b 100%)',
            color: '#ffffff',
          }}
        >
          {/* Subtle geometric glow */}
          <div
            className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none opacity-20"
            style={{ background: 'radial-gradient(circle, #60a5fa 0%, transparent 70%)' }}
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full pointer-events-none opacity-15"
            style={{ background: 'radial-gradient(circle, #93c5fd 0%, transparent 70%)' }}
            aria-hidden="true"
          />

          {/* Top Brand */}
          <div className="relative z-10 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-white hover:text-blue-200 transition-colors"
              aria-label="Return to Obsa Tesfaye portfolio"
            >
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center font-heading font-bold text-base shadow-md"
                style={{ backgroundColor: '#ffffff', color: '#0f254d' }}
              >
                OT
              </span>
              <span className="font-heading font-bold text-xl tracking-tight text-white">
                Obsa<span style={{ color: '#60a5fa' }}>.</span>
              </span>
            </Link>

            <Link
              to="/"
              className="text-xs sm:text-sm font-medium px-3 py-1.5 rounded-full border border-white/25 text-white/90 hover:bg-white/10 transition-colors"
            >
              ← Portfolio
            </Link>
          </div>

          {/* Center Pitch (desktop) */}
          <div className="relative z-10 hidden lg:block my-12">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase mb-5 bg-white/10 text-blue-100 border border-white/15">
              <ShieldIcon />
              Protected Admin Portal
            </span>
            <h1 className="font-heading font-bold text-3xl xl:text-4xl leading-tight text-white mb-4">
              Manage your portfolio securely.
            </h1>
            <p className="text-sm xl:text-base leading-relaxed text-blue-100/85 max-w-md">
              Sign in with your administrator credentials to manage projects, skills,
              experience, and incoming contact messages.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-3 max-w-sm">
              {[
                'HTTP-only session cookies with CSRF protection',
                'Database-backed session verification & revocation',
                'Rate-limited login & brute-force lockout protection',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5 text-xs text-blue-100/90">
                  <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center flex-shrink-0">
                    <CheckIcon />
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Note */}
          <p className="relative z-10 hidden lg:block text-xs text-blue-200/70">
            Authorized administrators only · Obsa Tesfaye Demesa
          </p>
        </aside>

        {/* Right White Login Form Area */}
        <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12 bg-white lg:bg-[#f8fafc]">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full max-w-md"
          >
            <div
              className="rounded-2xl p-6 sm:p-8 lg:p-10 bg-white"
              style={{
                border: '1px solid #e2e8f0',
                boxShadow: '0 10px 35px rgba(15, 23, 42, 0.08)',
              }}
            >
              <div className="mb-7">
                <p
                  className="text-xs font-semibold uppercase tracking-widest mb-1.5"
                  style={{ color: '#1e3a8a' }}
                >
                  Administrator Access
                </p>
                <h2
                  className="font-heading font-bold text-2xl sm:text-[1.65rem]"
                  style={{ color: '#0f172a' }}
                >
                  Sign in to Dashboard
                </h2>
                <p className="text-sm mt-1" style={{ color: '#64748b' }}>
                  Enter your admin email and password to continue.
                </p>
              </div>

              {/* Logout / Session notice */}
              {notice && !error && !success && (
                <div
                  className="mb-5 p-3.5 rounded-xl text-sm flex items-start gap-2.5"
                  style={{
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    color: '#1e3a8a',
                  }}
                  role="status"
                >
                  <InfoIcon />
                  <span>{notice}</span>
                </div>
              )}

              {/* Success alert */}
              {success && (
                <div
                  className="mb-5 p-3.5 rounded-xl text-sm flex items-start gap-2.5"
                  style={{
                    backgroundColor: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    color: '#065f46',
                  }}
                  role="status"
                >
                  <CheckCircleIcon />
                  <span>{success}</span>
                </div>
              )}

              {/* Error alert */}
              {error && (
                <div
                  className="mb-5 p-3.5 rounded-xl text-sm flex items-start gap-2.5"
                  style={{
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                  }}
                  role="alert"
                >
                  <AlertIcon />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-label="Administrator login form">
                {/* Email */}
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium mb-1.5"
                    style={{ color: '#1e293b' }}
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <span
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: '#64748b' }}
                      aria-hidden="true"
                    >
                      <MailIcon />
                    </span>
                    <input
                      id="admin-email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      autoComplete="email"
                      placeholder="admin@example.com"
                      disabled={submitting || Boolean(success)}
                      aria-required="true"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm transition-all outline-none disabled:opacity-60"
                      style={{
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                        border: `1.5px solid ${fieldErrors.email ? '#dc2626' : '#cbd5e1'}`,
                      }}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="admin-email-error" className="mt-1.5 text-xs font-medium" style={{ color: '#dc2626' }} role="alert">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium mb-1.5"
                    style={{ color: '#1e293b' }}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <span
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: '#64748b' }}
                      aria-hidden="true"
                    >
                      <LockIcon />
                    </span>
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => handleFieldChange('password', e.target.value)}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      disabled={submitting || Boolean(success)}
                      aria-required="true"
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
                      className="w-full pl-10 pr-16 py-2.5 rounded-xl text-sm transition-all outline-none disabled:opacity-60"
                      style={{
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                        border: `1.5px solid ${fieldErrors.password ? '#dc2626' : '#cbd5e1'}`,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={submitting || Boolean(success)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-md text-xs font-semibold transition-colors hover:bg-slate-100"
                      style={{ color: '#1e3a8a' }}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="admin-password-error" className="mt-1.5 text-xs font-medium" style={{ color: '#dc2626' }} role="alert">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                {/* Remember me */}
                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      id="remember-me"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      disabled={submitting || Boolean(success)}
                      className="w-4 h-4 rounded border-slate-300 accent-[#10254d]"
                    />
                    <span className="text-sm" style={{ color: '#334155' }}>
                      Remember me for 7 days
                    </span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={submitting || Boolean(success)}
                  aria-busy={submitting}
                  className="w-full py-3 px-4 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-65 shadow-md hover:shadow-lg"
                  style={{
                    backgroundColor: '#0f254d',
                  }}
                >
                  {submitting ? (
                    <>
                      <span
                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                        aria-hidden="true"
                      />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <ShieldIcon />
                      Sign In
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs" style={{ color: '#64748b' }}>
                <span>Session protected by HTTP-only cookie</span>
                <Link to="/" className="font-medium hover:underline" style={{ color: '#1e3a8a' }}>
                  Back to site
                </Link>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    </>
  );
}

function ShieldIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}
