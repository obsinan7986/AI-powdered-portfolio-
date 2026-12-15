import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Archive,
  CheckCircle2,
  Mail,
  MailOpen,
  Reply,
  Save,
  Search,
  User,
} from 'lucide-react';
import api from '../../services/api';
import {
  AdminConfirmButton,
  AdminEmptyState,
  AdminErrorState,
} from '../../components/admin/AdminUI';

const STATUS_TABS = [
  { key: 'all',      label: 'All'      },
  { key: 'new',      label: 'New'      },
  { key: 'read',     label: 'Read'     },
  { key: 'replied',  label: 'Replied'  },
  { key: 'archived', label: 'Archived' },
];

const STATUS_BADGES = {
  new:      { label: 'New',      bg: '#dbeafe', color: '#1e3a8a' },
  read:     { label: 'Read',     bg: '#f1f5f9', color: '#334155' },
  replied:  { label: 'Replied',  bg: '#d1fae5', color: '#065f46' },
  archived: { label: 'Archived', bg: '#fef3c7', color: '#92400e' },
};

export default function MessagesManager() {
  const { refreshOverview } = useOutletContext() || {};

  const [messages, setMessages]         = useState([]);
  const [statusCounts, setStatusCounts] = useState({ all: 0, new: 0, read: 0, replied: 0, archived: 0 });
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [feedback, setFeedback]         = useState({ type: '', text: '' });

  // Search & filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery]               = useState('');

  // Selected message preview state
  const [selectedId, setSelectedId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/messages');
      const list = res.data.data || [];
      setMessages(list);
      setStatusCounts(res.data.statusCounts || {
        all:      list.length,
        new:      list.filter((m) => m.status === 'new').length,
        read:     list.filter((m) => m.status === 'read').length,
        replied:  list.filter((m) => m.status === 'replied').length,
        archived: list.filter((m) => m.status === 'archived').length,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (q) {
        const hay = [m.name, m.email, m.subject, m.message].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [messages, statusFilter, query]);

  const selectedMessage = useMemo(
    () => messages.find((m) => m._id === selectedId) || null,
    [messages, selectedId]
  );

  useEffect(() => {
    setNotesDraft(selectedMessage?.adminNotes || '');
  }, [selectedMessage]);

  const openMessage = async (msg) => {
    setSelectedId(msg._id);
    if (msg.status === 'new' || !msg.read) {
      try {
        await api.patch(`/admin/messages/${msg._id}/mark-read`, { read: true });
        await load();
        refreshOverview?.();
      } catch {
        // non-blocking
      }
    }
  };

  const markRead = async (msg, read) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.patch(`/admin/messages/${msg._id}/mark-read`, { read });
      setFeedback({ type: 'success', text: `Marked message from ${msg.name} as ${read ? 'read' : 'unread'}.` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update read status.' });
    }
  };

  const changeStatus = async (msg, status) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.patch(`/admin/messages/${msg._id}/status`, { status });
      setFeedback({ type: 'success', text: `Updated status to "${status}".` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to update message status.' });
    }
  };

  const saveNotes = async (e) => {
    e.preventDefault();
    if (!selectedMessage) return;
    setSavingNotes(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.patch(`/admin/messages/${selectedMessage._id}/status`, { adminNotes: notesDraft });
      setFeedback({ type: 'success', text: 'Admin notes saved.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to save notes.' });
    } finally {
      setSavingNotes(false);
    }
  };

  const del = async (msg) => {
    setFeedback({ type: '', text: '' });
    try {
      await api.delete(`/admin/messages/${msg._id}`);
      if (selectedId === msg._id) setSelectedId(null);
      setFeedback({ type: 'success', text: `Deleted message from "${msg.name}".` });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to delete message.' });
    }
  };

  return (
    <>
      <Helmet>
        <title>Messages Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Messages Management ({statusCounts.all})
            </h2>
            <p className="text-sm text-slate-500">
              Inspect visitor inquiries, manage statuses, and keep track of replies.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1e3a8a] self-start sm:self-auto">
            <MailOpen className="w-4 h-4" />
            <span>{statusCounts.new} New / Unread</span>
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

        {/* Filter Tabs + Search */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter messages by status">
            {STATUS_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === t.key}
                onClick={() => setStatusFilter(t.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  statusFilter === t.key
                    ? 'bg-[#0f254d] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label} ({statusCounts[t.key] ?? 0})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sender, email, subject..."
              aria-label="Search messages"
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
            />
          </div>
        </div>

        {/* Split Inbox + Preview Panel */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            <div className="lg:col-span-5 h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          </div>
        ) : filtered.length === 0 ? (
          <AdminEmptyState
            icon={Mail}
            title="No messages found"
            description="No contact submissions match the current filter or search query."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Messages Table / List */}
            <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
                {filtered.map((m) => {
                  const badge = STATUS_BADGES[m.status] || STATUS_BADGES.new;
                  const isSelected = m._id === selectedId;
                  return (
                    <div
                      key={m._id}
                      onClick={() => openMessage(m)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openMessage(m);
                        }
                      }}
                      className={`p-4 cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                      style={{
                        borderLeft: m.status === 'new' ? '4px solid #0f254d' : '4px solid transparent',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className={`text-sm truncate ${m.status === 'new' ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                              {m.name}
                            </p>
                            <span
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: badge.bg, color: badge.color }}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate">{m.email}</p>
                        </div>
                        <time className="text-[11px] text-slate-400 flex-shrink-0">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </time>
                      </div>

                      <p className="text-xs font-semibold text-slate-700 mt-2 truncate">
                        {m.subject || 'No subject'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{m.message}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Message Preview Panel */}
            <aside
              className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 sticky top-20"
              aria-label="Message preview panel"
            >
              {!selectedMessage ? (
                <div className="py-12 text-center">
                  <Mail className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="font-heading font-semibold text-sm text-slate-700">
                    Select a message to preview
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Click any message in the list to view full sender details and update its status.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-base text-slate-900 truncate">
                          {selectedMessage.name}
                        </h3>
                        <a
                          href={`mailto:${selectedMessage.email}`}
                          className="text-xs text-[#1e3a8a] hover:underline break-all"
                        >
                          {selectedMessage.email}
                        </a>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Submitted {new Date(selectedMessage.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: (STATUS_BADGES[selectedMessage.status] || STATUS_BADGES.new).bg,
                        color: (STATUS_BADGES[selectedMessage.status] || STATUS_BADGES.new).color,
                      }}
                    >
                      {(STATUS_BADGES[selectedMessage.status] || STATUS_BADGES.new).label}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Subject</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {selectedMessage.subject || 'No subject'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Message</p>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line max-h-60 overflow-y-auto">
                      {selectedMessage.message}
                    </div>
                  </div>

                  {/* Status Controls */}
                  <div className="space-y-2">
                    <label htmlFor="msg-status-select" className="block text-xs font-semibold text-slate-700">
                      Track Message Status
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <select
                        id="msg-status-select"
                        value={selectedMessage.status}
                        onChange={(e) => changeStatus(selectedMessage, e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                      >
                        <option value="new">New (Unread)</option>
                        <option value="read">Read</option>
                        <option value="replied">Replied</option>
                        <option value="archived">Archived</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => markRead(selectedMessage, !selectedMessage.read)}
                        className="px-3 py-2 rounded-xl text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100"
                      >
                        {selectedMessage.read ? 'Mark Unread' : 'Mark Read'}
                      </button>
                    </div>
                  </div>

                  {/* Internal Notes */}
                  <form onSubmit={saveNotes} className="space-y-2">
                    <label htmlFor="msg-notes" className="block text-xs font-semibold text-slate-700">
                      Internal Notes
                    </label>
                    <textarea
                      id="msg-notes"
                      rows={2}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Optional follow-up notes (private to admin)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:border-[#1e3a8a] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={savingNotes}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingNotes ? 'Saving...' : 'Save Notes'}
                    </button>
                  </form>

                  {/* Quick Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(`Re: ${selectedMessage.subject || 'Your message'}`)}`}
                        onClick={() => {
                          if (selectedMessage.status !== 'replied') {
                            changeStatus(selectedMessage, 'replied');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b]"
                      >
                        <Reply className="w-3.5 h-3.5" />
                        Reply via Email
                      </a>
                      {selectedMessage.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => changeStatus(selectedMessage, 'archived')}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          Archive
                        </button>
                      )}
                    </div>

                    <AdminConfirmButton onConfirm={() => del(selectedMessage)} label="Delete" />
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
