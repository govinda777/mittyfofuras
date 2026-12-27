import { useId } from 'react';

interface LoadingPlaceholderSvgProps {
  width?: number;
  height?: number;
  label?: string;
}

export function LoadingPlaceholderSvg({
  width = 140,
  height = 12,
  label = 'Carregando informação',
}: LoadingPlaceholderSvgProps) {
  const gradientId = useId();

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="status"
      aria-label={label}
      className="inline-block align-middle"
    >
      <title>{label}</title>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#efe7df">
            <animate
              attributeName="stop-color"
              values="#efe7df;#e2d5c8;#efe7df"
              dur="1.6s"
              repeatCount="indefinite"
            />
          </stop>
          <stop offset="50%" stopColor="#e2d5c8">
            <animate
              attributeName="stop-color"
              values="#e2d5c8;#f5efe9;#e2d5c8"
              dur="1.6s"
              repeatCount="indefinite"
            />
          </stop>
          <stop offset="100%" stopColor="#efe7df">
            <animate
              attributeName="stop-color"
              values="#efe7df;#e2d5c8;#efe7df"
              dur="1.6s"
              repeatCount="indefinite"
            />
          </stop>
        </linearGradient>
      </defs>
      <rect
        x="0"
        y="0"
        width={width}
        height={height}
        rx={height / 2}
        ry={height / 2}
        fill={`url(#${gradientId})`}
      />
    </svg>
  );
}
