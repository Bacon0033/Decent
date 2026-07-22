import { ArrowRight } from 'lucide-react';
import { publicAsset } from '../lib/publicAsset';

const accessories = [
  {
    name: 'Tamper v6',
    benefit: 'Self-levelling, calibrated force for consistent shots.',
    image: '/images/decent/tamper_top.avif',
  },
  {
    name: 'Espresso drinkware',
    benefit: 'Porcelain cups tuned for aroma and latte art.',
    image: '/images/decent/grabbing-latte.avif',
  },
  {
    name: 'Portafilter funnel',
    benefit: 'Keeps your grinds where they belong.',
    image: '/images/decent/funnel_top.avif',
  },
  {
    name: 'Countertop pitcher rinser',
    benefit: 'Compact rinser for home bars and carts.',
    image: '/images/decent/rinser.avif',
  },
  {
    name: 'Half Decent Scale',
    benefit: 'A 0.1 g BLE scale that can stop a DE1 shot at the target weight.',
    image: '/images/decent/DE-SCALETHIN_V1-00038-euantray1.avif',
  },
  {
    name: 'Precision filter baskets',
    benefit: 'Microscope-inspected holes support consistent water distribution.',
    image: '/images/decent/basket_stack_2.avif',
  },
  {
    name: 'Milk jug',
    benefit: 'A balanced pour with clear internal measurement marks.',
    image: '/images/decent/milk_jug_top.avif',
  },
  {
    name: 'Knockbox',
    benefit: 'A compact, durable landing place for spent pucks.',
    image: '/images/decent/knockbox.avif',
  },
  {
    name: 'Bottomless portafilter',
    benefit: 'See the extraction clearly and diagnose channeling.',
    image: '/images/decent/portafilter.avif',
  },
  {
    name: 'Portafilter stand',
    benefit: 'Keeps the portafilter level and stable during preparation.',
    image: '/images/decent/portafilter_stand.avif',
  },
  {
    name: 'Puck rake',
    benefit: 'Breaks up clumps for a more even coffee bed.',
    image: '/images/decent/rake_top.avif',
  },
  {
    name: 'Milk thermometer',
    benefit: 'Fast temperature feedback while steaming milk.',
    image: '/images/decent/thermo-01.avif',
  },
  {
    name: 'Portafilter cradle',
    benefit: 'Supports clean, repeatable dosing and tamping.',
    image: '/images/decent/cradle.avif',
  },
  {
    name: 'Cleaning tools',
    benefit: 'Purpose-built tools for routine group-head care.',
    image: '/images/decent/tools.avif',
  },
].map((accessory) => ({
  ...accessory,
  image: publicAsset(accessory.image),
}));

function AccessorySet({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div className="accessory-set" aria-hidden={duplicate}>
      {accessories.map((accessory) => (
        <article key={`${duplicate ? 'copy' : 'original'}-${accessory.name}`} className="accessory-card group">
          <div className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 h-full flex flex-col">
            <div className="relative h-64 overflow-hidden bg-gray-100">
              <img
                src={accessory.image}
                alt={duplicate ? '' : accessory.name}
                width="1486"
                height="960"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col gap-3 flex-1">
              <h3 className="text-xl text-primary">{accessory.name}</h3>
              <p className="text-primary/70 flex-1">{accessory.benefit}</p>
              <button className="text-accent flex items-center gap-2 group-hover:gap-3 transition-all mt-auto">
                Learn more
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function Accessories() {
  return (
    <section className="overflow-hidden bg-gradient-to-b from-gray-50 to-white py-16 sm:py-24">
      <div className="mx-auto mb-8 max-w-[1400px] px-4 sm:mb-12 sm:px-6">
        <h2 className="text-center text-3xl leading-tight text-primary sm:text-4xl lg:text-5xl">
          Tools that complete your espresso bar
        </h2>
      </div>

      <div className="accessories-marquee" aria-label="Espresso accessories">
        <div className="accessories-track">
          <AccessorySet />
          <AccessorySet duplicate />
        </div>
      </div>

      <div className="mt-8 text-center sm:mt-12">
        <button className="inline-flex min-h-12 items-center gap-2 rounded-lg border-2 border-primary px-6 py-3 text-primary transition-colors hover:bg-primary hover:text-white sm:px-8 sm:py-4">
          View all accessories
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <style>{`
        .accessories-marquee {
          width: 100%;
          overflow: clip;
          contain: paint;
          padding-bottom: 1.25rem;
          mask-image: linear-gradient(to right, transparent, black 3%, black 97%, transparent);
        }
        .accessories-track,
        .accessory-set {
          display: flex;
          width: max-content;
          flex-shrink: 0;
        }
        .accessories-track {
          animation: accessories-left 58s linear infinite;
          will-change: transform;
        }
        .accessory-set {
          gap: 1.5rem;
          padding-right: 1.5rem;
        }
        .accessory-card {
          width: clamp(17rem, 21vw, 22rem);
          flex-shrink: 0;
        }
        @keyframes accessories-left {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }
        @media (max-width: 640px) {
          .accessories-marquee {
            overflow-x: auto;
            overscroll-behavior-inline: contain;
            padding-inline: 1rem;
            scroll-padding-inline: 1rem;
            scroll-snap-type: x proximity;
            scrollbar-width: none;
            mask-image: none;
          }
          .accessories-marquee::-webkit-scrollbar { display: none; }
          .accessories-track { animation: none; }
          .accessory-set { gap: 0.875rem; padding-right: 0.875rem; }
          .accessory-set[aria-hidden="true"] { display: none; }
          .accessory-card { width: min(78vw, 18.5rem); scroll-snap-align: start; }
          .accessory-card > div { border-radius: 0.5rem; }
          .accessory-card > div > div:first-child { height: 13rem; }
          .accessory-card > div > div:last-child { gap: 0.6rem; padding: 1.25rem; }
          .accessory-card h3 { font-size: 1.05rem; }
          .accessory-card p { font-size: 0.875rem; line-height: 1.4; }
        }
        @media (prefers-reduced-motion: reduce) {
          .accessories-track { animation-play-state: paused; }
        }
      `}</style>
    </section>
  );
}
