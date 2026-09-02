import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, BookOpen, ChevronDown, Zap } from 'lucide-react';
import HeroCarousel from './HeroCarousel';

export default function Hero() {
  const [showChevron, setShowChevron] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      setShowChevron(window.scrollY < 100);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNav = (e, href) => {
    e.preventDefault();
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center overflow-hidden"
    >

      {/* Content — side by side, equal height */}
      <div className="relative z-10 w-full max-w-[1340px] mx-auto px-6 py-28 lg:py-32">
        <div className="flex flex-col lg:flex-row lg:items-stretch gap-10 lg:gap-14">

          {/* Left — Text Content */}
          <motion.div
            className="flex-1 flex flex-col justify-center text-center lg:text-left"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            {/* Eyebrow */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white/90 text-sm font-medium mb-8 self-center lg:self-start">
              <Zap className="w-4 h-4 text-primary-light" />
              Smart Diagnostics
            </div>

            {/* H1 */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-semibold text-white leading-tight tracking-[-0.02em] mb-6">
              Detect Leishmaniasis
              <br />
              <span className="text-primary-light">in Seconds, Not Hours</span>
            </h1>

            {/* Subhead */}
            <p className="text-lg md:text-xl text-white/80 max-w-xl mx-auto lg:mx-0 mb-10 leading-relaxed">
              Upload a microscopic image and receive an instant prediction
              with a confidence score — empowering healthcare workers in the field.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start items-center">
              <a
                href="#predict"
                onClick={(e) => handleNav(e, '#predict')}
                id="hero-cta-upload"
                className="flex items-center gap-2.5 bg-primary hover:bg-primary-dark text-white font-medium text-base px-7 py-3.5 rounded-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
              >
                <Upload className="w-5 h-5" />
                Upload Image Now
              </a>
              <a
                href="#about"
                onClick={(e) => handleNav(e, '#about')}
                id="hero-cta-learn"
                className="flex items-center gap-2.5 border-2 border-white/30 text-white font-medium text-base px-7 py-3.5 rounded-lg transition-all hover:bg-white/10 hover:-translate-y-0.5"
              >
                <BookOpen className="w-5 h-5" />
                Learn About Leishmaniasis
              </a>
            </div>
          </motion.div>

          {/* Right — Carousel, matches text height */}
          <motion.div
            className="flex-1 lg:max-w-[50%]"
            initial={{ opacity: 0, x: 60, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <HeroCarousel matchHeight />
          </motion.div>

        </div>
      </div>

      {/* Scroll indicator */}
      <div
        className={`absolute bottom-8 left-1/2 -translate-x-1/2 transition-opacity duration-500 z-20 ${
          showChevron ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <a href="#predict" onClick={(e) => handleNav(e, '#predict')} aria-label="Scroll to diagnose section">
          <ChevronDown className="w-8 h-8 text-white/60 animate-[bounceDown_2s_ease-in-out_infinite]" />
        </a>
      </div>
    </section>
  );
}
