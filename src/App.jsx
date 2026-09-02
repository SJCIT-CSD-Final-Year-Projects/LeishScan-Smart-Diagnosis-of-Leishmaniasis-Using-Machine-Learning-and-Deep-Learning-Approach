import { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import DiagnoseSection from './components/DiagnoseSection';
import HistorySection from './components/HistorySection';
import AboutSection from './components/AboutSection';
import HowItWorks from './components/HowItWorks';
import NearbyHospitals from './components/NearbyHospitals';
import Footer from './components/Footer';
import SettingsPanel from './components/SettingsPanel';
import AuthModal from './components/AuthModal';
import ChatBot from './components/ChatBot';

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const handleLoginClick = () => {
    setAuthMode('login');
    setAuthOpen(true);
  };

  const handleSignUpClick = () => {
    setAuthMode('signup');
    setAuthOpen(true);
  };

  return (
    <div className="min-h-screen relative">
      {/* Global background — hero style across entire site */}
      <div className="fixed inset-0 z-0">
        <img
          src="/images/hero-bg.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a3d1f]/90 via-[#1A6B3C]/85 to-[#0D7377]/80" />
        <svg className="absolute inset-0 w-full h-full opacity-[0.06]" aria-hidden="true">
          <defs>
            <pattern id="globalCells" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
              <circle cx="30" cy="30" r="18" fill="none" stroke="white" strokeWidth="0.5" />
              <circle cx="30" cy="30" r="6" fill="none" stroke="white" strokeWidth="0.3" />
              <circle cx="0" cy="0" r="12" fill="none" stroke="white" strokeWidth="0.3" />
              <circle cx="60" cy="0" r="12" fill="none" stroke="white" strokeWidth="0.3" />
              <circle cx="0" cy="60" r="12" fill="none" stroke="white" strokeWidth="0.3" />
              <circle cx="60" cy="60" r="12" fill="none" stroke="white" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#globalCells)" />
        </svg>
      </div>

      {/* All page content on top */}
      <div className="relative z-10">
      <Navbar onSettingsClick={() => setSettingsOpen(true)} />
      <main>
        <Hero />
        <DiagnoseSection />
        <HistorySection onLoginClick={handleLoginClick} />
        <AboutSection />
        <HowItWorks />
        <NearbyHospitals />
      </main>
      <Footer />
      </div>

      {/* Overlays */}
      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onLoginClick={handleLoginClick}
        onSignUpClick={handleSignUpClick}
      />
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        initialMode={authMode}
      />
      <ChatBot />
    </div>
  );
}
