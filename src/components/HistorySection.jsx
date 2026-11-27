import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  History, AlertTriangle, CheckCircle2, Clock, Activity,
  RefreshCw, LogIn, User, Search, Filter, TrendingUp,
  FileText, Calendar, ChevronDown, ChevronUp, Microscope, X, ImageIcon
} from 'lucide-react';

export default function HistorySection({ onLoginClick }) {
  const [user, setUser] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all'); // all | infected | uninfected
  const [expandedCard, setExpandedCard] = useState(null);
  const [imageModal, setImageModal] = useState(null); // { src, alt } for lightbox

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
        setPredictions([]);
      } catch { setUser(null); }
    };
    checkUser();
    const interval = setInterval(checkUser, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch history when user is available
  useEffect(() => {
    if (!user?.email) return;
    fetchHistory();
  }, [user?.email]);

  const fetchHistory = async () => {
    if (!user?.email) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/history?email=${encodeURIComponent(user.email)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to fetch history');
      }
      const data = await res.json();
      setPredictions(data.predictions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    try {
      const d = new Date(timestamp);
      return d.toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric'
      });
    } catch {
      return timestamp;
    }
  };

  const formatTime = (timestamp) => {
    try {
      const d = new Date(timestamp);
      return d.toLocaleTimeString('en-GB', {
        hour: '2-digit', minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  // Filter and search
  const filteredPredictions = predictions.filter((pred) => {
    const matchesSearch = !searchTerm ||
      (pred.patient_name || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || pred.prediction === filterType;
    return matchesSearch && matchesFilter;
  });

  // Stats
  const totalAnalyses = predictions.length;
  const infectedCount = predictions.filter(p => p.prediction === 'infected').length;
  const uninfectedCount = predictions.filter(p => p.prediction === 'uninfected').length;
  const avgConfidence = predictions.length > 0
    ? (predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length * 100).toFixed(1)
    : 0;

  // Not logged in
  if (!user) {
    return (
      <section id="history" className="py-16 md:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5 }}
            className="text-center mb-8"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-light text-xs font-semibold uppercase tracking-wider mb-4">
              <FileText className="w-3.5 h-3.5" />
              Patient Records
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
              Patient Analysis History
            </h2>
            <p className="text-white/70 text-base max-w-lg mx-auto mb-6">
              Sign in to track and manage your patient diagnosis records.
            </p>
            <button
              onClick={onLoginClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/20 border border-primary/30 text-primary-light text-sm font-medium hover:bg-primary/30 hover:border-primary/50 transition-all cursor-pointer hover:-translate-y-0.5"
            >
              <LogIn className="w-4 h-4" />
              Login to view patient records
            </button>
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section id="history" className="py-16 md:py-20">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-light text-xs font-semibold uppercase tracking-wider mb-4">
            <FileText className="w-3.5 h-3.5" />
            Patient Records
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Patient Analysis History
          </h2>
          <p className="text-white/70 text-base max-w-lg mx-auto">
            Complete track record of all patient diagnoses performed through LeishScan.
          </p>
        </motion.div>

        {/* Stats Cards */}
        {predictions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8"
          >
            {[
              { label: 'Total Analyses', value: totalAnalyses, icon: Microscope, color: 'text-primary-light' },
              { label: 'Infected', value: infectedCount, icon: AlertTriangle, color: 'text-red-400' },
              { label: 'Uninfected', value: uninfectedCount, icon: CheckCircle2, color: 'text-emerald-400' },
              { label: 'Avg. Confidence', value: `${avgConfidence}%`, icon: TrendingUp, color: 'text-amber-400' },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-xl border border-white/10 p-4 text-center hover:border-white/20 transition-colors"
              >
                <stat.icon className={`w-5 h-5 ${stat.color} mx-auto mb-2`} />
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-xs text-white/50 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        )}

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by patient name..."
              className="w-full pl-10 pr-4 py-2.5 text-sm text-white bg-[#0a1a12]/80 border border-white/15 rounded-lg outline-none placeholder:text-white/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
            />
          </div>

          {/* Filter */}
          <div className="flex gap-2">
            {[
              { value: 'all', label: 'All' },
              { value: 'infected', label: 'Infected' },
              { value: 'uninfected', label: 'Clear' },
            ].map((f) => (
              <button
                key={f.value}
                onClick={() => setFilterType(f.value)}
                className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-all uppercase tracking-wider ${
                  filterType === f.value
                    ? 'bg-primary/20 border-primary/40 text-primary-light'
                    : 'bg-[#0a1a12]/80 border-white/10 text-white/50 hover:border-white/20'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Refresh */}
          <button
            onClick={fetchHistory}
            disabled={loading}
            className="flex items-center gap-2 text-sm text-white/60 hover:text-primary-light border border-white/15 hover:border-primary-light/30 px-4 py-2.5 rounded-lg transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Loading */}
        {loading && predictions.length === 0 && (
          <div className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-white/20 p-12 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-3 border-primary/20 border-t-primary rounded-full animate-[spin_1s_linear_infinite] mb-4" />
            <p className="text-white/60 text-sm">Loading patient records...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-danger/5 border border-danger/20 rounded-xl p-4 text-danger text-sm flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && predictions.length === 0 && (
          <div className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-white/20 p-12 text-center">
            <div className="p-4 bg-white/5 rounded-2xl inline-block mb-4">
              <FileText className="w-10 h-10 text-white/30" />
            </div>
            <h3 className="text-base font-semibold text-white/50 mb-1">No patient records yet</h3>
            <p className="text-sm text-white/40 max-w-[320px] mx-auto">
              Run your first diagnosis above with a patient name and the analysis record will appear here.
            </p>
          </div>
        )}

        {/* No search results */}
        {!loading && predictions.length > 0 && filteredPredictions.length === 0 && (
          <div className="bg-[#0a1a12]/80 backdrop-blur-xl rounded-2xl border border-white/20 p-8 text-center">
            <Search className="w-8 h-8 text-white/20 mx-auto mb-3" />
            <p className="text-white/50 text-sm">No records match your search or filter.</p>
          </div>
        )}

        {/* Patient Records Table */}
        {filteredPredictions.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-0"
          >
            {/* Table Header */}
            <div className="hidden md:grid md:grid-cols-[2.5fr_1.2fr_1.2fr_1fr_1fr_40px] gap-4 px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider border-b border-white/10">
              <span>Patient</span>
              <span>Diagnosis</span>
              <span>Confidence</span>
              <span>Speed</span>
              <span>Date</span>
              <span></span>
            </div>

            {/* Records */}
            <div className="divide-y divide-white/[0.06]">
              <AnimatePresence>
                {filteredPredictions.map((pred, i) => {
                  const isInfected = pred.prediction === 'infected';
                  const isExpanded = expandedCard === i;

                  return (
                    <motion.div
                      key={`${pred.timestamp}-${i}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="group"
                    >
                      {/* Main Row */}
                      <div
                        onClick={() => setExpandedCard(isExpanded ? null : i)}
                        className="grid grid-cols-1 md:grid-cols-[2.5fr_1.2fr_1.2fr_1fr_1fr_40px] gap-2 md:gap-4 items-center px-5 py-4 cursor-pointer hover:bg-white/[0.02] transition-colors rounded-lg"
                      >
                        {/* Patient Name */}
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                            isInfected ? 'bg-red-500/10' : 'bg-emerald-500/10'
                          }`}>
                            <User className={`w-4 h-4 ${isInfected ? 'text-red-400' : 'text-emerald-400'}`} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white truncate">
                              {pred.patient_name || 'Unknown Patient'}
                              {pred.patient_age && pred.patient_age !== 'N/A' && (
                                <span className="ml-2 text-xs font-normal text-white/40">Age {pred.patient_age}</span>
                              )}
                            </p>
                            <p className="text-xs text-white/35 md:hidden">
                              {formatDate(pred.timestamp)} at {formatTime(pred.timestamp)}
                            </p>
                          </div>
                        </div>

                        {/* Diagnosis Badge */}
                        <div>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider text-white ${
                              isInfected ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {isInfected ? (
                              <AlertTriangle className="w-3 h-3" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            {pred.prediction}
                          </span>
                        </div>

                        {/* Confidence */}
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden max-w-[80px]">
                            <div
                              className={`h-full rounded-full ${
                                isInfected ? 'bg-red-400' : 'bg-emerald-400'
                              }`}
                              style={{ width: `${(pred.confidence * 100).toFixed(0)}%` }}
                            />
                          </div>
                          <span className="font-mono text-sm font-semibold text-white">
                            {(pred.confidence * 100).toFixed(1)}%
                          </span>
                        </div>

                        {/* Inference Time */}
                        <div className="hidden md:flex items-center gap-1.5 text-sm text-white/50">
                          <Clock className="w-3.5 h-3.5" />
                          <span className="font-mono">{pred.inference_time_ms || '—'}ms</span>
                        </div>

                        {/* Date */}
                        <div className="hidden md:block">
                          <p className="text-xs text-white/50">{formatDate(pred.timestamp)}</p>
                          <p className="text-[10px] text-white/30">{formatTime(pred.timestamp)}</p>
                        </div>

                        {/* Expand */}
                        <div className="hidden md:flex justify-center">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-white/30" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-white/30 group-hover:text-white/50 transition-colors" />
                          )}
                        </div>
                      </div>

                      {/* Expanded Details */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-4 ml-12">
                              <div className="flex gap-4">
                                {/* Image Thumbnail */}
                                {pred.image_data && (
                                  <div
                                    className="shrink-0 cursor-pointer group/img"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setImageModal({
                                        src: `data:${pred.image_content_type || 'image/png'};base64,${pred.image_data}`,
                                        alt: `${pred.patient_name || 'Patient'} - ${pred.prediction}`,
                                      });
                                    }}
                                  >
                                    <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-xl overflow-hidden border border-white/15 group-hover/img:border-primary/40 transition-all">
                                      <img
                                        src={`data:${pred.image_content_type || 'image/png'};base64,${pred.image_data}`}
                                        alt={`Microscopic image - ${pred.patient_name || 'Unknown'}`}
                                        className="w-full h-full object-cover"
                                      />
                                      <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/30 transition-all flex items-center justify-center">
                                        <Microscope className="w-5 h-5 text-white opacity-0 group-hover/img:opacity-100 transition-opacity" />
                                      </div>
                                    </div>
                                    <p className="text-[9px] text-white/30 mt-1 text-center truncate max-w-[112px]">
                                      {pred.image_filename || 'uploaded image'}
                                    </p>
                                  </div>
                                )}

                                {/* Details Grid */}
                                <div className="flex-1">
                                  <div className="bg-white/[0.03] rounded-xl p-4 grid grid-cols-2 md:grid-cols-5 gap-4">
                                    <div>
                                      <p className="text-[10px] text-white/40 uppercase tracking-wider font-semibold mb-1">Patient</p>
                                      <p className="text-sm text-white font-medium">{pred.patient_name || 'Unknown'}</p>
                                    </div>
                                    <div>
                                      <p className="text-[10px] text-white/40 uppercase tracking-wider font-semibold mb-1">Age</p>
                                      <p className="text-sm text-white font-medium">{pred.patient_age || 'N/A'} {pred.patient_age && pred.patient_age !== 'N/A' ? 'years' : ''}</p>
                                    </div>
                                    <div>
                                      <p className="text-[10px] text-white/40 uppercase tracking-wider font-semibold mb-1">Result</p>
                                      <p className={`text-sm font-bold ${isInfected ? 'text-red-400' : 'text-emerald-400'}`}>
                                        {isInfected ? 'Leishmania Detected' : 'No Parasites Found'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[10px] text-white/40 uppercase tracking-wider font-semibold mb-1">Confidence Score</p>
                                      <p className="text-sm text-white font-mono font-semibold">{(pred.confidence * 100).toFixed(2)}%</p>
                                    </div>
                                    <div>
                                      <p className="text-[10px] text-white/40 uppercase tracking-wider font-semibold mb-1">Analysis Date</p>
                                      <p className="text-sm text-white">
                                        {formatDate(pred.timestamp)} at {formatTime(pred.timestamp)}
                                      </p>
                                    </div>
                                  </div>
                                  {isInfected && (
                                    <div className="mt-3 p-3 bg-red-500/5 border border-red-500/10 rounded-lg">
                                      <p className="text-xs text-red-300/80 flex items-center gap-1.5">
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                        <span><strong>Action Required:</strong> Refer patient for confirmatory laboratory tests (PCR, culture, or smear microscopy).</span>
                                      </p>
                                    </div>
                                  )}
                                  {!pred.image_data && (
                                    <div className="mt-3 p-3 bg-white/[0.02] border border-white/5 rounded-lg flex items-center gap-2">
                                      <ImageIcon className="w-3.5 h-3.5 text-white/20 shrink-0" />
                                      <p className="text-[11px] text-white/25">No image stored for this record (uploaded before image storage was enabled)</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-3 border-t border-white/10 mt-2">
              <p className="text-xs text-white/35">
                Showing {filteredPredictions.length} of {predictions.length} records
              </p>
              <p className="text-xs text-white/25">
                Data stored securely on MongoDB Atlas
              </p>
            </div>
          </motion.div>
        )}

        {/* ─── Image Lightbox Modal ─── */}
        <AnimatePresence>
          {imageModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
              onClick={() => setImageModal(null)}
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="relative max-w-2xl max-h-[80vh] w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setImageModal(null)}
                  className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center hover:bg-white/20 transition-colors"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
                <div className="rounded-2xl overflow-hidden border border-white/20 bg-[#0a1a12]/95 shadow-2xl">
                  <img
                    src={imageModal.src}
                    alt={imageModal.alt}
                    className="w-full h-auto max-h-[70vh] object-contain"
                  />
                  <div className="px-4 py-3 border-t border-white/10">
                    <p className="text-sm text-white/60 flex items-center gap-2">
                      <Microscope className="w-4 h-4" />
                      {imageModal.alt}
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
