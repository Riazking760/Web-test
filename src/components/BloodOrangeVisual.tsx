import React, { useId } from 'react';

interface BloodOrangeVisualProps {
  className?: string;
}

export const BloodOrangeVisual: React.FC<BloodOrangeVisualProps> = ({ className = '' }) => {
  const uid = useId().replace(/:/g, '');

  const segments = Array.from({ length: 10 }, (_, idx) => {
    const startDeg = idx * 36 + 5;
    const endDeg = idx * 36 + 31;
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const midRad = (((startDeg + endDeg) / 2) * Math.PI) / 180;
    const rInner = 15;
    const rOuter = 112;

    const x1 = 150 + rInner * Math.cos(startRad);
    const y1 = 150 + rInner * Math.sin(startRad);
    const x2 = 150 + rOuter * Math.cos(startRad);
    const y2 = 150 + rOuter * Math.sin(startRad);
    const x3 = 150 + rOuter * Math.cos(endRad);
    const y3 = 150 + rOuter * Math.sin(endRad);
    const x4 = 150 + rInner * Math.cos(endRad);
    const y4 = 150 + rInner * Math.sin(endRad);

    const cx = 150 + 68 * Math.cos(midRad);
    const cy = 150 + 68 * Math.sin(midRad);
    const vx1 = 150 + 44 * Math.cos(midRad - 0.08);
    const vy1 = 150 + 44 * Math.sin(midRad - 0.08);
    const vx2 = 150 + 88 * Math.cos(midRad + 0.06);
    const vy2 = 150 + 88 * Math.sin(midRad + 0.06);

    return {
      idx,
      path: `M ${x1} ${y1} L ${x2} ${y2} A ${rOuter} ${rOuter} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${rInner} ${rInner} 0 0 0 ${x1} ${y1} Z`,
      cx,
      cy,
      vx1,
      vy1,
      vx2,
      vy2,
    };
  });

  return (
    <div className={`relative select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 300 340"
        className="h-full w-full drop-shadow-[0_26px_42px_rgba(88,12,0,0.48)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`rind-${uid}`} cx="0.34" cy="0.30" r="0.72">
            <stop offset="0%" stopColor="#FF8826" />
            <stop offset="52%" stopColor="#DB3408" />
            <stop offset="100%" stopColor="#7A0C00" />
          </radialGradient>

          <radialGradient id={`pith-${uid}`} cx="0.45" cy="0.45" r="0.58">
            <stop offset="0%" stopColor="#FFF7EB" />
            <stop offset="72%" stopColor="#FFE1C2" />
            <stop offset="100%" stopColor="#F2AE7E" />
          </radialGradient>

          <radialGradient id={`pulp-${uid}`} cx="0.38" cy="0.34" r="0.68">
            <stop offset="0%" stopColor="#FF591F" />
            <stop offset="42%" stopColor="#C91206" />
            <stop offset="84%" stopColor="#7C0403" />
            <stop offset="100%" stopColor="#520201" />
          </radialGradient>

          <radialGradient id={`drop-${uid}`} cx="0.36" cy="0.30" r="0.7">
            <stop offset="0%" stopColor="#FFF9DF" />
            <stop offset="28%" stopColor="#FFC74D" />
            <stop offset="72%" stopColor="#F26200" />
            <stop offset="100%" stopColor="#941E00" />
          </radialGradient>
        </defs>

        {/* Outer citrus rind */}
        <circle cx="150" cy="150" r="136" fill={`url(#rind-${uid})`} />
        {/* White pith */}
        <circle cx="150" cy="150" r="123" fill={`url(#pith-${uid})`} />
        {/* Juicy ruby underlayer */}
        <circle cx="150" cy="150" r="115" fill="rgba(156, 14, 6, 0.16)" />

        {segments.map((seg) => (
          <g key={seg.idx}>
            <path
              d={seg.path}
              fill={`url(#pulp-${uid})`}
              stroke="rgba(255, 228, 198, 0.38)"
              strokeWidth="0.9"
            />
            <ellipse
              cx={seg.cx}
              cy={seg.cy}
              rx="15"
              ry="7"
              transform={`rotate(${seg.idx * 36 + 18} ${seg.cx} ${seg.cy})`}
              fill="rgba(255, 206, 138, 0.25)"
            />
            <circle cx={seg.vx1} cy={seg.vy1} r="2.2" fill="rgba(255, 244, 226, 0.35)" />
            <circle cx={seg.vx2} cy={seg.vy2} r="1.7" fill="rgba(255, 232, 196, 0.28)" />
          </g>
        ))}

        {/* Center pith core */}
        <circle cx="150" cy="150" r="12" fill="#FFF3E2" opacity="0.94" />
        <circle cx="150" cy="150" r="4.5" fill="#EE9E64" opacity="0.75" />

        {/* Wet specular highlight */}
        <path
          d="M66 96 C94 56, 152 40, 206 58 C162 66, 108 82, 74 120 Z"
          fill="rgba(255, 255, 255, 0.26)"
        />

        {/* Suspended falling golden serum droplet */}
        <path
          d="M150 280 C150 280, 167 305, 167 318 C167 327.5, 159.5 335, 150 335 C140.5 335, 133 327.5, 133 318 C133 305, 150 280, 150 280 Z"
          fill={`url(#drop-${uid})`}
        />
        <ellipse
          cx="144.5"
          cy="313"
          rx="3.5"
          ry="6"
          transform="rotate(-18 144.5 313)"
          fill="rgba(255,255,255,0.78)"
        />
      </svg>
    </div>
  );
};
