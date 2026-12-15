import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import api from '../../services/api';
import { resolveMediaUrl } from '../../utils/media';
import { AdminConfirmButton, AdminEmptyState, AdminErrorState } from '../../components/admin/AdminUI';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BackupManager() {
  const { refreshOverview } = useOutletContext() || {};

  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [runningBackup, setRunningBackup] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/backup');
      setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load backup & maintenance data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createBackupNow = async () => {
    setRunningBackup(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.post('/admin/backup/create');
      setFeedback({ type: 'success', text: res.data.message || 'Database backup created and verified.' });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Backup failed.' });
      await load();
      refreshOverview?.();
    } finally {
      setRunningBackup(false);
    }
  };

  const runPrune = async () => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.post('/admin/backup/maintenance/prune');
      const d = res.data.data;
      setFeedback({
        type: 'success',
        text: `Cleanup complete: pruned ${d.prunedSessions} expired session(s) and ${d.prunedSystemLogs} expired system log(s).`,
      });
      await load();
      refreshOverview?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Maintenance cleanup failed.' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) return <AdminErrorState message={error} onRetry={load} />;

  const backups = data?.backups || [];
  const lastSuccess = data?.lastSuccessfulBackup;
  const lastFailure = data?.lastFailedBackup;
  const dbStats = data?.dbStats || {};
  const counts = dbStats.counts || {};

  const hasRecentFailure =
    lastFailure &&
    (!lastSuccess || new Date(lastFailure.createdAt) > new Date(lastSuccess.createdAt));

  return (
    <>
      <Helmet>
        <title>Backup &amp; Maintenance | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading font-bold text-xl text-slate-900">
              Backup &amp; Maintenance
            </h2>
            <p className="text-sm text-slate-500">
              Create checksum-verified MongoDB backups, monitor failures, and inspect database health.
            </p>
          </div>

          <button
            type="button"
            onClick={createBackupNow}
            disabled={runningBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] disabled:opacity-60 self-start sm:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${runningBackup ? 'animate-spin' : ''}`} />
            {runningBackup ? 'Creating & Verifying...' : 'Run Manual Backup'}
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

        {/* Failure Alert Notification */}
        {hasRecentFailure && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3" role="alert">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-red-900">Latest Backup Attempt Failed</p>
              <p className="text-xs text-red-700 mt-0.5">
                {lastFailure.errorMessage} ({new Date(lastFailure.createdAt).toLocaleString()})
              </p>
            </div>
          </div>
        )}

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center gap-2 text-[#1e3a8a] mb-2">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Backup Status</span>
            </div>
            <p className="text-base font-heading font-bold text-slate-900">
              {hasRecentFailure
                ? 'Attention Needed (Latest Failed)'
                : lastSuccess
                ? 'Verified & Protected'
                : 'No Backup Created Yet'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Stored privately in {data?.storageLocation}. Never publicly exposed.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Last Successful Backup
            </p>
            <p className="text-sm font-semibold text-slate-900">
              {lastSuccess ? new Date(lastSuccess.createdAt).toLocaleString() : 'None recorded'}
            </p>
            <p className="text-xs text-slate-500 mt-1 truncate">
              {lastSuccess
                ? `${lastSuccess.totalRecords} records · ${formatBytes(lastSuccess.sizeBytes)} · SHA-256 ${lastSuccess.checksumSha256?.slice(0, 12)}...`
                : 'Click "Run Manual Backup" to create your first verified snapshot.'}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center gap-2 text-[#1e3a8a] mb-2">
              <HardDrive className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Database Footprint</span>
            </div>
            <p className="text-base font-heading font-bold text-slate-900">
              {dbStats.dbName} ({dbStats.collections} collections)
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Data: {formatBytes(dbStats.dataSize)} · Storage: {formatBytes(dbStats.storageSize)} · {dbStats.indexes} indexes
            </p>
          </div>
        </div>

        {/* Backup History */}
        <section className="space-y-3">
          <h3 className="font-heading font-bold text-base text-slate-900">
            Backup History ({backups.length})
          </h3>

          {backups.length === 0 ? (
            <AdminEmptyState
              icon={DatabaseBackup}
              title="No backup history yet"
              description="Run a manual backup to create and verify a snapshot of your MongoDB portfolio."
            />
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Snapshot File</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Records</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4">SHA-256</th>
                    <th className="py-3 px-4 text-right">Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {backups.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-800">{b.filename}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                            b.status === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{b.totalRecords ?? 0}</td>
                      <td className="py-3 px-4 text-slate-600">{formatBytes(b.sizeBytes)}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {b.checksumSha256 ? `${b.checksumSha256.slice(0, 14)}...` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {b.status === 'verified' && b.verified ? (
                          <a
                            href={resolveMediaUrl(`/api/admin/backup/${b._id}/download`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </a>
                        ) : (
                          <span className="text-red-600 truncate max-w-[160px] inline-block" title={b.errorMessage}>
                            {b.errorMessage || 'Failed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Maintenance & Restore Guide */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#1e3a8a]" />
                <h3 className="font-heading font-bold text-base text-slate-900">Database Maintenance</h3>
              </div>
              <AdminConfirmButton onConfirm={runPrune} label="Prune Expired Data" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {Object.entries(counts).map(([name, val]) => (
                <div key={name} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-600 capitalize">{name}</span>
                  <span className="font-bold text-slate-900">{val}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Pruning removes expired sessions and system logs older than {data?.retentionDays || 30} days. Append-only audit logs are never deleted.
            </p>
          </section>

          <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <h3 className="font-heading font-bold text-base text-slate-900 pb-3 border-b border-slate-100">
              How to Restore Backups
            </h3>
            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>
                Download a <strong>Verified</strong> JSON snapshot from the Backup History table above (stored privately, authenticated admin access only).
              </li>
              <li>
                Verify the file&apos;s SHA-256 checksum matches the recorded <code className="text-slate-800">checksumSha256</code> before restoring.
              </li>
              <li>
                For MongoDB Atlas full-cluster snapshots, use <code className="text-slate-800">mongodump --uri=&quot;$MONGODB_URI&quot;</code> and <code className="text-slate-800">mongorestore --uri=&quot;$MONGODB_URI&quot; --drop</code>, or re-import individual collections from the JSON snapshot via a maintenance script / MongoDB Compass.
              </li>
              <li>
                After restoring, verify <code className="text-slate-800">GET /api/health</code> and re-run <code className="text-slate-800">npm run create-admin</code> if administrator credentials need syncing.
              </li>
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
