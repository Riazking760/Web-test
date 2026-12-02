import React, { useId } from 'react';

interface AmberBottleVisualProps {
  mode?: 'radiant' | 'studio';
  brandName?: string;
  volumeLabel?: string;
  className?: string;
}

export const AmberBottleVisual: React.FC<AmberBottleVisualProps> = ({
  mode = 'radiant',
  brandName = 'Ámbar',
  volumeLabel = '30 ml',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const isStudio = mode === 'studio';

  return (
    <div className={`relative select-none ${className}`} aria-hidden="true">
      {/* Studio warm caustic aura behind glass */}
      <div
        className="pointer-events-none absolute -inset-10 rounded-full blur-3xl"
        style={{
          opacity: isStudio ? 0.35 : 0.85,
          background: isStudio
            ? 'radial-gradient(circle at 50% 62%, rgba(255, 146, 48, 0.32), transparent 68%)'
            : 'radial-gradient(circle at 50% 56%, rgba(255, 210, 110, 0.65), rgba(255, 98, 0, 0.32) 48%, transparent 74%)',
        }}
      />

      <svg
        viewBox="0 0 320 560"
        className="relative z-10 h-full w-full"
        style={{
          filter: isStudio
            ? 'drop-shadow(0 26px 34px rgba(58, 22, 4, 0.18))'
            : 'drop-shadow(0 32px 44px rgba(82, 14, 0, 0.42))',
        }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Matte soft-touch white silicone dropper bulb */}
          <linearGradient id={`bulb-${uid}`} x1="128" y1="22" x2="196" y2="122" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#FCF9F5" />
            <stop offset="76%" stopColor="#EFE6DC" />
            <stop offset="100%" stopColor="#D7C7B8" />
          </linearGradient>

          <radialGradient id={`bulbGlow-${uid}`} cx="0.34" cy="0.28" r="0.62">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="60%" stopColor="#FFF8F0" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          {/* Satin cream-white screw collar */}
          <linearGradient id={`collar-${uid}`} x1="110" y1="120" x2="210" y2="168" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E1D3C6" />
            <stop offset="18%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#F8F2EB" />
            <stop offset="82%" stopColor="#DFCFC0" />
            <stop offset="100%" stopColor="#C4B09E" />
          </linearGradient>

          {/* Subtle champagne-amber neck ring */}
          <linearGradient id={`ring-${uid}`} x1="112" y1="168" x2="208" y2="175" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8E4B19" />
            <stop offset="22%" stopColor="#FFE9BF" />
            <stop offset="55%" stopColor="#DA8A3A" />
            <stop offset="84%" stopColor="#FCE8C0" />
            <stop offset="100%" stopColor="#7C3C10" />
          </linearGradient>

          {/* Thick backlit amber apothecary glass */}
          <linearGradient id={`glassOuter-${uid}`} x1="66" y1="186" x2="254" y2="518" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isStudio ? '#EB8324' : '#FFA638'} />
            <stop offset="24%" stopColor={isStudio ? '#CE5B0E' : '#F26600'} />
            <stop offset="58%" stopColor={isStudio ? '#A83F05' : '#CE3A00'} />
            <stop offset="88%" stopColor={isStudio ? '#7B2802' : '#962200'} />
            <stop offset="100%" stopColor="#521200" />
          </linearGradient>

          {/* Glowing suspended golden serum core inside bottle */}
          <radialGradient id={`serumCore-${uid}`} cx="0.48" cy="0.56" r="0.52">
            <stop offset="0%" stopColor="#FFE98A" stopOpacity="0.92" />
            <stop offset="38%" stopColor="#FF9E22" stopOpacity="0.68" />
            <stop offset="76%" stopColor="#D64000" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6E1800" stopOpacity="0" />
          </radialGradient>

          {/* Base glass refraction caustic */}
          <linearGradient id={`glassBase-${uid}`} x1="72" y1="472" x2="248" y2="518" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4A1100" />
            <stop offset="24%" stopColor="#C95206" />
            <stop offset="50%" stopColor="#FFC85E" />
            <stop offset="76%" stopColor="#C44C04" />
            <stop offset="100%" stopColor="#4A1100" />
          </linearGradient>

          {/* Soft vertical Fresnel highlight left */}
          <linearGradient id={`fresnelL-${uid}`} x1="74" y1="210" x2="108" y2="495" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFBF0" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#FFE4A6" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#FFE09C" stopOpacity="0.14" />
          </linearGradient>

          {/* Soft vertical Fresnel highlight right */}
          <linearGradient id={`fresnelR-${uid}`} x1="224" y1="220" x2="246" y2="495" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF5DE" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#FFBA5A" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFF3D4" stopOpacity="0.54" />
          </linearGradient>

          <clipPath id={`bodyClip-${uid}`}>
            <path d="M122 174 C122 192, 68 206, 68 256 L68 484 C68 504, 82 518, 102 518 L218 518 C238 518, 252 504, 252 484 L252 256 C252 206, 198 192, 198 174 Z" />
          </clipPath>

          <filter id={`softBlur-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>

        {/* Soft contact shadow on glass disc / pedestal */}
        <ellipse
          cx="160"
          cy="524"
          rx="92"
          ry="12"
          fill={isStudio ? 'rgba(65, 25, 5, 0.18)' : 'rgba(84, 14, 0, 0.45)'}
        />

        {/* Amber caustic light cast right below bottle */}
        <ellipse
          cx="160"
          cy="522"
          rx="66"
          ry="7"
          fill={isStudio ? 'rgba(255, 138, 36, 0.25)' : 'rgba(255, 194, 84, 0.48)'}
          filter={`url(#softBlur-${uid})`}
        />

        {/* Dropper Silicone Bulb */}
        <path
          d="M134 52 C134 29, 146 20, 160 20 C174 20, 186 29, 186 52 L190 124 L130 124 Z"
          fill={`url(#bulb-${uid})`}
        />
        <path
          d="M134 52 C134 29, 146 20, 160 20 C174 20, 186 29, 186 52 L190 124 L130 124 Z"
          fill={`url(#bulbGlow-${uid})`}
        />

        {/* Smooth Satin Screw Collar */}
        <rect x="112" y="121" width="96" height="47" rx="7" fill={`url(#collar-${uid})`} />
        <rect x="112" y="121" width="96" height="4" rx="2" fill="rgba(255,255,255,0.65)" />
        <rect x="112" y="162" width="96" height="5" rx="2" fill="rgba(120,90,65,0.18)" />

        {/* Metallic Neck Ring */}
        <rect x="111" y="168" width="98" height="6.5" rx="2" fill={`url(#ring-${uid})`} />

        {/* Glass Body */}
        <g clipPath={`url(#bodyClip-${uid})`}>
          <rect x="64" y="172" width="192" height="350" fill={`url(#glassOuter-${uid})`} />

          {/* Glowing internal serum mass */}
          <ellipse cx="160" cy="346" rx="86" ry="132" fill={`url(#serumCore-${uid})`} />

          {/* Liquid fill level meniscus */}
          <path
            d="M68 238 Q160 247 252 238 L252 518 L68 518 Z"
            fill="rgba(255, 132, 24, 0.18)"
          />
          <path
            d="M68 238 Q160 247 252 238"
            stroke="rgba(255, 228, 164, 0.45)"
            strokeWidth="1.4"
          />

          {/* Submerged glass pipette stem visible through amber liquid */}
          <rect
            x="153"
            y="180"
            width="14"
            height="276"
            rx="5"
            fill="rgba(255, 246, 226, 0.34)"
          />
          <rect
            x="155.5"
            y="182"
            width="3.5"
            height="270"
            rx="1.75"
            fill="rgba(255, 255, 255, 0.55)"
          />
          <path
            d="M155 454 L158.5 473 C159.5 477, 160.5 477, 161.5 473 L165 454 Z"
            fill="rgba(255, 240, 206, 0.65)"
          />

          {/* Left shoulder curved studio reflection */}
          <path
            d="M78 250 C78 218, 102 203, 126 189 L133 195 C111 209, 93 224, 93 254 L93 484 L78 484 Z"
            fill={`url(#fresnelL-${uid})`}
          />
          <rect x="98" y="252" width="4" height="224" rx="2" fill="rgba(255, 250, 235, 0.22)" />

          {/* Right curved rim highlight */}
          <path
            d="M233 250 C233 224, 218 210, 198 196 L204 191 C226 206, 244 222, 244 254 L244 484 L233 484 Z"
            fill={`url(#fresnelR-${uid})`}
          />

          {/* Thick curved glass base caustic */}
          <path
            d="M68 476 Q160 492 252 476 L252 518 L68 518 Z"
            fill={`url(#glassBase-${uid})`}
            opacity="0.9"
          />
          <path
            d="M86 485 Q160 497 234 485"
            stroke="rgba(255, 236, 188, 0.55)"
            strokeWidth="1.4"
          />
        </g>

        {/* Subtle outer glass specular rim */}
        <path
          d="M122 174 C122 192, 68 206, 68 256 L68 484 C68 504, 82 518, 102 518 L218 518 C238 518, 252 504, 252 484 L252 256 C252 206, 198 192, 198 174 Z"
          stroke="rgba(255, 238, 210, 0.34)"
          strokeWidth="1"
        />

        {/* Minimal Direct-Printed Typography on Glass (no boxy border like original luxury bottles) */}
        <g opacity="0.92">
          <text
            x="160"
            y="328"
            textAnchor="middle"
            fill="#FFF9F0"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontSize="28"
            fontWeight="600"
            letterSpacing="0.06em"
          >
            {brandName}
          </text>
          <text
            x="160"
            y="352"
            textAnchor="middle"
            fill="rgba(255, 244, 224, 0.92)"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="8.5"
            fontWeight="600"
            letterSpacing="0.24em"
          >
            VITAMIN C SERUM
          </text>
          <text
            x="160"
            y="412"
            textAnchor="middle"
            fill="rgba(255, 240, 218, 0.85)"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8.5"
            letterSpacing="0.14em"
          >
            {volumeLabel.toUpperCase()}
          </text>
        </g>
      </svg>
    </div>
  );
};
