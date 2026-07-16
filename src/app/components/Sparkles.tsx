import { useState } from 'react';

interface Sparkle {
  id: number;
  x: number; // percentage within hitbox
  y: number; // percentage within hitbox
  size: number;
  color: string;
  delay: number;
  duration: number;
  floatX: number; // subtle float movement
  floatY: number; // subtle float movement
}

interface SparklesProps {
  count?: number;
}

const colors = [
  'rgba(251, 191, 36, 0.6)', // amber-400
  'rgba(245, 158, 11, 0.7)', // amber-500
  'rgba(250, 204, 21, 0.5)', // yellow-400
  'rgba(234, 179, 8, 0.6)',  // yellow-500
  'rgba(252, 211, 77, 0.5)', // amber-300
  'rgba(253, 224, 71, 0.6)', // yellow-300
  'rgba(251, 146, 60, 0.6)', // orange-400
  'rgba(253, 186, 116, 0.5)', // orange-300
];

export function Sparkles({ count = 8 }: SparklesProps) {
  // Generate sparkles immediately on mount, not in useEffect
  const generateSparkles = () => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: 5 + Math.random() * 90, // Keep sparkles within 5-95% to avoid edges
      y: 5 + Math.random() * 90,
      size: 2 + Math.random() * 2.5, // 2px to 4.5px - more noticeable variation
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: 0, // No delay - sparkles appear immediately
      duration: 2.5 + Math.random() * 2.5, // 2.5-5 seconds - faster cycle
      floatX: (Math.random() - 0.5) * 6, // -3px to 3px subtle movement
      floatY: (Math.random() - 0.5) * 6,
    }));
  };

  const [sparkles] = useState<Sparkle[]>(() => generateSparkles());

  return (
    <>
      {sparkles.map((sparkle) => (
        <div
          key={sparkle.id}
          className="absolute pointer-events-none"
          style={{
            left: `${sparkle.x}%`,
            top: `${sparkle.y}%`,
            animation: `sparkleFloat ${sparkle.duration}s ease-in-out infinite`,
            animationDelay: `${sparkle.delay}s`,
            // @ts-ignore - CSS custom properties
            '--float-x': `${sparkle.floatX}px`,
            '--float-y': `${sparkle.floatY}px`,
          }}
        >
          <div
            className="rounded-full relative"
            style={{
              width: `${sparkle.size}px`,
              height: `${sparkle.size}px`,
              backgroundColor: sparkle.color,
              boxShadow: `0 0 ${sparkle.size * 4}px ${sparkle.color}, 0 0 ${sparkle.size * 8}px ${sparkle.color.replace(/[\d.]+\)$/g, '0.3)')}`,
              animation: `sparklePulse ${sparkle.duration}s ease-in-out infinite`,
              animationDelay: `${sparkle.delay}s`,
            }}
          >
            {/* Star burst effect - 4 points */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full">
              <div 
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  width: `${sparkle.size * 0.3}px`,
                  height: `${sparkle.size * 1.8}px`,
                  backgroundColor: sparkle.color,
                  opacity: 0.6,
                }}
              />
              <div 
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  width: `${sparkle.size * 1.8}px`,
                  height: `${sparkle.size * 0.3}px`,
                  backgroundColor: sparkle.color,
                  opacity: 0.6,
                }}
              />
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
