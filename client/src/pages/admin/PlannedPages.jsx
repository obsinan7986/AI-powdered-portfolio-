import { useOutletContext } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Award, ExternalLink, FileText, GraduationCap, Settings, UserCog } from 'lucide-react';
import { PlannedModulePlaceholder } from '../../components/admin/AdminUI';

export function ProfilePlaceholder() {
  return (
    <>
      <Helmet>
        <title>Profile Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <PlannedModulePlaceholder
        icon={UserCog}
        title="Profile Management"
        partLabel="Planned Module"
        description="This module will manage your public hero bio, role taglines, contact details, social links, availability badge, and profile photo directly from MongoDB."
        existingNote="Currently, public profile content is served from static component data in Hero, About, Contact, and Footer without fake edits."
        plannedFeatures={[
          'Edit name, headline, and typing taglines',
          'Update bio paragraphs and availability status',
          'Manage social links (GitHub, LinkedIn, Telegram)',
          'Update profile photo and spoken languages',
          'Auto-sync AI Assistant context with profile changes',
        ]}
      />
    </>
  );
}

export function EducationPlaceholder() {
  return (
    <>
      <Helmet>
        <title>Education Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <PlannedModulePlaceholder
        icon={GraduationCap}
        title="Education Management"
        partLabel="Planned Module"
        description="This module will manage your academic degrees, universities, study timelines, and highlights in MongoDB."
        existingNote="Currently, BSc Computer Science at Haramaya University is rendered statically on the public portfolio."
        plannedFeatures={[
          'Add, edit, and reorder education entries',
          'Track degree status and graduation timeline',
          'Manage academic highlights and coursework',
        ]}
      />
    </>
  );
}

export function CertificatesPlaceholder() {
  return (
    <>
      <Helmet>
        <title>Certificates Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <PlannedModulePlaceholder
        icon={Award}
        title="Certificates Management"
        partLabel="Planned Module"
        description="This module will allow you to add, organize, and verify certificates in MongoDB, replacing the static list in the public Certifications section."
        existingNote="No Certificate database collection exists yet; Overview reflects 0 database records honestly until this module is implemented."
        plannedFeatures={[
          'Create, update, and reorder certificates',
          'Attach issuer, issue date, and verification URLs',
          'Toggle certificate visibility on the portfolio',
        ]}
      />
    </>
  );
}

export function CvPlaceholder() {
  const { overview } = useOutletContext() || {};
  const downloads = overview?.siteStats?.cvDownloads ?? 0;

  return (
    <>
      <Helmet>
        <title>CV Management | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <PlannedModulePlaceholder
        icon={FileText}
        title="CV Management"
        partLabel="Planned Module"
        description="This module will let you upload a new PDF resume, maintain version history, and manage the active downloadable CV."
        existingNote={`Current active file is static (/Obsa_Tesfaye_CV.pdf) with ${downloads} real tracked download(s) in MongoDB Stats.`}
        plannedFeatures={[
          'Upload and replace PDF CV securely',
          'Maintain version history and active toggle',
          'View real-time download analytics',
        ]}
        actionSlot={
          <a
            href="/Obsa_Tesfaye_CV.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0f254d] hover:bg-[#17346b] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview Current Static CV
          </a>
        }
      />
    </>
  );
}

export function SettingsPlaceholder() {
  return (
    <>
      <Helmet>
        <title>Settings | Obsa Portfolio Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <PlannedModulePlaceholder
        icon={Settings}
        title="Settings"
        partLabel="Planned Module"
        description="This module will store site-wide configuration, maintenance mode, AI assistant toggles, SEO metadata, and security preferences in MongoDB."
        plannedFeatures={[
          'Site-wide SEO title & meta description',
          'Maintenance mode toggle for public pages',
          'AI Chat assistant enable/disable & model config',
          'Security, audit logs & backup controls',
        ]}
      />
    </>
  );
}
