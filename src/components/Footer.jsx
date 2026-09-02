import { Microscope, Github, Mail, ExternalLink, Heart } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer id="contact" className="bg-[#0a0f0c] text-white/80 border-t border-white/10">
      <div className="max-w-[1200px] mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Microscope className="w-6 h-6 text-primary-light" />
              <span className="text-lg font-bold text-white tracking-tight">LeishScan</span>
            </div>
            <p className="text-sm text-white/60 leading-relaxed max-w-xs">
              Leishmaniasis detection tool empowering healthcare workers
              with rapid, accurate diagnostic predictions.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Quick Links</h3>
            <ul className="space-y-2.5">
              {[
                { label: 'Home', href: '#home' },
                { label: 'Diagnose', href: '#predict' },
                { label: 'About Leishmaniasis', href: '#about' },
                { label: 'How It Works', href: '#how-it-works' },
                { label: 'Nearby Hospitals', href: '#nearby-hospitals' },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      document.querySelector(link.href)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-sm text-white/60 hover:text-primary-light transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Contact</h3>
            <ul className="space-y-3">
              <li>
                <a
                  href="mailto:team@leishscan.org"
                  className="flex items-center gap-2 text-sm text-white/60 hover:text-primary-light transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  team@leishscan.org
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/leishscan"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-white/60 hover:text-primary-light transition-colors"
                >
                  <Github className="w-4 h-4" />
                  GitHub Repository
                  <ExternalLink className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Clinical Disclaimer */}
        <div className="bg-white/5 rounded-xl p-5 border border-white/10 mb-8">
          <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-2">
            Clinical Disclaimer
          </h4>
          <p className="text-xs text-white/50 leading-relaxed">
            LeishScan is a research tool designed to assist healthcare professionals. It is not a
            replacement for clinical diagnosis. Model-generated predictions should always be confirmed
            by qualified medical personnel using established diagnostic protocols. Do not use this
            tool as the sole basis for treatment decisions.
          </p>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-white/10">
          <p className="text-xs text-white/40">
            © {currentYear} LeishScan. All rights reserved.
          </p>
          <p className="flex items-center gap-1 text-xs text-white/40">
            Made with <Heart className="w-3 h-3 text-danger" /> for global health
          </p>
        </div>
      </div>
    </footer>
  );
}
