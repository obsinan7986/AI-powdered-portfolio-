import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  Bell,
  ChevronDown,
  ClipboardList,
  Cpu,
  DatabaseBackup,
  ExternalLink,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ServerCrash,
  Settings,
  Shield,
  ShieldCheck,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export const ADMIN_NAV_ITEMS = [
  { key: 'overview',      label: 'Overview',           to: '/admin/dashboard',     icon: LayoutDashboard, ready: true },
  { key: 'profile',       label: 'Profile Management', to: '/admin/profile',       icon: UserCog,         ready: true },
  { key: 'skills',        label: 'Skills Management',  to: '/admin/skills',        icon: Cpu,             ready: true },
  { key: 'projects',      label: 'Projects Management',to: '/admin/projects',      icon: FolderKanban,    ready: true },
  { key: 'education',     label: 'Education',          to: '/admin/education',     icon: GraduationCap,   ready: true },
  { key: 'certificates',  label: 'Certificates',       to: '/admin/certificates',  icon: Award,           ready: true },
  { key: 'cv',            label: 'CV Management',      to: '/admin/cv',            icon: FileText,        ready: true },
  { key: 'messages',      label: 'Messages',           to: '/admin/messages',      icon: Mail,            ready: true },
  { key: 'settings',      label: 'General Settings',   to: '/admin/settings',      icon: Settings,        ready: true },
  { key: 'security',      label: 'Security Settings',  to: '/admin/security',      icon: Shield,          ready: true },
  { key: 'audit-logs',    label: 'Audit Logs',         to: '/admin/audit-logs',    icon: ClipboardList,   ready: true },
  { key: 'activity-logs', label: 'Activity Logs',      to: '/admin/activity-logs', icon: Activity,        ready: true },
  { key: 'system-logs',   label: 'System Logs',        to: '/admin/system-logs',   icon: ServerCrash,     ready: true },
  { key: 'backup',        label: 'Backup & Maintenance', to: '/admin/backup',      icon: DatabaseBackup,  ready: true },
];

const ROUTE_META = {
  '/admin/dashboard':     { title: 'Dashboard Overview',  subtitle: 'Live portfolio metrics, quick actions, and recent activity' },
  '/admin/profile':       { title: 'Profile Management',  subtitle: 'Manage personal bio, title, links, and contact info' },
  '/admin/skills':        { title: 'Skills Management',   subtitle: 'Create, update, and organize technical skills' },
  '/admin/projects':      { title: 'Projects Management', subtitle: 'Manage portfolio projects, links, and visibility' },
  '/admin/education':     { title: 'Education',           subtitle: 'Manage academic history and milestones' },
  '/admin/certificates':  { title: 'Certificates',        subtitle: 'Manage certifications and verification links' },
  '/admin/cv':            { title: 'CV Management',       subtitle: 'Manage downloadable resume and track downloads' },
  '/admin/messages':      { title: 'Messages',            subtitle: 'Read, track, and manage contact form submissions' },
  '/admin/settings':      { title: 'General Settings',    subtitle: 'Manage admin account, portfolio visibility, and preferences' },
  '/admin/security':      { title: 'Security Settings',   subtitle: 'Password updates, active sessions, and security monitoring' },
  '/admin/audit-logs':    { title: 'Audit Logs',          subtitle: 'Append-only record of administrative and security events' },
  '/admin/activity-logs': { title: 'Activity Logs',       subtitle: 'Chronological administrative activity timeline' },
  '/admin/system-logs':   { title: 'System Logs',         subtitle: 'Technical backend errors, warnings, and API diagnostics' },
  '/admin/backup':        { title: 'Backup & Maintenance', subtitle: 'Verified MongoDB backups, history, and database maintenance' },
};

function getInitials(name, email) {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  }
  return (email?.[0] || 'A').toUpperCase();
}

