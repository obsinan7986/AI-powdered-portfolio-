import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Activity,
  Award,
  CheckCircle2,
  Cpu,
  Download,
  FileText,
  FolderKanban,
  Globe,
  History,
  Inbox,
  Mail,
  MailOpen,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserCog,
} from 'lucide-react';
import { AdminEmptyState, AdminErrorState, AdminStatCard } from '../../components/admin/AdminUI';

const ACTIVITY_TABS = [
  { key: 'all',     label: 'All'     },
  { key: 'project', label: 'Projects'},
  { key: 'skill',   label: 'Skills'  },
  { key: 'profile', label: 'Profile' },
  { key: 'admin',   label: 'Admin'   },
];

const QUICK_ACTIONS = [
  {
    label: 'Add New Project',
    description: 'Create and publish a portfolio project',
    to: '/admin/projects?action=new',
    icon: Plus,
    primary: true,
    ready: true,
  },
  {
    label: 'Add New Skill',
    description: 'Add a technology or tool to skills',
    to: '/admin/skills?focus=new',
    icon: Cpu,
    primary: false,
    ready: true,
  },
  {
    label: 'Update Profile',
    description: 'Bio, contact links & availability',
    to: '/admin/profile',
    icon: UserCog,
    primary: false,
    ready: true,
  },
  {
    label: 'Upload Certificate',
    description: 'Add verified courses & credentials',
    to: '/admin/certificates',
    icon: Upload,
    primary: false,
    ready: true,
  },
  {
    label: 'Update CV',
    description: 'Replace resume & track downloads',
    to: '/admin/cv',
    icon: FileText,
    primary: false,
    ready: true,
  },
];

function getActivityMeta(group) {
  switch (group) {
    case 'project':
      return { icon: FolderKanban, bg: '#eff6ff', color: '#1e3a8a', label: 'Project' };
    case 'skill':
      return { icon: Cpu, bg: '#ecfdf5', color: '#047857', label: 'Skill' };
    case 'profile':
      return { icon: UserCog, bg: '#f5f3ff', color: '#5b21b6', label: 'Profile' };
    default:
      return { icon: ShieldCheck, bg: '#f1f5f9', color: '#0f254d', label: 'Admin' };
  }
}

