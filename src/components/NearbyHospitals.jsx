import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Loader2, AlertTriangle, RefreshCw, Navigation, ExternalLink } from 'lucide-react';

export default function NearbyHospitals() {
  const [mapLoaded, setMapLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const iframeRef = useRef(null);
  const sectionRef = useRef(null);
  const hasStartedLoad = useRef(false);

  const MAP_URL = 'https://maps.google.com/maps?q=dermatology+skin+care+hospital+near+me&z=13&output=embed';

  const loadMap = useCallback(() => {
    if (!iframeRef.current) return;

    setLoading(true);
    setError(null);
    setMapLoaded(false);

    // Timeout fallback — some embeds don't fire onload reliably
    const timeout = setTimeout(() => {
      if (!mapLoaded) {
        setLoading(false);
        setMapLoaded(true);
      }
    }, 6000);

    iframeRef.current.src = MAP_URL;

    iframeRef.current.onload = () => {
      clearTimeout(timeout);
      setLoading(false);
      setMapLoaded(true);
    };

    iframeRef.current.onerror = () => {
      clearTimeout(timeout);
      setLoading(false);
      setError('Could not load the map. Please check your internet connection and try again.');
    };

    return () => clearTimeout(timeout);
  }, [mapLoaded]);

  // Lazy-load the map when section scrolls into view
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasStartedLoad.current) {
            hasStartedLoad.current = true;
            loadMap();
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [loadMap]);

  const handleRetry = () => {
    hasStartedLoad.current = false;
    loadMap();
  };

  return (
    <section id="nearby-hospitals" className="py-20 md:py-24" ref={sectionRef}>
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-primary-light text-xs font-semibold uppercase tracking-wider mb-4">
            <MapPin className="w-3.5 h-3.5" />
            Find Care
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Nearby Hospitals
          </h2>
          <p className="text-white/70 text-base max-w-xl mx-auto">
            Locate dermatology and skin care hospitals near your current location for professional consultation and treatment.
          </p>
        </motion.div>

        {/* Map Container */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 overflow-hidden shadow-card"
        >
          {/* Map info bar */}
          <div className="flex items-center justify-between px-5 py-3 bg-white/5 border-b border-white/10">
            <div className="flex items-center gap-2 text-sm">
              <Navigation className="w-4 h-4 text-primary-light" />
              <span className="font-medium text-white">Hospital Locator</span>
              <span className="text-white/50">· Powered by Google Maps</span>
            </div>
            <a
              href="https://www.google.com/maps/search/dermatology+skin+care+hospital+near+me"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-accent hover:text-accent-light transition-colors font-medium"
            >
              Open in Maps
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Map area */}
          <div className="relative" style={{ minHeight: '450px' }}>
            {/* Loading state */}
            {loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0a3d1f]/80 z-10">
                <Loader2 className="w-8 h-8 text-primary animate-[spin_1s_linear_infinite]" />
                <p className="text-sm text-white/70 font-medium">Loading nearby hospitals...</p>
              </div>
            )}

            {/* Error state */}
            {error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#0a3d1f]/80 z-10">
                <div className="p-4 bg-danger/10 rounded-2xl">
                  <AlertTriangle className="w-8 h-8 text-danger" />
                </div>
                <div className="text-center">
                  <h3 className="text-base font-semibold text-white mb-1">Map Unavailable</h3>
                  <p className="text-sm text-white/60 max-w-xs">{error}</p>
                </div>
                <button
                  onClick={handleRetry}
                  className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-medium px-5 py-2.5 rounded-lg transition-all hover:-translate-y-0.5"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </button>
              </div>
            )}

            {/* Google Maps iframe */}
            <iframe
              ref={iframeRef}
              id="hospital-map"
              title="Nearby dermatology and skin care hospitals"
              className="w-full border-0"
              style={{
                height: '450px',
                display: mapLoaded && !error ? 'block' : 'none',
              }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          {/* Map footer note */}
          <div className="flex items-start gap-2 px-5 py-3 bg-white/5 border-t border-white/10">
            <MapPin className="w-4 h-4 text-white/50 mt-0.5 shrink-0" />
            <p className="text-xs text-white/50 leading-relaxed">
              Results are based on your approximate location via IP address. For more precise results,
              allow location access in your browser or search directly on Google Maps. Always verify
              hospital credentials and appointment availability before visiting.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
