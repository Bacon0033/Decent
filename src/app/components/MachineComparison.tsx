import { DollarSign, Maximize2, Zap, Sparkles } from 'lucide-react';

interface MachineComparisonProps {
  onViewProduct?: (model: 'DE1PRO' | 'DE1XL' | 'DE1XXL') => void;
}

export function MachineComparison({ onViewProduct }: MachineComparisonProps) {
  const machines = [
    {
      name: 'DE1PRO',
      tagline: 'For pros in small spaces',
      tag: 'Lowest price',
      tagIcon: DollarSign,
      tagColor: 'bg-blue-100 text-blue-700',
      features: [
        '2L porcelain water tank and included travel case',
        '135s espresso-only warm-up, 270s for espresso and steam',
        'Rated for 200,000 espresso shots',
      ],
    },
    {
      name: 'DE1XL',
      tagline: 'Bigger, cleaner bar presence',
      tag: 'Countersunk option',
      tagIcon: Maximize2,
      tagColor: 'bg-purple-100 text-purple-700',
      features: [
        'Hidden electrical and plumbing connections',
        'Extra-long cool-touch wand with greater mobility',
        'Optional countersunk installation',
      ],
    },
    {
      name: 'DE1XXL',
      tagline: 'High-power barista station',
      tag: 'High-power steam',
      tagIcon: Zap,
      tagColor: 'bg-orange-100 text-orange-700',
      features: [
        '220V-only, 2200W steam system',
        '3-hole tip; about 24s for a 200ml latte',
        'Same dimensions as the DE1XL',
      ],
    },
    {
      name: 'Bengle',
      tagline: 'Next-generation Decent',
      tag: 'Coming in 2026',
      tagIcon: Sparkles,
      tagColor: 'bg-accent/20 text-accent',
      features: [
        'Planned 2-minute warm-up and quieter pump system',
        'Integrated 0.1g scale and optional milk probe',
        'Samsung A9+ tablet and thermostatic cup warmer',
      ],
    },
  ];

  return (
    <section id="machines" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="mb-10 space-y-4 text-center sm:mb-16">
          <h2 className="text-3xl leading-tight text-primary sm:text-4xl lg:text-5xl">
            Find the Decent that fits your needs
          </h2>
          <p className="mx-auto max-w-2xl text-base leading-6 text-primary/70 sm:text-lg">
            The DE1 models share the same brewing platform, with different steam power and installation options. Bengle is planned for 2026 and remains under active development.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {machines.map((machine, index) => (
            <div 
              key={index}
              className="group flex flex-col gap-5 rounded-lg border border-border bg-white p-5 transition-[border-color,box-shadow] duration-300 md:hover:border-accent md:hover:shadow-xl sm:gap-6 sm:p-6"
            >
              <div className="space-y-3">
                <h3 className="text-xl text-primary sm:text-2xl">
                  {machine.name}
                </h3>
                <p className="text-accent">{machine.tagline}</p>
              </div>

              <ul className="space-y-3 flex-1">
                {machine.features.map((feature, fIndex) => (
                  <li key={fIndex} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent mt-2 flex-shrink-0"></div>
                    <span className="text-primary/70">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => {
                  if (machine.name === 'Bengle') {
                    window.open('https://decentespresso.com/bengle', '_blank', 'noopener,noreferrer');
                    return;
                  }
                  onViewProduct?.(machine.name as 'DE1PRO' | 'DE1XL' | 'DE1XXL');
                }}
                className="w-full px-6 py-3 border-2 border-primary text-primary rounded-lg hover:bg-primary hover:text-white transition-all mt-auto"
              >
                View {machine.name}
              </button>
            </div>
          ))}
        </div>

        <div className="text-center">
          <a
            href="https://decentespresso.com/compare"
            target="_blank"
            rel="noreferrer"
            className="text-accent hover:underline inline-flex items-center gap-2 group"
          >
            Compare all specs
            <span className="transform group-hover:translate-x-1 transition-transform">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
