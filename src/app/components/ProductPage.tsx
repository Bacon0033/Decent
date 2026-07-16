import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Minus, Plus, ShoppingCart } from 'lucide-react';
import { ProductModelViewer } from './ProductModelViewer';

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
    id: 'bottomless-portafilter',
    name: 'Bottomless portafilter head',
    price: 49,
    image: '/images/decent/portafilter.avif',
    detail: 'A 58 mm replacement head; handle and basket are sold separately.',
  },
];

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

const modelDescriptions: Record<DE1Model, string> = {
  DE1PRO: 'Commercial-rated espresso with complete pressure, flow, and temperature control.',
  DE1XL: 'The DE1 platform with a longer steam wand and a cleaner open-counter installation.',
  DE1XXL: 'Higher steam performance for faster milk service and demanding workflows.',
};

const countries = ['United States'];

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
          className="product-select-menu absolute left-0 top-full z-[80] mt-2 w-full rounded-xl bg-white p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.16)]"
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
  const [purchaseStep, setPurchaseStep] = useState<'configure' | 'accessories'>('configure');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationLeaving, setConfirmationLeaving] = useState(false);
  const [addedAccessories, setAddedAccessories] = useState<Set<string>>(() => new Set());
  const price = modelPrices[model];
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
        <ProductModelViewer finish={finish} />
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

      <section className="product-config-panel absolute bottom-[max(.5rem,env(safe-area-inset-bottom))] left-2 right-2 z-30 flex max-h-[58dvh] flex-col overflow-hidden rounded-lg bg-white px-4 py-4 shadow-[0_24px_70px_rgba(0,0,0,0.16)] sm:bottom-3 sm:left-3 sm:right-3 sm:max-h-[53dvh] sm:px-5 sm:py-5 lg:bottom-3 lg:left-3 lg:right-auto lg:top-3 lg:max-h-none lg:w-[456px] lg:px-7 lg:py-7">
        <header className={`product-config-header shrink-0 border-b border-black/10 pb-4 ${purchaseStep === 'accessories' ? 'accessory-reveal' : ''}`}>
          <div className="flex items-center justify-between gap-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-black/42">Decent Espresso</p>
            {purchaseStep === 'accessories' && (
              <span className="rounded-full border border-black/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-black/48">
                Added to cart
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-semibold leading-none lg:text-[38px]">
            {purchaseStep === 'accessories' ? 'These pair well with it' : model}
          </h1>
          <p className="product-config-description mt-2.5 max-w-[42ch] text-xs leading-4 text-black/56">
            {purchaseStep === 'accessories'
              ? 'A few useful additions for preparation, weighing, and dialing in.'
              : modelDescriptions[model]}
          </p>
        </header>

        {purchaseStep !== 'accessories' ? (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-3 pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
              <ProductDropdown ariaLabel="Select currency" value="USD" options={['USD']} />
            </label>
          </div>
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
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-black/38">Estimated total</p>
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
    </main>
  );
}
