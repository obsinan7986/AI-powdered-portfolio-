import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SectionWrapper from '../ui/SectionWrapper';
import SectionHeader from '../ui/SectionHeader';
import { SkeletonGrid } from '../ui/SkeletonCard';
import { fetchCertificates } from '../../services/portfolioService';
import { resolveMediaUrl } from '../../utils/media';
import { staggerContainer, staggerItem, viewport } from '../../utils/animations';

function CertCard({ cert, onPreview }) {
  const accent = cert.color || 'var(--color-primary)';
  const hasAttachment = Boolean(cert.fileUrl && cert.fileType && cert.fileType !== 'none');

  return (
    <motion.div
      variants={staggerItem}
      className="card p-5 flex flex-col gap-3 group relative"
    >
      <div className="flex gap-4">
        {/* Icon or Thumbnail */}
        {cert.fileType === 'image' && cert.fileUrl ? (
          <button
            type="button"
            onClick={() => onPreview(cert)}
            className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border transition-transform group-hover:scale-105"
            style={{ borderColor: 'var(--color-border)' }}
            aria-label={`Preview image for ${cert.title}`}
          >
            <img
              src={resolveMediaUrl(cert.fileUrl)}
              alt={cert.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </button>
        ) : (
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0 transition-transform group-hover:scale-110"
            style={{ background: `${accent}20` }}
            aria-hidden="true"
          >
            {cert.fileType === 'pdf' ? '📄' : (cert.emoji || '🏆')}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <h3
                className="font-heading font-semibold text-sm leading-tight"
                style={{ color: 'var(--color-text)' }}
              >
                {cert.title}
              </h3>
              <p className="text-xs mt-0.5" style={{ color: accent, fontWeight: 600 }}>
                {cert.issuer}{cert.subtitle ? ` · ${cert.subtitle}` : ''}
              </p>
              {cert.orgDetails && (
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                  {cert.orgDetails}
                </p>
              )}
              {cert.credentialId && (
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                  Credential ID: {cert.credentialId}
                </p>
              )}
            </div>
            <span className="badge text-xs flex-shrink-0">{cert.issueDate || cert.date}</span>
          </div>

          {cert.description && (
            <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
              {cert.description}
            </p>
          )}

          {/* Action links */}
          {(hasAttachment || cert.verifyUrl) && (
            <div className="flex flex-wrap items-center gap-3 mt-2.5">
              {hasAttachment && (
                <button
                  type="button"
                  onClick={() => onPreview(cert)}
                  className="inline-flex items-center gap-1 text-xs font-medium transition-colors hover:underline"
                  style={{ color: accent }}
                >
                  {cert.fileType === 'pdf' ? 'Preview PDF' : 'View Certificate'}
                </button>
              )}
              {cert.verifyUrl && (
                <a
                  href={cert.verifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium transition-colors hover:underline"
                  style={{ color: accent }}
                  aria-label={`Verify ${cert.title} certificate`}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                    <polyline points="15 3 21 3 21 9"/>
                    <line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                  Verify Certificate
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Accent line on hover */}
      <div
        className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-xl opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background: accent }}
        aria-hidden="true"
      />
    </motion.div>
  );
}

function CertPreviewModal({ cert, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!cert) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-label={cert.title}
      >
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
        <motion.div
          className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl p-6"
          style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)' }}
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
        >
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="font-heading font-bold text-lg" style={{ color: 'var(--color-text)' }}>
                {cert.title}
              </h3>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {cert.issuer} · {cert.issueDate || cert.date}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded-lg text-sm"
              style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-muted)' }}
              aria-label="Close certificate preview"
            >
              ✕
            </button>
          </div>

          {cert.fileType === 'pdf' ? (
            <iframe
              title={`PDF preview for ${cert.title}`}
              src={resolveMediaUrl(cert.fileUrl)}
              className="w-full h-[65vh] rounded-xl"
              style={{ border: '1px solid var(--color-border)' }}
            />
          ) : (
            <img
              src={resolveMediaUrl(cert.fileUrl)}
              alt={cert.title}
              className="w-full max-h-[65vh] object-contain rounded-xl"
              style={{ background: 'var(--color-bg-secondary)' }}
            />
          )}

          <div className="mt-4 flex flex-wrap justify-between items-center gap-3">
            {cert.verifyUrl ? (
              <a
                href={cert.verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
              >
                Verify Certificate
              </a>
            ) : <span />}

            <a
              href={resolveMediaUrl(cert.fileUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              Open in New Tab
            </a>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default function Certifications() {
  const [certs, setCerts]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    fetchCertificates().then(({ data }) => {
      const publishedOnly = (data || []).filter((c) => c.published !== false);
      setCerts(publishedOnly);
      setLoading(false);
    });
  }, []);

  return (
    <SectionWrapper id="certifications" alt ariaLabel="Certifications and Achievements">
      <SectionHeader
        label="Verified Achievements"
        title="Certifications"
        subtitle="Courses, programs, and certificates I have completed and earned."
      />

      {loading ? (
        <SkeletonGrid count={4} cols={2} lines={3} />
      ) : certs.length === 0 ? (
        <p className="text-center py-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          No certifications published yet.
        </p>
      ) : (
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          {certs.map((cert) => (
            <CertCard key={cert._id || cert.id} cert={cert} onPreview={setPreview} />
          ))}
        </motion.div>
      )}

      {preview && <CertPreviewModal cert={preview} onClose={() => setPreview(null)} />}
    </SectionWrapper>
  );
}
