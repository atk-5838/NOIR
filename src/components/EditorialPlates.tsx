import React from 'react';
import { Dish, Restaurant } from '../types/noir';

interface EngravingProps {
  kind?: Dish['engravingKind'];
  className?: string;
}

/**
 * Hand-crafted architectural & botanical lithograph plates for monograph pages
 * and resilient image fallbacks.
 */
export const EditorialEngraving: React.FC<EngravingProps> = ({
  kind = 'botanical',
  className = '',
}) => {
  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl bg-[#ECE5D8] text-[#2A241E] border border-[#181512]/12 ${className}`}
    >
      <svg
        viewBox="0 0 320 400"
        className="w-full h-full max-w-[260px] max-h-[340px] opacity-85"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="20"
          y="20"
          width="280"
          height="360"
          rx="8"
          stroke="#181512"
          strokeWidth="0.7"
          strokeOpacity="0.25"
        />
        <rect
          x="28"
          y="28"
          width="264"
          height="344"
          rx="6"
          stroke="#9A7138"
          strokeWidth="0.6"
          strokeOpacity="0.45"
        />

        <circle
          cx="160"
          cy="185"
          r="88"
          stroke="#181512"
          strokeWidth="0.7"
          strokeOpacity="0.22"
          strokeDasharray="3 4"
        />
        <circle cx="160" cy="185" r="64" stroke="#9A7138" strokeWidth="0.8" strokeOpacity="0.45" />

        {kind === 'truffle' && (
          <g stroke="#181512" strokeWidth="1.1">
            <path
              d="M125 182c0-25 18-44 40-44 20 0 36 16 36 39 0 27-19 46-41 46-19 0-35-17-35-41z"
              fill="#181512"
              fillOpacity="0.06"
            />
            <path
              d="M137 166c8 6 16 2 24-4M143 196c11-4 22 4 33-2M152 150c6 12 18 16 27 28"
              strokeOpacity="0.5"
            />
            <circle cx="160" cy="185" r="9" stroke="#9A7138" />
          </g>
        )}

        {kind === 'caviar' && (
          <g stroke="#181512" strokeWidth="1">
            <ellipse cx="160" cy="195" rx="68" ry="28" fill="#181512" fillOpacity="0.05" />
            <ellipse cx="160" cy="188" rx="52" ry="18" stroke="#9A7138" />
            {[132, 145, 160, 175, 188, 140, 154, 168, 182].map((cx, idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={idx < 5 ? 186 : 194}
                r="4.5"
                fill="#181512"
                fillOpacity="0.7"
              />
            ))}
          </g>
        )}

        {kind === 'lobster' && (
          <g stroke="#181512" strokeWidth="1.05">
            <path
              d="M160 112c-16 24-22 52-18 82 4 22 10 42 18 58 8-16 14-36 18-58 4-30-2-58-18-82z"
              fill="#9A7138"
              fillOpacity="0.12"
            />
            <path d="M138 158c-22-12-34-4-34 12 0 14 14 22 28 16M182 158c22-12 34-4 34 12 0 14-14 22-28 16" />
            <path d="M144 176h32M146 192h28M150 208h20" strokeOpacity="0.55" />
          </g>
        )}

        {kind === 'wagyu' && (
          <g stroke="#181512" strokeWidth="1.05">
            <path
              d="M104 185c12-34 46-48 82-38 26 7 38 30 30 52-10 26-44 36-78 28-24-6-40-20-34-42z"
              fill="#181512"
              fillOpacity="0.06"
            />
            <path
              d="M120 174c18 8 34-8 56 4M128 196c20-6 40 10 64-2M144 156c8 18 12 36 10 56"
              stroke="#9A7138"
              strokeOpacity="0.7"
            />
          </g>
        )}

        {kind === 'cocoa' && (
          <g stroke="#181512" strokeWidth="1.05">
            <rect x="112" y="152" width="96" height="66" rx="6" fill="#181512" fillOpacity="0.07" />
            <line x1="112" y1="174" x2="208" y2="174" stroke="#9A7138" strokeWidth="1.2" />
            <line x1="112" y1="196" x2="208" y2="196" stroke="#9A7138" strokeWidth="1.2" />
            <path d="M144 142c8-12 24-12 32 0" />
          </g>
        )}

        {kind === 'botanical' && (
          <g stroke="#181512" strokeWidth="1.05">
            <path d="M160 258V118" strokeOpacity="0.7" />
            <path
              d="M160 220c-26-8-40-28-36-50 20 2 34 18 36 50z"
              fill="#9A7138"
              fillOpacity="0.14"
            />
            <path
              d="M160 198c28-10 42-30 36-52-20 4-34 20-36 52z"
              fill="#181512"
              fillOpacity="0.07"
            />
            <path d="M160 164c-20-10-30-26-26-42 16 4 24 18 26 42z" />
            <circle cx="160" cy="112" r="5" fill="#9A7138" />
          </g>
        )}

        <line
          x1="90"
          y1="316"
          x2="230"
          y2="316"
          stroke="#181512"
          strokeWidth="0.6"
          strokeOpacity="0.3"
        />
        <text
          x="160"
          y="338"
          textAnchor="middle"
          fill="#5C5246"
          fontSize="10"
          letterSpacing="3"
          fontFamily="Georgia, serif"
        >
          PLATE LITHOGRAPH
        </text>
      </svg>
    </div>
  );
};

