import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronUp, Minus, Plus, ShoppingCart, Star, X } from 'lucide-react';
import { ProductModelViewer } from './ProductModelViewer';
import { productGallery } from '../data/productGallery';
import { publicAsset } from '../lib/publicAsset';

export type DE1Model = 'DE1PRO' | 'DE1XL' | 'DE1XXL';
export type DE1Finish = 'black' | 'transparent';
export type DE1Voltage = '110V' | '220V';

export interface ProductSelection {
  model: DE1Model;
  finish: DE1Finish;
  voltage: DE1Voltage;
  price: number;
  quantity: number;
}

export interface RecommendedAccessory {
  id: string;
  name: string;
  price: number;
  image: string;
  detail: string;
}

const pairedAccessories: RecommendedAccessory[] = [
  {
    id: 'tamper-v6',
    name: 'Decent Tamper V6',
    price: 99,
    image: '/images/decent/tamper_top.avif',
    detail: 'Self-leveling with calibrated force for repeatable preparation.',
  },
  {
    id: 'decent-scale',
    name: 'Half Decent Scale V1.1',
    price: 139,
    image: '/images/decent/DE-SCALETHIN_V1-00038-euantray1.avif',
    detail: 'Live shot weight that works naturally with the DE1 workflow.',
  },
  {
    id: 'espresso-drinkware',
    name: 'Espresso drinkware',
    price: 49,
    image: '/images/decent/grabbing-latte.avif',
    detail: 'Porcelain cups designed for aroma, balance, and latte art.',
  },
  {
    id: 'portafilter-funnel',
    name: 'Portafilter funnel',
    price: 39,
    image: '/images/decent/funnel_top.avif',
    detail: 'Keeps coffee grounds contained while grinding and distributing.',
  },
  {
    id: 'pitcher-rinser',
    name: 'Countertop pitcher rinser',
    price: 349,
    image: '/images/decent/rinser.avif',
    detail: 'A compact countertop station for quickly rinsing pitchers and tools.',
  },
  {
    id: 'precision-baskets',
    name: 'Precision filter baskets',
    price: 49,
    image: '/images/decent/basket_stack_2.avif',
    detail: 'Microscope-inspected basket holes support even water distribution.',
  },
  {
    id: 'milk-jug',
    name: 'Milk jug',
    price: 29,
    image: '/images/decent/milk_jug_top.avif',
    detail: 'A balanced pitcher with clear internal measurement marks.',
  },
  {
    id: 'knockbox',
    name: 'Knockbox',
    price: 149,
    image: '/images/decent/knockbox.avif',
    detail: 'A compact, durable place to clear spent espresso pucks.',
  },
  {
    id: 'portafilter-stand',
    name: 'Portafilter stand',
    price: 79,
    image: '/images/decent/portafilter_stand.avif',
    detail: 'Keeps a portafilter level and stable while weighing a dose.',
  },
  {
    id: 'puck-rake',
    name: 'Puck rake',
    price: 49,
    image: '/images/decent/rake_top.avif',
    detail: 'Breaks up clumps for a more evenly prepared coffee bed.',
  },
  {
    id: 'milk-thermometer',
    name: 'Digital milk thermometer',
    price: 29,
    image: '/images/decent/thermo-01.avif',
    detail: 'Provides quick temperature feedback while steaming milk.',
  },
  {
    id: 'tamping-cradle',
    name: 'Tamping cradle',
    price: 89,
    image: '/images/decent/cradle.avif',
    detail: 'Supports a level, secure portafilter position while tamping.',
  },
  {
    id: 'cleaning-tools',
    name: 'Cleaning tools',
    price: 35,
    image: '/images/decent/tools.avif',
    detail: 'Purpose-built tools for routine group-head maintenance.',
  },
  {
    id: 'bottomless-portafilter',
    name: 'Bottomless portafilter head',
    price: 49,
    image: '/images/decent/portafilter.avif',
    detail: 'A 58 mm replacement head; handle and basket are sold separately.',
  },
].map((accessory) => ({
  ...accessory,
  image: publicAsset(accessory.image),
}));

