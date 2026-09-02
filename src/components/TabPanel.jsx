
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TabPanel({ tabs }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      setActiveIndex((prev) => (prev + 1) % tabs.length);
    } else if (e.key === 'ArrowLeft') {
      setActiveIndex((prev) => (prev - 1 + tabs.length) % tabs.length);
    }
  };

  return (
    <div>
      {/* Tab bar */}
      <div
        role="tablist"
        aria-label="About Leishmaniasis sections"
        className="flex border-b border-white/15 overflow-x-auto scrollbar-none"
        onKeyDown={handleKeyDown}
      >
        {tabs.map((tab, index) => (
          <button
            key={index}
            role="tab"
            id={`tab-${index}`}
            aria-selected={activeIndex === index}
            aria-controls={`tabpanel-${index}`}
            tabIndex={activeIndex === index ? 0 : -1}
            onClick={() => setActiveIndex(index)}
            className={`
              relative px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors
              ${activeIndex === index
                ? 'text-primary-light'
                : 'text-white/50 hover:text-white/80'
              }
            `}
          >
            {tab.label}
            {activeIndex === index && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary-light rounded-full"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeIndex}
          role="tabpanel"
          id={`tabpanel-${activeIndex}`}
          aria-labelledby={`tab-${activeIndex}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="pt-8"
        >
          {tabs[activeIndex].content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
