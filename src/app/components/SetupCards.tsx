import { ArrowRight } from 'lucide-react';
import { publicAsset } from '../lib/publicAsset';

const countertopImage = publicAsset('/images/decent/counter-mirror-01.avif');
const countersunkImage = publicAsset('/images/decent/countersunk-mirror-03.avif');
const cartImage = publicAsset('/images/decent/cart-mirror-01.avif');

export function SetupCards() {
  const setups = [
    {
      title: 'On a countertop',
      description: 'Compact footprint for home kitchens and espresso bars.',
      cta: 'Explore countertop setups',
      image: countertopImage,
    },
    {
      title: 'Countersunk in a bar',
      description: 'The DE1XL and DE1XXL can be mounted into a counter for a clean, open-bar installation.',
      cta: 'See built-in installs',
      image: countersunkImage,
    },
    {
      title: 'In a cart',
      description: 'Portable rigs for pop-ups, market stalls, and events.',
      cta: 'See cart layouts',
      image: cartImage,
    },
  ];

  return (
    <section className="bg-gradient-to-b from-white to-gray-50 py-16 sm:py-24">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="mb-10 space-y-4 text-center sm:mb-16">
          <h2 className="text-3xl leading-tight text-primary sm:text-4xl lg:text-5xl">
            How do you want to use your machine?
          </h2>
          <p className="mx-auto max-w-2xl text-base leading-6 text-primary/70 sm:text-lg">
            Whether you're building a home bar, a café bar, or a mobile cart, Decent can fit your space.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {setups.map((setup, index) => (
            <div 
              key={index}
              className="group overflow-hidden rounded-lg bg-white shadow-md transition-shadow duration-300 md:hover:shadow-xl"
            >
              <div className="relative h-52 overflow-hidden sm:h-64">
                <img 
                  src={setup.image}
                  alt={setup.title}
                  width="1486"
                  height="960"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
              </div>
              
              <div className="space-y-3 p-5 sm:space-y-4 sm:p-6">
                <h3 className="text-xl text-primary sm:text-2xl">{setup.title}</h3>
                <p className="text-primary/70">{setup.description}</p>
                <button className="flex items-center gap-2 text-accent group-hover:gap-3 transition-all">
                  {setup.cta}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