interface ProductPageProps {
  initialModel?: DE1Model;
  cartItemCount: number;
  onBack: () => void;
  onCartClick: () => void;
  onAddToCart: (selection: ProductSelection) => void;
  onAddAccessory: (accessory: RecommendedAccessory) => void;
  onCheckout: () => void;
}

const modelPrices: Record<DE1Model, number> = {
  DE1PRO: 3699,
  DE1XL: 4099,
  DE1XXL: 4499,
};

const countries = [
  'United States',
  'Canada',
  'United Kingdom',
  'European Union',
  'Australia',
  'New Zealand',
  'Japan',
  'Singapore',
  'South Korea',
  'United Arab Emirates',
];

const currencies = ['USD', 'CAD', 'GBP', 'EUR', 'AUD', 'NZD', 'JPY', 'SGD', 'KRW', 'AED'];

function shuffleGallery<T>(items: readonly T[]) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

const productReviews = [
  {
    name: 'Placeholder Name',
    initials: 'PN',
    quote: 'The controls make it easy to repeat a shot and understand exactly what changed between extractions.',
  },
  {
    name: 'Placeholder Name',
    initials: 'PN',
    quote: 'The compact footprint works naturally in a small coffee setup without giving up control over the recipe.',
  },
  {
    name: 'Placeholder Name',
    initials: 'PN',
    quote: 'Seeing pressure, flow, and temperature together makes dialing in feel much more direct and repeatable.',
  },
] as const;

interface ProductDropdownProps {
  ariaLabel: string;
  value: string;
  options: string[];
  onValueChange?: (value: string) => void;
}

