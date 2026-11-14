import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

interface GlideTileProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  yOffset?: number;
}

export const GlideTile: React.FC<GlideTileProps> = ({
  children,
  className = '',
  delay = 0,
  duration = 0.5,
  yOffset = 20,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-5% 0px -5% 0px' });

  return (
    <motion.div
      ref={ref}
      initial={{
        opacity: 0,
        y: yOffset,
        scale: 0.98,
        filter: 'blur(6px)',
      }}
      animate={
        isInView
          ? {
              opacity: 1,
              y: 0,
              scale: 1,
              filter: 'blur(0px)',
            }
          : {
              opacity: 0,
              y: yOffset,
              scale: 0.98,
              filter: 'blur(6px)',
            }
      }
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1] as const, // snappy luxury cubic bezier
      }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
};
