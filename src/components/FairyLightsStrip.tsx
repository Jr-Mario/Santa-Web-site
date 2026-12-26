interface FairyLightsStripProps {
  variant?: 'hero' | 'footer';
  className?: string;
}

const BULB_COLORS = ['#F8DF9C', '#E0B34E', '#FFF4D6', '#E0645C', '#F8DF9C', '#7BC49A'];

export function FairyLightsStrip({ variant = 'hero', className = '' }: FairyLightsStripProps) {
  const count = 24;
  const bulbs = Array.from({ length: count }, (_, i) => {
    const x = (i + 0.5) * (1200 / count);
    const wave = Math.sin((i / 3) * Math.PI) * 5;
    const y = 13 + wave;
    const color = BULB_COLORS[i % BULB_COLORS.length];
    const animClass = i % 3 === 0 ? 'animate-bulb-a' : i % 3 === 1 ? 'animate-bulb-b' : 'animate-bulb-c';
    return { x, y, color, animClass, i };
  });

  const wireColor = variant === 'footer' ? 'rgba(216,182,107,0.35)' : 'rgba(255,244,214,0.45)';

  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden pointer-events-none select-none ${className}`}
    >
      <svg
        viewBox="0 0 1200 32"
        preserveAspectRatio="xMidYMin slice"
        className="w-full h-7 sm:h-8 block"
      >
        {/* Garland wire */}
        <path
          d={bulbs
            .map((b, idx) => (idx === 0 ? `M 0 6 Q ${b.x / 2} 16 ${b.x} ${b.y}` : `T ${b.x} ${b.y}`))
            .join(' ') + ' L 1200 6'}
          fill="none"
          stroke={wireColor}
          strokeWidth="1.25"
        />
        {bulbs.map((b) => (
          <g key={b.i} transform={`translate(${b.x}, ${b.y})`}>
            {/* Soft halo */}
            <circle
              cx="0"
              cy="7"
              r="9"
              fill={b.color}
              opacity="0.28"
              className="animate-bulb-halo"
              style={{ animationDelay: `${(b.i % 5) * 0.45}s`, transformOrigin: '0px 7px' }}
            />
            {/* Brass cap */}
            <rect x="-2" y="-1" width="4" height="3.5" rx="0.6" fill="#9E7E36" />
            {/* Bulb */}
            <ellipse
              cx="0"
              cy="6.5"
              rx="3"
              ry="4.2"
              fill={b.color}
              className={b.animClass}
              style={{ transformOrigin: '0px 6.5px' }}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
