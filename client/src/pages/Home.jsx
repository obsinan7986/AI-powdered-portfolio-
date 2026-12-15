/**
 * Home Page — single-page portfolio layout.
 * Respects public visibility & maintenance settings from GET /api/settings/public.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Hero           from '../components/sections/Hero';
import About          from '../components/sections/About';
import Experience     from '../components/sections/Experience';
import Certifications from '../components/sections/Certifications';
import Skills         from '../components/sections/Skills';
import Projects       from '../components/sections/Projects';
import Services       from '../components/sections/Services';
import Testimonials   from '../components/sections/Testimonials';
import Contact        from '../components/sections/Contact';
import { fetchPublicSettings } from '../services/portfolioService';

export default function Home() {
  const [settings, setSettings] = useState({
    maintenanceMode: false,
    maintenanceMessage: '',
    showServices: true,
    showTestimonials: true,
    showCertifications: true,
    seoTitle: 'Obsa Tesfaye Demesa | Full-Stack Developer (MERN)',
    seoDescription:
      'Full-Stack Developer (MERN) and 4th-year Computer Science student at Haramaya University. Building scalable web applications with React, Node.js, Express, and MongoDB.',
  });

  useEffect(() => {
    fetchPublicSettings().then(({ data }) => {
      if (data) setSettings((prev) => ({ ...prev, ...data }));
    });
  }, []);

  if (settings.maintenanceMode) {
    return (
      <>
        <Helmet>
          <title>{settings.seoTitle || 'Maintenance | Obsa Tesfaye'}</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <section
          className="min-h-[80vh] flex items-center justify-center px-6 py-24 text-center"
          style={{ background: 'var(--color-bg)' }}
        >
          <div className="card max-w-lg p-8 space-y-4">
            <span className="badge badge-primary">Scheduled Maintenance</span>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl" style={{ color: 'var(--color-text)' }}>
              We&apos;ll be right back
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
              {settings.maintenanceMessage || 'Portfolio is currently undergoing scheduled maintenance. Please check back shortly.'}
            </p>
            <div className="pt-2">
              <Link to="/admin/login" className="btn btn-outline btn-sm">
                Administrator Sign In
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{settings.seoTitle || 'Obsa Tesfaye Demesa | Full-Stack Developer (MERN)'}</title>
        <meta
          name="description"
          content={
            settings.seoDescription ||
            'Full-Stack Developer (MERN) and 4th-year Computer Science student at Haramaya University. Building scalable web applications with React, Node.js, Express, and MongoDB.'
          }
        />
        <meta property="og:title"       content={settings.seoTitle || 'Obsa Tesfaye Demesa | Full-Stack Developer'} />
        <meta property="og:description" content={settings.seoDescription || 'Personal portfolio of Obsa Tesfaye — MERN stack developer.'} />
        <meta property="og:type"        content="website" />
        <meta property="og:url"         content={import.meta.env.VITE_SITE_URL || 'https://obsa-portfolio.vercel.app'} />
        <meta property="og:image"       content="/images/og-image.jpg" />
        <meta name="twitter:card"       content="summary_large_image" />
        <meta name="twitter:title"      content={settings.seoTitle || 'Obsa Tesfaye Demesa | Full-Stack Developer'} />
        <meta name="twitter:description" content={settings.seoDescription || 'Personal portfolio of Obsa Tesfaye — MERN stack developer.'} />
      </Helmet>

      <Hero />
      <About />
      <Experience />
      {settings.showCertifications !== false && <Certifications />}
      <Skills />
      <Projects />
      {settings.showServices !== false && <Services />}
      {settings.showTestimonials !== false && <Testimonials />}
      <Contact />
    </>
  );
}
