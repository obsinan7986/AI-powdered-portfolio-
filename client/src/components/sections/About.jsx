import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import SectionWrapper from '../ui/SectionWrapper';
import SectionHeader from '../ui/SectionHeader';
import { fetchActiveCv, fetchEducation, fetchProfile, trackCvDownload } from '../../services/portfolioService';
import { resolveMediaUrl } from '../../utils/media';
import fallback from '../../data/fallback.json';
import { fadeUp, staggerContainer, staggerItem, viewport } from '../../utils/animations';

const STATS = [
  { value: '4th',  label: 'Year Student'          },
  { value: '2+',   label: 'Projects Completed'    },
  { value: '1',    label: 'Internship'             },
  { value: '2027', label: 'Expected Graduation'    },
];

const LANGUAGES = [
  { name: 'Afaan Oromo', level: 'Native'       },
  { name: 'Amharic',     level: 'Fluent'        },
  { name: 'English',     level: 'Intermediate'  },
];

export default function About() {
  const [profile, setProfile] = useState(fallback.profile);
  const [primaryEdu, setPrimaryEdu] = useState(fallback.education?.[0] || null);
  const [cvInfo, setCvInfo] = useState({ enabled: true, buttonLabel: 'Download CV', hasUploadedCv: false });

  useEffect(() => {
    fetchProfile().then(({ data }) => {
      if (data) setProfile(data);
    });
    fetchEducation().then(({ data }) => {
      const published = (data || []).filter((e) => e.published !== false);
      if (published.length > 0) setPrimaryEdu(published[0]);
      else setPrimaryEdu(null);
    });
    fetchActiveCv().then(({ data }) => {
      if (data) setCvInfo(data);
    });
  }, []);

  const paragraphs = (profile.aboutMe || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const languages = Array.isArray(profile.languages) && profile.languages.length > 0
    ? profile.languages
    : LANGUAGES;

  return (
    <SectionWrapper id="about" alt ariaLabel={`About ${profile.fullName || 'Obsa Tesfaye'}`}>
      <SectionHeader
        label="Get to Know Me"
        title="About Me"
        subtitle={profile.professionalTitle || 'A passionate developer who loves turning ideas into real, impactful software.'}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

        {/* ---- Left: Bio ---- */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          className="space-y-5"
        >
          {paragraphs.map((text, idx) => (
            <motion.p
              key={idx}
              variants={staggerItem}
              className="text-base leading-relaxed"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {text}
            </motion.p>
          ))}

          {/* Education card */}
          {primaryEdu && (
            <motion.div
              variants={staggerItem}
              className="card p-5 mt-4"
              style={{ borderLeft: '3px solid var(--color-primary)' }}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-primary-light)' }}>
                  <GradCapIcon />
                </div>
                <div>
                  <p className="font-heading font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
                    {primaryEdu.degree}{primaryEdu.department ? ` in ${primaryEdu.department}` : ''}
                  </p>
                  <p className="text-sm" style={{ color: 'var(--color-primary)' }}>
                    {primaryEdu.institution}{primaryEdu.location ? ` — ${primaryEdu.location}` : ''}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                    {[
                      primaryEdu.academicLevel,
                      primaryEdu.graduationYear ? `Expected Graduation: ${primaryEdu.graduationYear}` : null,
                      primaryEdu.status === 'current' ? 'In Progress' : 'Completed',
                    ].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Languages */}
          <motion.div variants={staggerItem} className="mt-4">
            <p className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text-muted)' }}>Languages</p>
            <div className="flex flex-wrap gap-2">
              {languages.map(({ name, level }) => (
                <span key={name} className="badge">
                  {name} <span style={{ color: 'var(--color-primary)', marginLeft: '4px' }}>· {level}</span>
                </span>
              ))}
            </div>
          </motion.div>

          {/* CTA */}
          <motion.div variants={staggerItem} className="flex gap-3 pt-2">
            {cvInfo.enabled && (
              <a
                href={cvInfo.hasUploadedCv ? resolveMediaUrl('/api/cv/download') : '/Obsa_Tesfaye_CV.pdf'}
                download={cvInfo.cv?.originalName || 'Obsa_Tesfaye_CV.pdf'}
                className="btn btn-primary"
                onClick={() => {
                  if (!cvInfo.hasUploadedCv) trackCvDownload();
                }}
              >
                <DownloadIcon /> {cvInfo.buttonLabel || 'Download CV'}
              </a>
            )}
            <button
              onClick={() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })}
              className="btn btn-ghost"
            >
              Contact Me
            </button>
          </motion.div>
        </motion.div>

        {/* ---- Right: Stats grid ---- */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
        >
          <div className="grid grid-cols-2 gap-4 mb-8">
            {STATS.map(({ value, label }) => (
              <motion.div
                key={label}
                variants={staggerItem}
                className="card p-6 text-center"
              >
                <p
                  className="font-heading font-extrabold text-3xl mb-1"
                  style={{ color: 'var(--color-primary)' }}
                >
                  {value}
                </p>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  {label}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Availability badge */}
          <motion.div
            variants={fadeUp}
            className="card p-5 flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-primary-light)' }}>
              <span className="text-xl" role="img" aria-label="Location">📍</span>
            </div>
            <div>
              <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>
                Based in {profile.location || 'Ethiopia'}
              </p>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                {profile.availability || 'Open to remote opportunities'}
              </p>
            </div>
          </motion.div>
        </motion.div>

      </div>
    </SectionWrapper>
  );
}

function GradCapIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  );
}
function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}