export default function Overview() {
  const { overview, overviewLoading, overviewError, refreshOverview } = useOutletContext();
  const [activityFilter, setActivityFilter] = useState('all');

  const counts     = overview?.counts || {};
  const siteStats  = overview?.siteStats || {};
  const ready      = overview?.modulesReady || {};
  const activities = overview?.recentActivities || [];

  const filteredActivities = useMemo(() => {
    if (activityFilter === 'all') return activities;
    return activities.filter((item) => item.group === activityFilter);
  }, [activities, activityFilter]);

  return (
    <>
      <Helmet>
        <title>Dashboard Overview | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-6">
        {/* Top welcome & refresh bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-slate-900">
              Portfolio Overview
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Real-time metrics and activity loaded from MongoDB.
            </p>
          </div>
          <button
            type="button"
            onClick={refreshOverview}
            disabled={overviewLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors self-start sm:self-auto disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${overviewLoading ? 'animate-spin' : ''}`} />
            {overviewLoading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>

        {overviewError && (
          <AdminErrorState message={overviewError} onRetry={refreshOverview} />
        )}

        {/* Primary 6 Statistic Cards */}
        <section aria-label="Portfolio statistics">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <AdminStatCard
              icon={FolderKanban}
              label="Total Projects"
              value={counts.totalProjects}
              sublabel="All projects stored in database"
              accent="navy"
              loading={overviewLoading}
              to="/admin/projects"
            />
            <AdminStatCard
              icon={Globe}
              label="Published Projects"
              value={counts.publishedProjects}
              sublabel="Visible on public portfolio"
              badge="Live"
              accent="emerald"
              loading={overviewLoading}
              to="/admin/projects"
            />
            <AdminStatCard
              icon={Cpu}
              label="Total Skills"
              value={counts.totalSkills}
              sublabel="Across all technical categories"
              accent="navy"
              loading={overviewLoading}
              to="/admin/skills"
            />
            <AdminStatCard
              icon={Award}
              label="Total Certificates"
              value={counts.totalCertificates}
              sublabel={ready.certificates ? 'Verified credentials in database' : 'Certificates DB module pending'}
              badge={ready.certificates ? 'Active' : 'Pending'}
              accent={ready.certificates ? 'emerald' : 'amber'}
              loading={overviewLoading}
              to="/admin/certificates"
            />
            <AdminStatCard
              icon={Mail}
              label="Total Messages"
              value={counts.totalMessages}
              sublabel="Contact inquiries received"
              accent="slate"
              loading={overviewLoading}
              to="/admin/messages"
            />
            <AdminStatCard
              icon={MailOpen}
              label="Unread Messages"
              value={counts.unreadMessages}
              sublabel={counts.unreadMessages > 0 ? 'Requires your attention' : 'Inbox all caught up'}
              badge={counts.unreadMessages > 0 ? 'Action needed' : 'Clear'}
              accent={counts.unreadMessages > 0 ? 'amber' : 'emerald'}
              loading={overviewLoading}
              to="/admin/messages"
            />
          </div>
        </section>

        {/* Secondary Real Engagement Metrics */}
        <section
          aria-label="Engagement counters"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div className="rounded-2xl bg-white border border-slate-200 px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center flex-shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xl font-heading font-bold text-slate-900">
                {overviewLoading ? '—' : siteStats.cvDownloads ?? 0}
              </p>
              <p className="text-xs text-slate-500">Tracked CV Downloads</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xl font-heading font-bold text-slate-900">
                {overviewLoading ? '—' : siteStats.contactForms ?? 0}
              </p>
              <p className="text-xs text-slate-500">Contact Form Submissions</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 px-5 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xl font-heading font-bold text-slate-900">
                {overviewLoading ? '—' : siteStats.chatMessages ?? 0}
              </p>
              <p className="text-xs text-slate-500">AI Assistant Conversations</p>
            </div>
          </div>
        </section>

        {/* Quick Actions + Recent Activities Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Quick Actions */}
          <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col">
            <div className="mb-4">
              <h3 className="font-heading font-bold text-base text-slate-900">Quick Actions</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Jump directly to common portfolio management tasks.
              </p>
            </div>

            <div className="space-y-2.5 flex-1">
              {QUICK_ACTIONS.map(({ label, description, to, icon: Icon, primary, ready: isReady }) => (
                <Link
                  key={label}
                  to={to}
                  className={`flex items-center gap-3.5 p-3.5 rounded-xl border transition-all ${
                    primary
                      ? 'bg-[#0f254d] text-white border-[#0f254d] hover:bg-[#17346b]'
                      : 'bg-slate-50/70 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      primary ? 'bg-white/15 text-white' : 'bg-white text-[#1e3a8a] border border-slate-200'
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-semibold truncate ${primary ? 'text-white' : 'text-slate-900'}`}>
                        {label}
                      </p>
                      {!isReady && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          Planned
                        </span>
                      )}
                    </div>
                    <p className={`text-xs truncate ${primary ? 'text-blue-100' : 'text-slate-500'}`}>
                      {description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent Activities */}
          <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#1e3a8a]" aria-hidden="true" />
                  <h3 className="font-heading font-bold text-base text-slate-900">Recent Activities</h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live database updates &amp; audit events (prepared for Audit Logs module).
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter recent activities">
                {ACTIVITY_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={activityFilter === t.key}
                    onClick={() => setActivityFilter(t.key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      activityFilter === t.key
                        ? 'bg-[#0f254d] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {overviewLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : filteredActivities.length === 0 ? (
              <AdminEmptyState
                icon={Inbox}
                title="No recorded activities in this category"
                description={
                  activityFilter === 'profile'
                    ? 'Profile changes will appear here once Profile Management is enabled in a later part.'
                    : 'Actions performed in the dashboard will appear here automatically.'
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredActivities.map((item) => {
                  const meta = getActivityMeta(item.group);
                  const ItemIcon = meta.icon;
                  return (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{ backgroundColor: meta.bg, color: meta.color }}
                        aria-hidden="true"
                      >
                        <ItemIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                          <span
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: meta.bg, color: meta.color }}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                          <time className="text-[11px] text-slate-400 flex-shrink-0">
                            {new Date(item.timestamp).toLocaleString()}
                          </time>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#1e3a8a]" aria-hidden="true" />
                Audit events are persisted in MongoDB (<code className="text-slate-700">AuditLog</code>)
              </span>
              <Link to="/admin/audit-logs" className="font-semibold text-[#1e3a8a] hover:underline">
                View Full Audit Logs →
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
