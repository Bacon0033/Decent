import { MapPin } from 'lucide-react';

const ambassadors = [
  { name: 'Sarah Chen', location: 'San Francisco, CA' },
  { name: 'Marco Rossi', location: 'Portland, OR' },
  { name: 'Emma Wilson', location: 'Austin, TX' },
  { name: 'David Park', location: 'Seattle, WA' },
  { name: 'Lisa Anderson', location: 'Denver, CO' },
  { name: 'James Mitchell', location: 'Boston, MA' },
  { name: 'Sofia Rodriguez', location: 'Miami, FL' },
  { name: 'Alex Thompson', location: 'Chicago, IL' },
  { name: 'Maya Patel', location: 'Los Angeles, CA' },
  { name: 'Tom Henderson', location: 'New York, NY' },
  { name: 'Nina Martinez', location: 'Phoenix, AZ' },
  { name: 'Ryan Foster', location: 'Nashville, TN' },
];

function AmbassadorSet({ row }: { row: 'top' | 'bottom' }) {
  return (
    <div className="ambassador-set" aria-hidden={row === 'bottom'}>
      {ambassadors.map((ambassador) => (
        <div
          key={`${row}-${ambassador.name}`}
          className="flex-shrink-0 min-w-48 text-center px-6 py-4 bg-white/40 rounded-lg backdrop-blur-sm hover:bg-white/60 transition-colors cursor-pointer"
        >
          <div className="text-primary whitespace-nowrap">{ambassador.name}</div>
          <div className="text-primary/60 whitespace-nowrap">{ambassador.location}</div>
        </div>
      ))}
    </div>
  );
}

export function Ambassadors() {
  return (
    <section className="overflow-hidden bg-gradient-to-br from-accent/5 via-white to-accent/5 py-16 sm:py-24">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-7 text-center sm:space-y-8">
          <div className="space-y-4">
            <h2 className="text-3xl leading-tight text-primary sm:text-4xl lg:text-5xl">
              Get help from a nearby Decent ambassador
            </h2>
            <p className="text-base leading-6 text-primary/70 sm:text-lg">
              Try a machine, ask questions, and see how it fits in real cafes and homes.
            </p>
          </div>

          <button className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-5 py-3 text-white transition-colors hover:bg-accent/90 sm:px-8 sm:py-4">
            <MapPin className="w-5 h-5" />
            Find an ambassador near you
          </button>
        </div>
      </div>

      <div className="mt-10 space-y-4 sm:mt-16 sm:space-y-6">
        <div className="ambassador-marquee" aria-label="Decent ambassadors">
          <div className="ambassador-track ambassador-track-left">
            <AmbassadorSet row="top" />
            <AmbassadorSet row="top" />
          </div>
        </div>

        <div className="ambassador-marquee" aria-hidden="true">
          <div className="ambassador-track ambassador-track-right">
            <AmbassadorSet row="bottom" />
            <AmbassadorSet row="bottom" />
          </div>
        </div>
      </div>

      <style>{`
        .ambassador-marquee {
          position: relative;
          width: 100%;
          overflow: clip;
          contain: paint;
          mask-image: linear-gradient(to right, transparent, black 6%, black 94%, transparent);
        }
        .ambassador-track,
        .ambassador-set {
          display: flex;
          width: max-content;
          flex-shrink: 0;
        }
        .ambassador-track {
          will-change: transform;
        }
        .ambassador-set {
          gap: 2rem;
          padding-right: 2rem;
        }
        .ambassador-track-left {
          animation: ambassador-left 48s linear infinite;
        }
        .ambassador-track-right {
          animation: ambassador-right 48s linear infinite;
        }
        @keyframes ambassador-left {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes ambassador-right {
          from { transform: translate3d(-50%, 0, 0); }
          to { transform: translate3d(0, 0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .ambassador-track { animation-play-state: paused; }
        }
        @media (max-width: 640px) {
          .ambassador-set { gap: 0.75rem; padding-right: 0.75rem; }
          .ambassador-set > div { min-width: 10.5rem; padding: 0.75rem 1rem; }
          .ambassador-set > div > div { font-size: 0.875rem; }
        }
      `}</style>
    </section>
  );
}
