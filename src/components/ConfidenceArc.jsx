import { useEffect, useState, useRef } from 'react';
import { getConfidenceColor } from '../utils/formatters';

export default function ConfidenceArc({ confidence = 0, size = 160, strokeWidth = 10 }) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const [displayValue, setDisplayValue] = useState(0);
  const animRef = useRef(null);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetAngle = confidence * circumference;
  const dashOffset = circumference - targetAngle;
  const color = getConfidenceColor(confidence);
  const prefersReducedMotion = typeof window !== 'undefined' 
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReducedMotion) {
      setAnimatedValue(dashOffset);
      setDisplayValue(Math.round(confidence * 100));
      return;
    }

    const duration = 1200;
    const startTime = performance.now();
    const startOffset = circumference;
    const targetPercent = Math.round(confidence * 100);

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      
      setAnimatedValue(startOffset - (startOffset - dashOffset) * eased);
      setDisplayValue(Math.round(targetPercent * eased));

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      }
    };

    animRef.current = requestAnimationFrame(animate);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [confidence, circumference, dashOffset, prefersReducedMotion]);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Track ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={animatedValue}
          className="transition-none"
        />
      </svg>
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-4xl font-bold font-mono"
          style={{ color }}
        >
          {displayValue}%
        </span>
        <span className="text-xs text-white/60 font-medium mt-0.5">Confidence</span>
      </div>
    </div>
  );
}
