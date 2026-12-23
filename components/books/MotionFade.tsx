'use client';

import { motion, useReducedMotion } from 'motion/react';

interface MotionFadeProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export function MotionFade({ children, delay = 0, className }: MotionFadeProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