export default function AdminLayout() {
  const { admin, session, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed]           = useState(false);
  const [mobileOpen, setMobileOpen]         = useState(false);
  const [notifOpen, setNotifOpen]           = useState(false);
  const [profileOpen, setProfileOpen]       = useState(false);
  const [loggingOut, setLoggingOut]         = useState(false);

  const [overview, setOverview]               = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError]     = useState('');

  const notifRef   = useRef(null);
  const profileRef = useRef(null);

  const fetchOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const res = await api.get('/admin/overview');
      setOverview(res.data.data);
    } catch (err) {
      setOverviewError(err.response?.data?.error || 'Failed to load dashboard overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    const onClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/admin/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const unreadCount    = overview?.counts?.unreadMessages ?? 0;
  const newMsgCount    = overview?.counts?.newMessagesCount ?? unreadCount;
  const unreadMessages = overview?.recentUnreadMessages ?? [];
  const recentCvEvents = overview?.recentCvEvents ?? [];
  const meta           = ROUTE_META[location.pathname] || ROUTE_META['/admin/dashboard'];
  const initials       = getInitials(admin?.name, admin?.email);

  const renderNavLinks = (isCollapsed = false) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin sidebar navigation">
      {ADMIN_NAV_ITEMS.map(({ key, label, to, icon: Icon, ready }) => (
        <NavLink
          key={key}
          to={to}
          title={isCollapsed ? label : undefined}
          className={({ isActive }) =>
            `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isCollapsed ? 'justify-center' : ''
            } ${
              isActive
                ? 'bg-white text-[#0f254d] shadow-sm font-semibold'
                : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={`w-[18px] h-[18px] flex-shrink-0 ${
                  isActive ? 'text-[#1e3a8a]' : 'text-blue-200/80 group-hover:text-white'
                }`}
                aria-hidden="true"
              />
              {!isCollapsed && (
                <>
                  <span className="flex-1 truncate">{label}</span>
                  {key === 'messages' && unreadCount > 0 && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-[#0f254d] text-white' : 'bg-blue-500 text-white'
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                  {!ready && (
                    <span
                      className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-white/10 text-blue-200/75'
                      }`}
                    >
                      Soon
                    </span>
                  )}
                </>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div
      className="min-h-screen flex font-body"
      style={{ backgroundColor: '#f1f5f9', color: '#0f172a' }}
    >
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col flex-shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
        style={{
          background: 'linear-gradient(180deg, #0b1936 0%, #0f254d 60%, #152e5e 100%)',
          color: '#ffffff',
          borderRight: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {/* Brand Header */}
        <div className={`h-16 flex items-center px-4 border-b border-white/10 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <Link
            to="/admin/dashboard"
            className="flex items-center gap-2.5 text-white hover:text-blue-200 transition-colors"
            aria-label="Admin Dashboard Home"
          >
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center font-heading font-bold text-sm flex-shrink-0"
              style={{ backgroundColor: '#ffffff', color: '#0f254d' }}
            >
              OT
            </span>
            {!collapsed && (
              <div className="leading-tight">
                <span className="font-heading font-bold text-base text-white block">
                  Obsa<span className="text-blue-400">.</span> Admin
                </span>
                <span className="text-[11px] text-blue-200/75 block">Portfolio Console</span>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation Links */}
        {renderNavLinks(collapsed)}

        {/* Sidebar Footer: Logout */}
        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-200 hover:bg-red-500/20 hover:text-white transition-colors disabled:opacity-60 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-[18px] h-[18px] flex-shrink-0" aria-hidden="true" />
            {!collapsed && <span>{loggingOut ? 'Signing out...' : 'Logout'}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Admin navigation drawer">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative w-72 max-w-[85vw] h-full flex flex-col z-10 shadow-2xl"
            style={{
              background: 'linear-gradient(180deg, #0b1936 0%, #0f254d 60%, #152e5e 100%)',
              color: '#ffffff',
            }}
          >
            <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-heading font-bold text-sm"
                  style={{ backgroundColor: '#ffffff', color: '#0f254d' }}
                >
                  OT
                </span>
                <span className="font-heading font-bold text-base text-white">
                  Obsa<span className="text-blue-400">.</span> Admin
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-blue-100 hover:bg-white/10"
                aria-label="Close sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderNavLinks(false)}

            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-200 hover:bg-red-500/20 hover:text-white transition-colors"
              >
                <LogOut className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>{loggingOut ? 'Signing out...' : 'Logout'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header
          className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4"
          style={{ boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)' }}
        >
          {/* Left: Collapse / Mobile Hamburger + Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
            >
              {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
            </button>

            <div className="min-w-0">
              <h1 className="font-heading font-bold text-base sm:text-lg text-slate-900 truncate">
                {meta.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          {/* Right: View Site + Notifications + Admin Profile Menu */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              View Portfolio
            </Link>

            {/* Notifications Area */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors border border-slate-200 bg-white"
                aria-label={`Notifications (${unreadCount} unread messages)`}
                aria-expanded={notifOpen}
                aria-haspopup="true"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden"
                  role="region"
                  aria-label="Administrator notifications"
                >
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                    <span className="font-heading font-semibold text-xs uppercase tracking-wider text-slate-700">
                      Notifications
                    </span>
                    <span className="text-xs font-semibold text-[#1e3a8a]">
                      {newMsgCount} new · {unreadCount} unread
                    </span>
                  </div>

                  {unreadMessages.length === 0 && recentCvEvents.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      All caught up — no unread messages or recent CV alerts.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {unreadMessages.map((msg) => (
                        <Link
                          key={msg._id}
                          to="/admin/messages"
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 truncate">{msg.name}</p>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-[#1e3a8a]">
                              New Message
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 truncate mt-0.5">{msg.subject || 'New contact message'}</p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {new Date(msg.createdAt).toLocaleString()}
                          </p>
                        </Link>
                      ))}

                      {recentCvEvents.map((ev) => (
                        <Link
                          key={ev._id}
                          to="/admin/cv"
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900 truncate">{ev.summary}</p>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 flex-shrink-0">
                              CV
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {new Date(ev.createdAt).toLocaleString()}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                    <Link
                      to="/admin/messages"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-[#1e3a8a] hover:underline"
                    >
                      Messages →
                    </Link>
                    <Link
                      to="/admin/cv"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-semibold text-[#1e3a8a] hover:underline"
                    >
                      CV Manager →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
                aria-label="Open administrator profile menu"
                aria-expanded={profileOpen}
                aria-haspopup="true"
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-heading font-bold text-white flex-shrink-0"
                  style={{ backgroundColor: '#0f254d' }}
                >
                  {initials}
                </span>
                <div className="hidden sm:block text-left leading-tight max-w-[140px]">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {admin?.name || 'Administrator'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {admin?.email}
                  </p>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" aria-hidden="true" />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden"
                  role="menu"
                  aria-label="Administrator profile menu"
                >
                  <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2 mb-1">
                      <ShieldCheck className="w-4 h-4 text-[#1e3a8a]" aria-hidden="true" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1e3a8a]">
                        Administrator
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">{admin?.name || 'Admin'}</p>
                    <p className="text-xs text-slate-500 truncate">{admin?.email}</p>
                    {session?.expiresAt && (
                      <p className="text-[11px] text-slate-400 mt-1.5">
                        Session valid until {new Date(session.expiresAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  <div className="p-1.5">
                    <Link
                      to="/admin/profile"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <UserCog className="w-4 h-4 text-slate-500" />
                      Profile Management
                    </Link>
                    <Link
                      to="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <Settings className="w-4 h-4 text-slate-500" />
                      Settings
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-slate-500" />
                      View Portfolio
                    </Link>
                  </div>

                  <div className="p-1.5 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      role="menuitem"
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60"
                    >
                      <LogOut className="w-4 h-4" />
                      {loggingOut ? 'Signing out...' : 'Sign Out'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet
            context={{
              overview,
              overviewLoading,
              overviewError,
              refreshOverview: fetchOverview,
            }}
          />
        </main>
      </div>
    </div>
  );
}
