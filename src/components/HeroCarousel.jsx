import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const slides = [
  {
    src: '/images/hero-slide-1.png',
    title: 'Advanced Microscopy',
    description:
      'State-of-the-art microscope analysis enables rapid identification of Leishmania parasites in blood and tissue samples with clinical precision.',
  },
  {
    src: '/images/hero-slide-2.png',
    title: 'Digital Health Access',
    description:
      'Healthcare workers in remote clinics can now leverage AI-assisted diagnostics on tablet devices, bridging the gap between rural communities and expert analysis.',
  },
  {
    src: '/images/hero-slide-3.png',
    title: 'Parasite Detection',
    description:
      'High-resolution microscopy reveals Leishmania parasites within macrophage cells — the hallmark of leishmaniasis infection used for accurate diagnosis.',
  },
  {
    src: '/images/hero-slide-4.png',
    title: 'AI-Powered Analysis',
    description:
      'Our deep learning model processes microscopic images in real time, delivering confidence-scored predictions that match expert pathologist accuracy.',
  },
  {
    src: '/images/hero-slide-5.png',
    title: 'Community Outreach',
    description:
      'Mobile health screening programs bring early detection to endemic regions, helping control disease spread and improving treatment outcomes.',
  },
];

const SLIDE_INTERVAL = 3000;

export default function HeroCarousel({ matchHeight = false }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flippedIndex, setFlippedIndex] = useState(null);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  const goToSlide = useCallback(
    (index) => {
      setFlippedIndex(null);
      setDirection(index > currentIndex ? 1 : -1);
      setCurrentIndex(index);
    },
    [currentIndex]
  );

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setFlippedIndex(null);
      setDirection(1);
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_INTERVAL);
    return () => clearInterval(timer);
  }, [isPaused]);

  const handleFlip = () => {
    setIsPaused(true);
    setFlippedIndex((prev) => (prev === currentIndex ? null : currentIndex));
    setTimeout(() => setIsPaused(false), 6000);
  };

  const slideVariants = {
    enter: (dir) => ({ x: dir > 0 ? 120 : -120, opacity: 0, scale: 0.92 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (dir) => ({ x: dir > 0 ? -120 : 120, opacity: 0, scale: 0.92 }),
  };

  const isFlipped = flippedIndex === currentIndex;
  const radius = '20px';

  return (
    <div
      className="relative w-full flex flex-col"
      style={{
        perspective: '1200px',
        height: matchHeight ? '100%' : 'auto',
      }}
    >
      {/* Ambient glow */}
      <div
        className="absolute z-0 animate-[glowPulse_4s_ease-in-out_infinite]"
        style={{
          inset: '-16px',
          borderRadius: radius,
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(134,239,172,0.18) 0%, rgba(13,115,119,0.12) 40%, transparent 70%)',
          filter: 'blur(30px)',
        }}
      />

      {/* Main card — grows to fill available height */}
      <div
        className="relative z-[1] w-full cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-primary-light focus-visible:outline-offset-4"
        style={{
          flex: matchHeight ? '1 1 0%' : '0 0 auto',
          aspectRatio: matchHeight ? 'unset' : '16 / 10',
          minHeight: matchHeight ? '0' : 'auto',
          borderRadius: radius,
        }}
        onClick={handleFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleFlip()}
        aria-label={isFlipped ? 'Click to see image' : 'Click to read description'}
      >
        {/* 3D Flipper */}
        <div
          className="relative w-full h-full"
          style={{
            transition: 'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
            transformStyle: 'preserve-3d',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* FRONT — Image */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              borderRadius: radius,
              background: '#0a1a12',
              boxShadow:
                '0 8px 32px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.08)',
            }}
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.img
                key={currentIndex}
                src={slides[currentIndex].src}
                alt={slides[currentIndex].title}
                className="block w-full h-full object-cover select-none pointer-events-none"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                draggable={false}
              />
            </AnimatePresence>

            {/* Title overlay */}
            <div
              className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-6 py-4 backdrop-blur-sm"
              style={{
                background:
                  'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)',
              }}
            >
              <span className="text-white font-semibold text-base lg:text-lg tracking-tight">
                {slides[currentIndex].title}
              </span>
              <span className="text-white/55 text-xs sm:text-sm font-medium">
                Click to read more
              </span>
            </div>
          </div>

          {/* BACK — Text */}
          <div
            className="absolute inset-0 overflow-hidden flex items-center justify-center"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              borderRadius: radius,
              background:
                'linear-gradient(145deg, #0d2818 0%, #0a3d1f 40%, #0D7377 100%)',
              boxShadow:
                '0 8px 32px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.08)',
            }}
          >
            <div className="px-6 py-8 sm:px-9 sm:py-10 text-center">
              {/* Icon */}
              <div
                className="inline-flex items-center justify-center w-14 h-14 rounded-full mb-5"
                style={{
                  background: 'rgba(134,239,172,0.12)',
                  border: '1px solid rgba(134,239,172,0.2)',
                  color: '#86EFAC',
                }}
              >
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              </div>

              <h3 className="text-white text-xl sm:text-2xl font-bold mb-3 tracking-tight">
                {slides[currentIndex].title}
              </h3>
              <p className="text-white/80 text-sm sm:text-base leading-relaxed max-w-[420px] mx-auto">
                {slides[currentIndex].description}
              </p>
              <span
                className="inline-block mt-5 text-xs sm:text-sm font-medium"
                style={{ color: 'rgba(134,239,172,0.6)' }}
              >
                Click to flip back
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Dot indicators */}
      <div className="flex gap-2.5 justify-center mt-4 flex-shrink-0">
        {slides.map((_, i) => (
          <button
            key={i}
            className={`w-2.5 h-2.5 rounded-full border-2 p-0 cursor-pointer transition-all duration-300
              ${i === currentIndex
                ? 'bg-primary-light border-primary-light scale-125'
                : 'bg-transparent border-white/35 hover:border-white/70 hover:bg-white/15'
              }`}
            style={
              i === currentIndex
                ? { boxShadow: '0 0 8px rgba(134,239,172,0.5)' }
                : {}
            }
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(i);
            }}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>

      {/* Progress bar */}
      <div
        className="h-[3px] rounded-full overflow-hidden mt-2.5 flex-shrink-0"
        style={{ background: 'rgba(255,255,255,0.1)' }}
      >
        <motion.div
          className="h-full rounded-full"
          style={{
            background: 'linear-gradient(90deg, #86EFAC, #0D7377)',
            transformOrigin: 'left center',
          }}
          key={`${currentIndex}-${isPaused}`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: isPaused ? 0 : 1 }}
          transition={{
            duration: isPaused ? 0 : SLIDE_INTERVAL / 1000,
            ease: 'linear',
          }}
        />
      </div>
    </div>
  );
}
