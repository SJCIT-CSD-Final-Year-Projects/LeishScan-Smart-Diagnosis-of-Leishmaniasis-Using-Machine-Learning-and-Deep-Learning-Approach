import { useState, useEffect } from 'react';
import { Menu, X, Microscope, Settings } from 'lucide-react';

const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'Diagnose', href: '#predict' },
  { label: 'About Leishmaniasis', href: '#about' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Nearby Hospitals', href: '#nearby-hospitals' },
];

export default function Navbar({ onSettingsClick }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('#home');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);

      const sections = ['home', 'predict', 'about', 'how-it-works', 'nearby-hospitals'];
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 120) {
            setActiveSection(`#${sections[i]}`);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      window.history.replaceState(null, '', href);
    }
  };

  return (
    <nav
      id="main-nav"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0a3d1f]/90 backdrop-blur-md shadow-navbar'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-6 flex items-center justify-between h-[72px]">
        {/* Logo */}
        <a
          href="#home"
          onClick={(e) => handleNavClick(e, '#home')}
          className="flex items-center gap-2 group"
        >
          <Microscope
            className={`w-7 h-7 transition-colors ${
              scrolled ? 'text-primary-light' : 'text-white'
            }`}
          />
          <span
            className={`text-xl font-bold tracking-tight transition-colors ${
              scrolled ? 'text-primary-light' : 'text-white'
            }`}
          >
            LeishScan
          </span>
        </a>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 relative ${
                scrolled
                  ? activeSection === link.href
                    ? 'text-primary-light'
                    : 'text-white/60 hover:text-white'
                  : activeSection === link.href
                  ? 'text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              {link.label}
              {activeSection === link.href && (
                <span
                  className={`absolute bottom-0 left-3 right-3 h-[2px] rounded-full ${
                    scrolled ? 'bg-accent' : 'bg-accent-light'
                  }`}
                />
              )}
            </a>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Settings button */}
          <button
            onClick={onSettingsClick}
            className={`p-2 rounded-lg transition-colors ${
              scrolled
                ? 'text-white/60 hover:text-white hover:bg-white/10'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
            aria-label="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* Mobile Hamburger */}
          <button
            id="mobile-menu-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`lg:hidden p-2 rounded-lg transition-colors ${
              scrolled ? 'text-white' : 'text-white'
            }`}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div
        className={`lg:hidden fixed inset-0 top-[72px] bg-[#0a3d1f]/95 backdrop-blur-md z-40 transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col p-6 gap-2">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className={`px-4 py-3 text-base font-medium rounded-lg transition-colors ${
                activeSection === link.href
                  ? 'bg-white/10 text-primary-light'
                  : 'text-white/60 hover:bg-white/5'
              }`}
            >
              {link.label}
            </a>
          ))}

          <hr className="my-2 border-white/15" />

          {/* Mobile Settings */}
          <button
            onClick={() => { setMobileOpen(false); onSettingsClick?.(); }}
            className="px-4 py-3 text-base font-medium rounded-lg text-white/60 hover:bg-white/5 flex items-center gap-2 text-left"
          >
            <Settings className="w-5 h-5" />
            Settings
          </button>
        </div>
      </div>
    </nav>
  );
}
