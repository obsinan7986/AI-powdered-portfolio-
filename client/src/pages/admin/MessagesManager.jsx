import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Mail } from 'lucide-react';
import api from '../../services/api';
import { AdminConfirmButton, AdminEmptyState, AdminErrorState } from '../../components/admin/AdminUI';

export default function MessagesManager() {
  const { refreshOverview } = useOutletContext() || {};
  const [messages, setMessages] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [filter, setFilter]     = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/messages');
      setMessages(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id, read) => {
    try {
      await api.patch(`/admin/messages/${id}/mark-read`, { read });
      await load();
      refreshOverview?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update message status.');
    }
  };

  const del = async (id) => {
    try {
      await api.delete(`/admin/messages/${id}`);
      await load();
      refreshOverview?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete message.');
    }
  };

  const filtered = useMemo(() => {
    if (filter === 'unread') return messages.filter((m) => !m.read);
    if (filter === 'read') return messages.filter((m) => m.read);
    return messages;
  }, [messages, filter]);

  return (
    <>
      <Helmet>
        <title>Messages | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Messages ({messages.length})
            </h2>
            <p className="text-sm text-slate-500">Review and manage contact inquiries from visitors.</p>
          </div>

          <div className="flex gap-1.5">
            {[
              ['all', 'All'],
              ['unread', 'Unread'],
              ['read', 'Read'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  filter === key
                    ? 'bg-[#0f254d] text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && <AdminErrorState message={error} onRetry={load} />}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <AdminEmptyState
            icon={Mail}
            title="No messages found"
            description={filter === 'unread' ? 'You have no unread messages.' : 'Contact form submissions will appear here.'}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((m) => (
              <div
                key={m._id}
                className="rounded-2xl bg-white border border-slate-200 p-5"
                style={{
                  borderLeft: m.read ? '4px solid #cbd5e1' : '4px solid #0f254d',
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-heading font-semibold text-sm text-slate-900">{m.name}</p>
                      <span className="text-xs text-slate-500">— {m.email}</span>
                      {!m.read && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-[#1e3a8a]">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(m.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => markRead(m._id, !m.read)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 transition-colors"
                    >
                      {m.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <AdminConfirmButton onConfirm={() => del(m._id)} label="Delete" />
                  </div>
                </div>

                {m.subject && (
                  <p className="text-xs font-semibold text-slate-700 mb-1">Subject: {m.subject}</p>
                )}
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{m.message}</p>

                <div className="mt-3 pt-3 border-t border-slate-100">
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message'}`)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e3a8a] hover:underline"
                  >
                    Reply via Email →
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