function ProductDropdown({ ariaLabel, value, options, onValueChange }: ProductDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-11 w-full items-center justify-between rounded-xl bg-[#f3f3f1] px-3.5 text-left text-xs font-semibold text-black outline-none transition-[background-color,box-shadow] hover:bg-[#ededeb] focus-visible:shadow-[0_0_0_3px_rgba(0,0,0,0.07)]"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="truncate">{value}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-black/38 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          className="product-select-menu absolute left-0 top-full z-[80] mt-2 max-h-[min(18rem,50dvh)] w-full overflow-y-auto rounded-xl bg-white p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.16)]"
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((option) => {
            const selected = option === value;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onValueChange?.(option);
                  setOpen(false);
                }}
                className="flex h-9 w-full items-center justify-between rounded-lg px-3 text-left text-xs font-medium text-black transition-colors hover:bg-black/[0.055] focus-visible:bg-black/[0.055] focus-visible:outline-none"
                role="option"
                aria-selected={selected}
              >
                <span>{option}</span>
                {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ProductPage({
  initialModel = 'DE1PRO',
  cartItemCount,
  onBack,
  onCartClick,
  onAddToCart,
  onAddAccessory,
  onCheckout,
}: ProductPageProps) {
  const [model, setModel] = useState<DE1Model>(initialModel);
  const [finish, setFinish] = useState<DE1Finish>('black');
  const [voltage, setVoltage] = useState<DE1Voltage>('110V');
  const [quantity, setQuantity] = useState(1);
  const [country, setCountry] = useState('United States');
  const [currency, setCurrency] = useState('USD');
  const [purchaseStep, setPurchaseStep] = useState<'configure' | 'accessories'>('configure');
  const [activeReview, setActiveReview] = useState(0);
  const [galleryImages] = useState(() => shuffleGallery(productGallery));
  const [visibleGalleryCount, setVisibleGalleryCount] = useState(4);
  const [galleryAtEnd, setGalleryAtEnd] = useState(false);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState<(typeof productGallery)[number] | null>(null);
  const [galleryLightboxClosing, setGalleryLightboxClosing] = useState(false);
  const [mobileGalleryOpen, setMobileGalleryOpen] = useState(false);
  const galleryScrollRef = useRef<HTMLDivElement>(null);
  const lightboxCloseTimerRef = useRef<number | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationLeaving, setConfirmationLeaving] = useState(false);
  const [addedAccessories, setAddedAccessories] = useState<Set<string>>(() => new Set());
  const price = modelPrices[model];
  const visibleGalleryImages = galleryImages.slice(0, visibleGalleryCount);
  const hasMoreGalleryImages = visibleGalleryCount < galleryImages.length;
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(price * quantity);

  useEffect(() => {
    if (!showConfirmation) return;
    const revealTimer = window.setTimeout(() => setPurchaseStep('accessories'), 900);
    const dissolveTimer = window.setTimeout(() => setConfirmationLeaving(true), 1020);
    const finishTimer = window.setTimeout(() => {
      setShowConfirmation(false);
      setConfirmationLeaving(false);
    }, 1480);
    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(dissolveTimer);
      window.clearTimeout(finishTimer);
    };
  }, [showConfirmation]);

  useEffect(() => {
    if (model === 'DE1XXL' && voltage !== '220V') setVoltage('220V');
  }, [model, voltage]);

  useEffect(() => {
    if (purchaseStep === 'accessories') setMobileGalleryOpen(false);
  }, [purchaseStep]);

  useEffect(() => {
    if (!mobileGalleryOpen) return;
    setVisibleGalleryCount(galleryImages.length);
    setGalleryAtEnd(false);
    window.requestAnimationFrame(() => galleryScrollRef.current?.scrollTo({ top: 0 }));
  }, [galleryImages.length, mobileGalleryOpen]);

  useEffect(() => {
    if (purchaseStep !== 'configure' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const reviewTimer = window.setInterval(() => {
      setActiveReview((current) => (current + 1) % productReviews.length);
    }, 5000);
    return () => window.clearInterval(reviewTimer);
  }, [purchaseStep]);

  useEffect(() => {
    const scrollElement = galleryScrollRef.current;
    const gridElement = scrollElement?.querySelector('.product-gallery-grid');
    if (!scrollElement || !gridElement || !hasMoreGalleryImages) return;

    const fillAvailableGallerySpace = () => {
      const images = Array.from(gridElement.querySelectorAll<HTMLImageElement>('img'));
      if (images.some((image) => !image.complete)) return;

      const media = Array.from(gridElement.querySelectorAll<HTMLElement>('.product-gallery-media'));
      const columnBottoms = new Map<number, number>();
      media.forEach((item) => {
        const rect = item.getBoundingClientRect();
        const columnKey = Math.round(rect.left);
        columnBottoms.set(columnKey, Math.max(columnBottoms.get(columnKey) ?? 0, rect.bottom));
      });

      const viewportRect = scrollElement.getBoundingClientRect();
      const fadeStart = viewportRect.bottom - Math.min(88, viewportRect.height * 0.22);
      const bottoms = Array.from(columnBottoms.values());
      const leavesUnevenFadeGap = bottoms.length > 1 && Math.min(...bottoms) < fadeStart;
      const leavesUnusedSpace = scrollElement.scrollHeight < scrollElement.clientHeight + 64;

      if (leavesUnusedSpace || leavesUnevenFadeGap) {
        const autoFillLimit = Math.max(4, galleryImages.length - 2);
        setVisibleGalleryCount((current) => Math.min(current + 2, autoFillLimit));
      }
    };

    const images = Array.from(gridElement.querySelectorAll<HTMLImageElement>('img'));
    images.forEach((image) => image.addEventListener('load', fillAvailableGallerySpace));
    const frame = window.requestAnimationFrame(fillAvailableGallerySpace);
    const observer = new ResizeObserver(fillAvailableGallerySpace);
    observer.observe(scrollElement);
    observer.observe(gridElement);
    return () => {
      window.cancelAnimationFrame(frame);
      images.forEach((image) => image.removeEventListener('load', fillAvailableGallerySpace));
      observer.disconnect();
    };
  }, [galleryImages.length, hasMoreGalleryImages, visibleGalleryCount]);

  useEffect(() => {
    if (!selectedGalleryImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeGalleryLightbox();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedGalleryImage, galleryLightboxClosing]);

  useEffect(() => () => {
    if (lightboxCloseTimerRef.current !== null) window.clearTimeout(lightboxCloseTimerRef.current);
  }, []);

  const closeGalleryLightbox = () => {
    if (!selectedGalleryImage || galleryLightboxClosing) return;
    setGalleryLightboxClosing(true);
    lightboxCloseTimerRef.current = window.setTimeout(() => {
      setSelectedGalleryImage(null);
      setGalleryLightboxClosing(false);
      lightboxCloseTimerRef.current = null;
    }, 300);
  };

  const addToCart = () => {
    if (showConfirmation) return;
    onAddToCart({ model, finish, voltage, price, quantity });
    setShowConfirmation(true);
  };

  const addAccessory = (accessory: RecommendedAccessory) => {
    if (addedAccessories.has(accessory.id)) return;
    onAddAccessory(accessory);
    setAddedAccessories((current) => new Set(current).add(accessory.id));
  };

  return (
    <main
      className="relative h-dvh min-h-[560px] overflow-hidden text-[#161513]"
      style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f7f7f4 52%, #e7e8e4 100%)' }}
    >
      <div className="product-model-stage absolute inset-x-0 top-0 h-[58dvh] lg:inset-y-0 lg:left-[30rem] lg:h-auto">
        <ProductModelViewer finish={finish} mobileLift={model === 'DE1PRO' ? 0.18 : 0.22} />
      </div>

      <button
        type="button"
        onClick={onBack}
        className="absolute left-3 top-3 z-40 grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/70 sm:left-4 sm:top-4 lg:left-[31rem]"
        aria-label="Back to homepage"
        title="Back"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onCartClick}
        className="absolute right-3 top-3 z-40 grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/70 sm:right-4 sm:top-4"
        aria-label="Open cart"
        title="Cart"
      >
        <ShoppingCart className="h-5 w-5" />
        {cartItemCount > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[10px] font-semibold text-black">
            {cartItemCount}
          </span>
        )}
      </button>

      <section className={`product-config-panel absolute bottom-[max(.5rem,env(safe-area-inset-bottom))] left-2 right-2 z-30 flex max-h-[58dvh] flex-col overflow-hidden rounded-lg bg-white px-4 py-4 shadow-[0_24px_70px_rgba(0,0,0,0.16)] sm:bottom-3 sm:left-3 sm:right-3 sm:max-h-[53dvh] sm:px-5 sm:py-5 lg:bottom-3 lg:left-3 lg:right-auto lg:top-3 lg:max-h-none lg:w-[456px] lg:px-7 lg:py-7 ${mobileGalleryOpen ? 'mobile-gallery-open' : ''}`}>
        {purchaseStep === 'configure' && (
          <button
            type="button"
            onClick={() => setMobileGalleryOpen((open) => !open)}
            className="product-gallery-toggle absolute left-1/2 top-2 z-[85] grid h-8 w-12 -translate-x-1/2 place-items-center rounded-full border border-black/10 bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.12)] sm:hidden"
            aria-label={mobileGalleryOpen ? 'Close product gallery' : 'Open product gallery and reviews'}
            aria-expanded={mobileGalleryOpen}
          >
            <ChevronUp className={`h-4 w-4 transition-transform duration-300 ${mobileGalleryOpen ? 'rotate-180' : ''}`} />
          </button>
        )}

        <header className={`product-config-header shrink-0 border-b border-black/10 pb-4 pt-5 sm:pt-0 ${purchaseStep === 'accessories' ? 'accessory-reveal' : ''}`}>
          <h1 className={`${purchaseStep === 'accessories' ? 'text-3xl font-semibold lg:text-[38px]' : 'de1-model-title text-4xl sm:text-[44px] lg:text-[52px]'} leading-none`}>
            {purchaseStep === 'accessories' ? 'These pair well with it' : model}
          </h1>
          {purchaseStep === 'accessories' && (
            <p className="product-config-description mt-2.5 max-w-[42ch] text-xs leading-4 text-black/56">
              A few useful additions for preparation, weighing, and dialing in.
            </p>
          )}
        </header>

        {purchaseStep !== 'accessories' ? (
        <div className="product-config-content min-h-0 flex flex-1 flex-col overflow-hidden py-3 pr-1">
          <div className="product-config-controls shrink-0 space-y-3">
          <fieldset>
            <legend className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-black/42">Model</legend>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/[0.055] p-1">
              {(Object.keys(modelPrices) as DE1Model[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setModel(option)}
                  className={`h-10 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                    model === option ? 'bg-black text-white shadow-sm' : 'text-black/52 hover:bg-white hover:text-black'
                  }`}
                  aria-pressed={model === option}
                >
                  {option.replace('DE1', '')}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-black/42">Finish</legend>
            <div className="grid grid-cols-2 gap-2">
              {([['black', '#171717', 'Black'], ['transparent', '#d9ddde', 'Transparent']] as const).map(([option, swatch, label]) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFinish(option)}
                  className={`flex h-10 items-center gap-3 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    finish === option ? 'border-black bg-white text-black' : 'border-black/10 text-black/52 hover:border-black/25'
                  }`}
                  aria-label={`${option} finish`}
                  aria-pressed={finish === option}
                >
                  <span className="relative grid h-6 w-6 place-items-center rounded-full border border-black/12" style={{ backgroundColor: swatch }}>
                    {finish === option && <Check className={`h-3.5 w-3.5 ${option === 'black' ? 'text-white' : 'text-black'}`} />}
                  </span>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-black/42">Voltage</legend>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/[0.055] p-1">
              {(['110V', '220V'] as DE1Voltage[]).map((option) => {
                const unavailable = model === 'DE1XXL' && option === '110V';
                return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setVoltage(option)}
                  disabled={unavailable}
                  className={`h-9 rounded-md text-xs font-semibold transition-colors ${
                    unavailable
                      ? 'cursor-not-allowed text-black/20'
                      : voltage === option
                        ? 'bg-white text-black shadow-sm'
                        : 'text-black/45 hover:text-black'
                  }`}
                  aria-pressed={voltage === option}
                >
                  {option}{unavailable ? ' unavailable' : ''}
                </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-[1fr_0.72fr]">
            <label className="block">
              <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-black/42">Destination</span>
              <ProductDropdown
                ariaLabel="Select destination"
                value={country}
                options={countries}
                onValueChange={setCountry}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.14em] text-black/42">Currency</span>
              <ProductDropdown
                ariaLabel="Select currency"
                value={currency}
                options={currencies}
                onValueChange={setCurrency}
              />
            </label>
          </div>
          </div>

          <section className="product-gallery-section mt-3 flex min-h-0 flex-1 flex-col pt-2" aria-labelledby="product-gallery-title">
            <div className="product-gallery-heading mb-3 flex shrink-0 items-center gap-3">
              <span className="h-px flex-1 bg-black/10" />
              <h2 id="product-gallery-title" className="text-[9px] font-medium uppercase tracking-[0.2em] text-black/28">Gallery</h2>
              <span className="h-px flex-1 bg-black/10" />
            </div>
            <div className="product-gallery-viewport relative min-h-0 flex-1 overflow-hidden">
              <div
                ref={galleryScrollRef}
                className={`product-gallery-scroll h-full pr-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${mobileGalleryOpen || !hasMoreGalleryImages ? 'overflow-y-auto' : 'overflow-hidden'}`}
                onScroll={(event) => {
                  const element = event.currentTarget;
                  setGalleryAtEnd(element.scrollTop + element.clientHeight >= element.scrollHeight - 2);
                }}
              >
                <div className="product-gallery-grid" aria-live="polite">
                  {visibleGalleryImages.map((image) => (
                    <figure key={image.src} className="product-gallery-media overflow-hidden rounded-lg bg-[#f3f3f1]">
                      <button
                        type="button"
                        onPointerDown={() => {
                          setGalleryLightboxClosing(false);
                          setSelectedGalleryImage(image);
                        }}
                        onClick={(event) => {
                          if (event.detail === 0) {
                            setGalleryLightboxClosing(false);
                            setSelectedGalleryImage(image);
                          }
                        }}
                        className="block w-full cursor-zoom-in overflow-hidden rounded-[inherit] text-left"
                        aria-label={`Open ${image.alt}`}
                      >
                        <img src={image.src} alt={image.alt} className="block h-auto w-full" />
                      </button>
                    </figure>
                  ))}
                </div>
              </div>

              <div className={`product-gallery-mist pointer-events-none absolute inset-x-0 bottom-0 h-24 transition-opacity duration-300 ${galleryAtEnd ? 'opacity-0' : 'opacity-100'}`} aria-hidden="true" />
            </div>

            <div className="product-gallery-more relative z-10 flex shrink-0 justify-center bg-white py-2">
              <button
                type="button"
                onClick={() => {
                  setVisibleGalleryCount(galleryImages.length);
                  setGalleryAtEnd(false);
                }}
                disabled={!hasMoreGalleryImages}
                className="h-7 rounded-full border border-black/12 bg-white px-4 text-[10px] font-semibold text-black/58 transition-colors hover:border-black/25 hover:text-black disabled:cursor-default disabled:text-black/32"
              >
                {hasMoreGalleryImages ? 'Load more' : 'All images loaded'}
              </button>
            </div>

            <div className="product-gallery-review-shell mt-auto shrink-0 pt-3" aria-label="Customer reviews">
              <article key={activeReview} className="product-gallery-review rounded-lg border border-black/10 bg-[#fafaf8] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.045)]">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#242321] text-[11px] font-semibold text-white">
                    {productReviews[activeReview].initials}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-semibold text-[#171514]">{productReviews[activeReview].name}</h3>
                    <div className="mt-1 flex gap-0.5 text-[#d5a72f]" role="img" aria-label="5 out of 5 stars">
                      {Array.from({ length: 5 }, (_, index) => (
                        <Star key={index} className="h-3 w-3 fill-current" strokeWidth={1.5} aria-hidden="true" />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-[11px] leading-4 text-black/58">{productReviews[activeReview].quote}</p>
              </article>

              <div className="mt-2 flex items-center justify-center gap-1.5" aria-label="Choose review">
                {productReviews.map((review, index) => (
                  <button
                    key={`${review.name}-${index}`}
                    type="button"
                    onClick={() => setActiveReview(index)}
                    className={`h-1.5 rounded-full bg-black transition-[width,opacity] duration-300 ${activeReview === index ? 'w-7 opacity-80' : 'w-1.5 opacity-20 hover:opacity-40'}`}
                    aria-label={`Show review ${index + 1}`}
                    aria-current={activeReview === index ? 'true' : undefined}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>
        ) : (
          <div className="accessory-reveal accessory-reveal-delay min-h-0 flex-1 space-y-3 overflow-y-auto py-4 pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {pairedAccessories.map((accessory) => {
              const added = addedAccessories.has(accessory.id);
              return (
                <article key={accessory.id} className="grid min-h-[112px] grid-cols-[88px_1fr] gap-3 rounded-lg border border-black/10 bg-white p-3 shadow-[0_8px_28px_rgba(0,0,0,0.05)] sm:min-h-[124px] sm:grid-cols-[104px_1fr] sm:gap-4">
                  <div className="h-[88px] overflow-hidden rounded-md bg-[#efefed] sm:h-[104px]">
                    <img src={accessory.image} alt={accessory.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm font-semibold leading-5">{accessory.name}</h2>
                      <span className="shrink-0 text-sm font-semibold">${accessory.price}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-4 text-black/48">{accessory.detail}</p>
                    <button
                      type="button"
                      onClick={() => addAccessory(accessory)}
                      className={`mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-md px-3.5 text-[11px] font-semibold transition-[background-color,color,transform] active:scale-[0.98] ${
                        added ? 'bg-[#e5f2e7] text-[#2f6d38]' : 'bg-[#171614] text-white hover:bg-[#2b2926]'
                      }`}
                      aria-label={`${added ? 'Added' : 'Add to cart'} ${accessory.name}`}
                      aria-pressed={added}
                    >
                      {added
                        ? <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        : <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />}
                      {added ? 'Added' : 'Add to cart'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {purchaseStep !== 'accessories' ? (
        <footer className="product-config-footer shrink-0 border-t border-black/10 bg-white pt-4 lg:pt-5">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-black/38">Total</p>
              <p className="mt-1 text-[28px] font-semibold leading-none">{formattedPrice}</p>
              <p className="mt-1.5 text-[10px] text-black/40">{model} · {finish} · {voltage}</p>
            </div>
            <div className="flex items-center rounded-full border border-black/10 bg-white p-1">
              <button
                type="button"
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-black/[0.06]"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((current) => Math.min(9, current + 1))}
                className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-black/[0.06]"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={addToCart}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-black px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2927]"
          >
            <ShoppingCart className="h-4 w-4" />
            Add to cart · {formattedPrice}
          </button>
        </footer>
        ) : (
          <footer className="accessory-reveal accessory-reveal-footer shrink-0 border-t border-black/10 bg-white pt-4">
            <button
              type="button"
              onClick={onCheckout}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-black px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2927]"
            >
              <ShoppingCart className="h-4 w-4" />
              Continue to checkout
            </button>
            <button
              type="button"
              onClick={() => setPurchaseStep('configure')}
              className="mt-2 h-9 w-full text-[10px] font-medium text-black/45 transition-colors hover:text-black"
            >
              Back to configuration
            </button>
          </footer>
        )}

        {showConfirmation && (
          <div className={`purchase-confirmation absolute inset-0 z-20 grid place-items-center text-center ${confirmationLeaving ? 'is-leaving' : ''}`}>
            <div className="purchase-confirmation__content">
              <div className="purchase-confirmation__halo" aria-hidden="true">
                <div className="purchase-confirmation__ring">
                  <Check className="purchase-confirmation__check" strokeWidth={2.4} />
                </div>
              </div>
              <p className="purchase-confirmation__title">Added to cart</p>
              <p className="purchase-confirmation__copy">Your {model} configuration is ready.</p>
            </div>
          </div>
        )}
      </section>

      {selectedGalleryImage && (
        <div
          className={`product-gallery-lightbox fixed inset-0 z-[120] grid place-items-center bg-black/82 p-4 backdrop-blur-xl sm:p-8 ${galleryLightboxClosing ? 'is-closing' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label={selectedGalleryImage.alt}
          onPointerDown={closeGalleryLightbox}
        >
          <button
            type="button"
            onPointerDown={(event) => {
              event.stopPropagation();
              closeGalleryLightbox();
            }}
            onClick={(event) => {
              if (event.detail === 0) closeGalleryLightbox();
            }}
            className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-black sm:right-6 sm:top-6"
            aria-label="Close image"
          >
            <X className="h-5 w-5" />
          </button>
          <figure
            className="product-gallery-lightbox__figure flex max-h-[88dvh] max-w-[92vw] items-center justify-center"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={selectedGalleryImage.src}
              alt={selectedGalleryImage.alt}
              className="max-h-[88dvh] max-w-[92vw] rounded-lg object-contain shadow-[0_32px_100px_rgba(0,0,0,0.55)]"
            />
          </figure>
        </div>
      )}
    </main>
  );
}
