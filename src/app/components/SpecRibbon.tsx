import { Thermometer, Gauge, Wind, Tablet } from 'lucide-react';

export function SpecRibbon() {
  const specs = [
    {
      icon: Thermometer,
      label: '20-105 C water-temperature control',
    },
    {
      icon: Gauge,
      label: 'Up to 13 bar pressure profiling',
    },
    {
      icon: Wind,
      label: 'Steam heated to 160 C (320 F)',
    },
    {
      icon: Tablet,
      label: 'Tablet-controlled, open-source',
    },
  ];

  return (
    <section id="spec-ribbon" className="border-y border-border bg-white/50 backdrop-blur-sm">
      <div className="max-w-[1400px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {specs.map((spec, index) => (
            <div key={index} className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                <spec.icon className="w-5 h-5 text-accent" />
              </div>
              <span className="text-primary/80">{spec.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
