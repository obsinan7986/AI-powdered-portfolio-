/**
 * Layout
 * Wraps public pages with Navbar + Footer + skip-to-content link + conditional ChatWidget.
 */

import { useEffect, useState } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import ChatWidget from '../ui/ChatWidget';
import { fetchPublicSettings } from '../../services/portfolioService';

export default function Layout({ children }) {
  const [aiEnabled, setAiEnabled] = useState(true);

  useEffect(() => {
    fetchPublicSettings().then(({ data }) => {
      if (data) setAiEnabled(data.aiChatEnabled !== false && !data.maintenanceMode);
    });
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] btn btn-primary btn-sm"
        style={{ padding: '0.5rem 1rem' }}
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" style={{ flex: 1 }} tabIndex="-1">
        {children}
      </main>

      <Footer />
      {aiEnabled && <ChatWidget />}
    </div>
  );
}
