import React from 'react';
import { motion, useMotionValue, useReducedMotion, useTransform, animate } from 'motion/react';
import { SectionId } from '../types/noir';

export interface ActivePageFlip {
  id: number;
  from: SectionId;
  to: SectionId;
  direction: 'forward' | 'backward';
}

interface PageFlipOverlayProps {
  flip: ActivePageFlip | null;
  subtitle?: string;
  onComplete: () => void;
}

/**
 * Velvety MotionValue-driven 3D hardcover book-opening transition
 * triggered exclusively when entering the Menu Book.
 */
export const PageFlipOverlay: React.FC<PageFlipOverlayProps> = ({
  flip,
  subtitle = 'Royal Indian Culinary Monograph',
  onComplete,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const angle = useMotionValue(0);
  const skew = useTransform(angle, [-180, -90, 0], [0, -1.6, 0]);
  const liftZ = useTransform(angle, [-180, -90, 0], [0, 32, 0]);
  const backdropOpacity = useTransform(angle, [-180, -90, 0], [0, 0.35, 0.72]);

  React.useEffect(() => {
    if (!flip || prefersReducedMotion) return;
    angle.set(0);
    const controls = animate(angle, -178, {
      duration: 0.78,
      ease: [0.24, 0.06, 0.14, 1],
      onComplete,
    });
    return () => controls.stop();
  }, [flip, prefersReducedMotion, angle, onComplete]);

  if (!flip) return null;

  if (prefersReducedMotion) {
    return (
      <motion.div
        key={flip.id}
        initial={{ opacity: 0.3 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        onAnimationComplete={onComplete}
        className="fixed inset-0 z-50 pointer-events-none bg-[#0A0908]"
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      key={flip.id}
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      style={{ perspective: '2800px' }}
      aria-hidden="true"
    >
      <motion.div
        className="absolute inset-0"
        style={{
          opacity: backdropOpacity,
          background:
            'linear-gradient(90deg, rgba(8,7,6,0.9) 0%, rgba(8,7,6,0.48) 55%, rgba(8,7,6,0.05) 100%)',
        }}
      />

      <motion.div
        style={{
          rotateY: angle,
          skewY: skew,
          z: liftZ,
          transformOrigin: 'left center',
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
        className="relative w-full h-full"
      >
        {/* Front Royal Cover Face */}
        <div
          className="absolute inset-0 backface-hidden flex flex-col justify-between p-8 md:p-16 bg-[#141210] text-[#F5F0E8] border-r border-[#D4AF7A]/30"
          style={{
            boxShadow: '22px 0 64px rgba(0,0,0,0.75)',
          }}
        >
          <div className="flex items-center justify-between border-b border-[#D4AF7A]/20 pb-6">
            <span className="font-serif text-xl tracking-[0.26em] text-[#D4AF7A]">NOIR</span>
            <span className="font-mono text-xs tracking-widest text-[#A8A095]">OPENING MENU</span>
          </div>

          <div className="max-w-xl my-auto">
            <p className="text-xs tracking-[0.26em] uppercase text-[#D4AF7A] mb-3">
              The Royal Monograph
            </p>
            <h2 className="font-serif text-4xl md:text-6xl font-medium tracking-wide text-[#F5F0E8]">
              Indian Kitchens
            </h2>
            <p className="mt-4 text-sm md:text-base text-[#A8A095] italic">{subtitle}</p>
          </div>

          <div className="flex items-center justify-between border-t border-[#D4AF7A]/20 pt-6 text-xs text-[#A8A095]">
            <span>Six Regional Houses · Sixteen Signature Dishes</span>
            <span className="font-mono text-[#D4AF7A]">EDITION MMXXVI</span>
          </div>
        </div>

        {/* Archival Cream Reverse Page visible mid-turn */}
        <div
          className="absolute inset-0 backface-hidden flex flex-col justify-between p-8 md:p-16 paper-surface-verso border-l border-[#181512]/15"
          style={{
            transform: 'rotateY(180deg)',
            boxShadow: '-22px 0 64px rgba(0,0,0,0.55)',
          }}
        >
          <div className="flex items-center justify-between border-b border-[#181512]/12 pb-6">
            <span className="font-mono text-xs tracking-widest text-[#6D6458]">MENU FOLIO</span>
            <span className="font-serif text-xl tracking-[0.26em] text-[#181512]">NOIR</span>
          </div>

          <div className="max-w-lg mx-auto text-center my-auto">
            <div className="w-14 h-px bg-[#9A7138] mx-auto mb-5" />
            <p className="font-serif text-2xl md:text-4xl text-[#181512]/85 tracking-wide">
              {subtitle}
            </p>
            <div className="w-14 h-px bg-[#9A7138] mx-auto mt-5" />
          </div>

          <div className="flex items-center justify-between border-t border-[#181512]/12 pt-6 text-xs text-[#6D6458]">
            <span>Prepared Fresh to Order</span>
            <span className="font-mono">EXPRESS DISPATCH</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
