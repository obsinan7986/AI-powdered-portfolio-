/**
 * Portfolio data fetchers.
 * Each function tries the API first; on any network/server error
 * it falls back to the local static JSON so the site never looks empty.
 */
import api from './api';
import fallback from '../data/fallback.json';

let profilePromise = null;
let educationPromise = null;
let cvPromise = null;
let publicSettingsPromise = null;

async function safeFetch(apiFn, fallbackData) {
  try {
    const res = await apiFn();
    return { data: res.data.data, grouped: res.data.grouped || null, error: null };
  } catch {
    return { data: fallbackData, grouped: null, error: 'offline' };
  }
}

export const fetchProfile = () => {
  if (!profilePromise) {
    profilePromise = safeFetch(() => api.get('/profile'), fallback.profile).finally(() => {
      setTimeout(() => {
        profilePromise = null;
      }, 5000);
    });
  }
  return profilePromise;
};

export const fetchEducation = () => {
  if (!educationPromise) {
    educationPromise = safeFetch(() => api.get('/education'), fallback.education).finally(() => {
      setTimeout(() => {
        educationPromise = null;
      }, 5000);
    });
  }
  return educationPromise;
};

const DEFAULT_CV_INFO = {
  enabled: true,
  buttonLabel: 'Download CV',
  hasUploadedCv: false,
  hasAnyCvInDb: false,
  cv: null,
};

export const fetchActiveCv = () => {
  if (!cvPromise) {
    cvPromise = safeFetch(() => api.get('/cv/active'), DEFAULT_CV_INFO).finally(() => {
      setTimeout(() => {
        cvPromise = null;
      }, 5000);
    });
  }
  return cvPromise;
};

const DEFAULT_PUBLIC_SETTINGS = {
  publicCvEnabled: true,
  cvButtonLabel: 'Download CV',
  maintenanceMode: false,
  maintenanceMessage: 'Portfolio is currently undergoing scheduled maintenance.',
  showServices: true,
  showTestimonials: true,
  showCertifications: true,
  aiChatEnabled: true,
  defaultTheme: 'dark',
  defaultAccent: 'blue',
  seoTitle: 'Obsa Tesfaye Demesa | Full-Stack Developer (MERN)',
  seoDescription: 'Full-Stack Developer (MERN) and 4th-year Computer Science student at Haramaya University. Building scalable web applications with React, Node.js, Express, and MongoDB.',
};

export const fetchPublicSettings = () => {
  if (!publicSettingsPromise) {
    publicSettingsPromise = safeFetch(() => api.get('/settings/public'), DEFAULT_PUBLIC_SETTINGS).finally(() => {
      setTimeout(() => {
        publicSettingsPromise = null;
      }, 5000);
    });
  }
  return publicSettingsPromise;
};

export const fetchCertificates = ()       => safeFetch(() => api.get('/certificates'), fallback.certificates);
export const fetchProjects     = (params) => safeFetch(() => api.get('/projects', { params }), fallback.projects);
export const fetchExperience   = ()       => safeFetch(() => api.get('/experience'), fallback.experience);
export const fetchSkills       = ()       => safeFetch(() => api.get('/skills'), fallback.skills);

export const submitContact = (formData) => api.post('/contact', formData);

export const trackCvDownload = () =>
  api.post('/cv-download').catch(() => {}); // fire-and-forget — never block UI
