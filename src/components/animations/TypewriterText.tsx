import React, { useState, useEffect, useRef } from 'react';
import { useInView } from 'framer-motion';

interface TypewriterTextProps {
  text: string;
  className?: string;
  speedMs?: number;
  delayMs?: number;
  as?: 'p' | 'span' | 'div';
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  className = '',
  speedMs = 22,
  delayMs = 200,
  as: Component = 'p',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-5% 0px -5% 0px' });
  const [displayedText, setDisplayedText] = useState('');
  const [isTypingComplete, setIsTypingComplete] = useState(false);

  useEffect(() => {
    // Respect reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setDisplayedText(text);
      setIsTypingComplete(true);
      return;
    }

    if (!isInView) return;

    let currentIndex = 0;
    const startTimeout = setTimeout(() => {
      const interval = setInterval(() => {
        if (currentIndex < text.length) {
          currentIndex++;
          setDisplayedText(text.slice(0, currentIndex));
        } else {
          clearInterval(interval);
          setIsTypingComplete(true);
        }
      }, speedMs);

      return () => clearInterval(interval);
    }, delayMs);

    return () => clearTimeout(startTimeout);
  }, [isInView, text, speedMs, delayMs]);

  return (
    <Component ref={containerRef as any} className={`relative inline ${className}`}>
      <span>{displayedText}</span>
      {/* Iridescent Gradient Blinking Cursor inspired by agent-first era UI */}
      <span
        className={`inline-block w-[2px] h-[1.15em] ml-1 align-middle rounded-full bg-gradient-to-b from-[#00D1B2] via-[#38BDF8] to-[#6366F1] transition-opacity duration-300 ${
          isTypingComplete ? 'animate-[pulse_1.2s_ease-in-out_infinite]' : 'opacity-100'
        }`}
        aria-hidden="true"
      />
    </Component>
  );
};