interface ResilientDishImageProps {
  src?: string;
  alt: string;
  engravingKind?: Dish['engravingKind'];
  splashAura?: boolean;
  className?: string;
}

export const ResilientDishImage: React.FC<ResilientDishImageProps> = ({
  src,
  alt,
  engravingKind = 'botanical',
  splashAura = false,
  className = '',
}) => {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <EditorialEngraving kind={engravingKind} className={className} />;
  }

  if (!splashAura) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0A0908]">
      {/* Warm antique-gold radial halo behind the dish splash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(212,175,122,0.22) 0%, rgba(154,113,56,0.08) 44%, rgba(10,9,8,0.94) 86%)',
        }}
      />

      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`relative z-10 ${className}`}
      />

      {/* Subtle floating spice & gold-leaf shimmer accents */}
      <svg
        viewBox="0 0 240 320"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 w-full h-full opacity-50 mix-blend-screen"
      >
        <circle cx="34" cy="46" r="1.5" fill="#D4AF7A" />
        <circle cx="204" cy="64" r="1.3" fill="#F5F0E8" />
        <circle cx="188" cy="36" r="1.9" fill="#D4AF7A" opacity="0.7" />
        <circle cx="48" cy="96" r="1.1" fill="#F5F0E8" opacity="0.55" />
        <ellipse
          cx="212"
          cy="112"
          rx="2.3"
          ry="1"
          transform="rotate(-28 212 112)"
          fill="#D4AF7A"
        />
        <ellipse
          cx="26"
          cy="138"
          rx="2.2"
          ry="1"
          transform="rotate(24 26 138)"
          fill="#D4AF7A"
          opacity="0.7"
        />
      </svg>
    </div>
  );
};

export const RestaurantCrest: React.FC<{
  kind: Restaurant['crestKind'];
  className?: string;
}> = ({ kind, className = 'w-10 h-10' }) => {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.45" />
      <circle cx="24" cy="24" r="17" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.25" />
      {kind === 'atelier' && (
        <path d="M16 32L24 14L32 32M19 26H29" stroke="currentColor" strokeWidth="1.2" />
      )}
      {kind === 'kuro' && (
        <path d="M15 24H33M24 15V33M18 18L30 30" stroke="currentColor" strokeWidth="1.2" />
      )}
      {kind === 'mare' && (
        <path
          d="M13 26c4-6 8-6 11 0s7 6 11 0M15 20c3-4 6-4 9 0s6 4 9 0"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      )}
      {kind === 'minuit' && (
        <path d="M29 16a9 9 0 1 0 0 16 7 7 0 1 1 0-16z" stroke="currentColor" strokeWidth="1.2" />
      )}
    </svg>
  );
};
