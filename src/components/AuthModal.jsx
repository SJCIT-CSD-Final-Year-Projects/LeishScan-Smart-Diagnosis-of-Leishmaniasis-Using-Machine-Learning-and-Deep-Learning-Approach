import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Mail, Lock, User, Eye, EyeOff, LogIn, UserPlus,
  Microscope, ArrowRight, Check
} from 'lucide-react';

export default function AuthModal({ isOpen, onClose, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});

  // Sync mode when initialMode changes (e.g., clicking Login vs Sign Up)
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrors({});
      setForm({ name: '', email: '', password: '', confirmPassword: '' });
      setShowPassword(false);
      setSuccess(false);
    }
  }, [isOpen, initialMode]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const newErrors = {};

    if (mode === 'signup' && !form.name.trim()) {
      newErrors.name = 'Name is required';
    }
    if (!form.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      newErrors.email = 'Enter a valid email';
    }
    if (!form.password) {
      newErrors.password = 'Password is required';
    } else if (form.password.length < 6) {
      newErrors.password = 'Minimum 6 characters';
    }
    if (mode === 'signup' && form.password !== form.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const endpoint = mode === 'signup' ? '/api/signup' : '/api/login';
      const payload = mode === 'signup'
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({ server: data.error || 'Something went wrong' });
        setLoading(false);
        return;
      }

      setLoading(false);
      setSuccess(true);

      // Store user session
      localStorage.setItem('leishscan-user', JSON.stringify({
        name: data.user.name,
        email: data.user.email,
        loggedIn: true,
      }));

      setTimeout(() => {
        setSuccess(false);
        onClose();
        setForm({ name: '', email: '', password: '', confirmPassword: '' });
      }, 1500);

    } catch (err) {
      setLoading(false);
      setErrors({ server: 'Could not connect to server. Make sure the Python server is running.' });
    }
  };

  const switchMode = () => {
    setMode((prev) => (prev === 'login' ? 'signup' : 'login'));
    setErrors({});
    setForm({ name: '', email: '', password: '', confirmPassword: '' });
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
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[80]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 flex items-center justify-center z-[90] p-4"
          >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[440px] overflow-hidden">
              {/* Header with gradient */}
              <div className="relative bg-gradient-to-br from-[#0a3d1f] via-[#1A6B3C] to-[#0D7377] px-8 py-8 text-white">
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2 mb-4">
                  <Microscope className="w-7 h-7 text-primary-light" />
                  <span className="text-xl font-bold tracking-tight">LeishScan</span>
                </div>

                <h2 className="text-2xl font-bold mb-1">
                  {mode === 'login' ? 'Welcome back' : 'Create account'}
                </h2>
                <p className="text-white/70 text-sm">
                  {mode === 'login'
                    ? 'Sign in to access your diagnosis history and settings.'
                    : 'Join LeishScan to save your results and access advanced features.'}
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="px-8 py-6 space-y-4">
                {/* Success message */}
                {success && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 p-3 bg-safe/10 border border-safe/20 rounded-lg text-safe text-sm font-medium"
                  >
                    <Check className="w-4 h-4" />
                    {mode === 'login' ? 'Signed in successfully!' : 'Account created successfully!'}
                  </motion.div>
                )}

                {/* Server error message */}
                {errors.server && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 p-3 bg-danger/10 border border-danger/20 rounded-lg text-danger text-sm font-medium"
                  >
                    {errors.server}
                  </motion.div>
                )}

                {/* Name (signup only) */}
                <AnimatePresence mode="wait">
                  {mode === 'signup' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-1 overflow-hidden"
                    >
                      <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                        <input
                          type="text"
                          value={form.name}
                          onChange={(e) => updateField('name', e.target.value)}
                          placeholder="Dr. Jane Smith"
                          className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-surface-alt outline-none transition-all ${
                            errors.name ? 'border-danger focus:ring-danger/20' : 'border-border focus:ring-primary/20 focus:border-primary'
                          } focus:ring-2`}
                        />
                      </div>
                      {errors.name && <p className="text-xs text-danger">{errors.name}</p>}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Email */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="you@hospital.org"
                      className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-surface-alt outline-none transition-all ${
                        errors.email ? 'border-danger focus:ring-danger/20' : 'border-border focus:ring-primary/20 focus:border-primary'
                      } focus:ring-2`}
                    />
                  </div>
                  {errors.email && <p className="text-xs text-danger">{errors.email}</p>}
                </div>

                {/* Password */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      placeholder="••••••••"
                      className={`w-full pl-10 pr-10 py-2.5 text-sm border rounded-lg bg-surface-alt outline-none transition-all ${
                        errors.password ? 'border-danger focus:ring-danger/20' : 'border-border focus:ring-primary/20 focus:border-primary'
                      } focus:ring-2`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-danger">{errors.password}</p>}
                </div>

                {/* Confirm Password (signup only) */}
                <AnimatePresence mode="wait">
                  {mode === 'signup' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-1 overflow-hidden"
                    >
                      <label className="text-xs font-semibold text-text-muted uppercase tracking-wider">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={form.confirmPassword}
                          onChange={(e) => updateField('confirmPassword', e.target.value)}
                          placeholder="••••••••"
                          className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-lg bg-surface-alt outline-none transition-all ${
                            errors.confirmPassword ? 'border-danger focus:ring-danger/20' : 'border-border focus:ring-primary/20 focus:border-primary'
                          } focus:ring-2`}
                        />
                      </div>
                      {errors.confirmPassword && <p className="text-xs text-danger">{errors.confirmPassword}</p>}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading || success}
                  className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition-all hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-[spin_0.8s_linear_infinite]" />
                      {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                    </>
                  ) : success ? (
                    <>
                      <Check className="w-4 h-4" />
                      Done!
                    </>
                  ) : (
                    <>
                      {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                      {mode === 'login' ? 'Sign In' : 'Create Account'}
                    </>
                  )}
                </button>

                {/* Switch mode */}
                <p className="text-center text-sm text-text-muted pt-2">
                  {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
                  <button
                    type="button"
                    onClick={switchMode}
                    className="ml-1.5 font-semibold text-primary hover:text-primary-dark transition-colors"
                  >
                    {mode === 'login' ? 'Sign up' : 'Sign in'}
                    <ArrowRight className="w-3 h-3 inline ml-0.5" />
                  </button>
                </p>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
