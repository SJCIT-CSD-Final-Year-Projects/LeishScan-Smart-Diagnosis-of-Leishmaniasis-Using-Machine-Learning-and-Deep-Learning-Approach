import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings, X, Moon, Sun, Bell, BellOff,
  RotateCcw, Check, LogIn, UserPlus, User, LogOut
} from 'lucide-react';

const DEFAULT_SETTINGS = {
  theme: 'light',
  notifications: true,
};

export default function SettingsPanel({ isOpen, onClose, onLoginClick, onSignUpClick }) {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('leishscan-settings');
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [saved, setSaved] = useState(false);
  const [user, setUser] = useState(null);
  const panelRef = useRef(null);

  // Check logged-in user
  useEffect(() => {
    const checkUser = () => {
      try {
        const data = localStorage.getItem('leishscan-user');
        if (data) {
          const parsed = JSON.parse(data);
          if (parsed.loggedIn) { setUser(parsed); return; }
        }
        setUser(null);
      } catch { setUser(null); }
    };
    checkUser();
    const interval = setInterval(checkUser, 1000);
    return () => clearInterval(interval);
  }, []);

  // Save to localStorage whenever settings change
  useEffect(() => {
    localStorage.setItem('leishscan-settings', JSON.stringify(settings));
  }, [settings]);

  // Apply theme immediately
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Close on Escape
  useEffect(() => {
    const handleEsc = (e) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose();
      }
    };
    if (isOpen) {
      setTimeout(() => document.addEventListener('mousedown', handleClickOutside), 100);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    setSaved(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('leishscan-user');
    setUser(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[60]"
          />

          {/* Panel */}
          <motion.div
            ref={panelRef}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed top-0 right-0 h-full w-full max-w-[420px] bg-white dark:bg-[#1E293B] shadow-2xl z-[70] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border dark:border-[#334155]">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-bold text-text-primary dark:text-white">Settings</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-surface-alt dark:hover:bg-[#334155] transition-colors"
                aria-label="Close settings"
              >
                <X className="w-5 h-5 text-text-muted dark:text-[#94A3B8]" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

              {/* Account Section */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-text-muted dark:text-[#94A3B8] uppercase tracking-wider">Account</span>
                {user ? (
                  <div className="bg-surface-alt dark:bg-[#0F172A] rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-text-primary dark:text-white">{user.name}</p>
                        <p className="text-xs text-text-muted dark:text-[#94A3B8]">{user.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-danger border border-danger/20 hover:bg-danger/5 rounded-lg transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      onClick={() => { onClose(); onLoginClick?.(); }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium border border-border dark:border-[#334155] text-text-primary dark:text-white hover:bg-surface-alt dark:hover:bg-[#334155] rounded-lg transition-colors"
                    >
                      <LogIn className="w-4 h-4" />
                      Login
                    </button>
                    <button
                      onClick={() => { onClose(); onSignUpClick?.(); }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-semibold bg-primary hover:bg-primary-dark text-white rounded-lg transition-all hover:-translate-y-0.5"
                    >
                      <UserPlus className="w-4 h-4" />
                      Create Account
                    </button>
                  </div>
                )}
              </div>

              <hr className="border-border dark:border-[#334155]" />

              {/* Theme / Appearance */}
              <div className="space-y-3">
                <span className="text-xs font-semibold text-text-muted dark:text-[#94A3B8] uppercase tracking-wider">Appearance</span>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'light', icon: Sun, label: 'Light' },
                    { value: 'dark', icon: Moon, label: 'Dark' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => updateSetting('theme', opt.value)}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all text-sm font-medium ${
                        settings.theme === opt.value
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-border dark:border-[#334155] text-text-muted dark:text-[#94A3B8] hover:border-primary/30'
                      }`}
                    >
                      <opt.icon className="w-6 h-6" />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <hr className="border-border dark:border-[#334155]" />

              {/* Notifications */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {settings.notifications ? (
                      <Bell className="w-4 h-4 text-accent" />
                    ) : (
                      <BellOff className="w-4 h-4 text-text-muted" />
                    )}
                    <span className="text-sm font-semibold text-text-primary dark:text-white">Notifications</span>
                  </div>
                  <button
                    onClick={() => updateSetting('notifications', !settings.notifications)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      settings.notifications ? 'bg-primary' : 'bg-border dark:bg-[#334155]'
                    }`}
                    role="switch"
                    aria-checked={settings.notifications}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                        settings.notifications ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                <p className="text-xs text-text-muted dark:text-[#94A3B8] pl-6">Receive alerts when analysis completes</p>
              </div>
            </div>

            {/* Footer actions */}
            <div className="px-6 py-4 border-t border-border dark:border-[#334155] flex items-center gap-3">
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-text-muted hover:text-danger border border-border dark:border-[#334155] hover:border-danger/30 rounded-lg transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
              <button
                onClick={handleSave}
                className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-medium py-2.5 rounded-lg transition-all hover:-translate-y-0.5"
              >
                {saved ? (
                  <>
                    <Check className="w-4 h-4" />
                    Saved!
                  </>
                ) : (
                  'Save Settings'
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
