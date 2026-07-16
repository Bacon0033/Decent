import { Minus, Plus, ShoppingCart as ShoppingCartIcon, Trash2, X } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  variant?: string;
}

interface ShoppingCartProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
}

export function ShoppingCart({ isOpen, onClose, items, onUpdateQuantity, onRemoveItem, onCheckout }: ShoppingCartProps) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal > 0 ? 25 : 0;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  return (
    <div className={`fixed inset-0 z-[80] ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`} aria-hidden={!isOpen}>
      <button
        type="button"
        onClick={onClose}
        className={`absolute inset-0 bg-black/38 backdrop-blur-[2px] transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        aria-label="Close cart"
        tabIndex={isOpen ? 0 : -1}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute bottom-0 right-0 top-0 flex w-full max-w-[460px] flex-col bg-[#fafafa] shadow-[-24px_0_70px_rgba(0,0,0,0.18)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <header className="flex items-center justify-between border-b border-black/10 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-black text-white">
              <ShoppingCartIcon className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold leading-tight text-[#171514]">Your cart</h2>
              <p className="mt-0.5 text-xs text-black/45">{items.length} {items.length === 1 ? 'item' : 'items'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full border border-black/10 bg-white transition-colors hover:bg-black/[0.05]"
            aria-label="Close cart"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-black/[0.05] text-black/28">
                <ShoppingCartIcon className="h-7 w-7" />
              </span>
              <h3 className="mt-5 font-semibold text-[#171514]">Your cart is empty</h3>
              <p className="mt-1 max-w-[28ch] text-sm leading-5 text-black/45">Choose a machine configuration to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <article key={item.id} className="flex gap-3 rounded-lg border border-black/8 bg-white p-3 sm:gap-4 sm:p-3.5">
                  <div className="h-18 w-18 shrink-0 overflow-hidden rounded-md bg-[#f1f1ef] sm:h-20 sm:w-20">
                    <ImageWithFallback src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-semibold text-[#171514]">{item.name}</h4>
                        {item.variant && <p className="mt-0.5 truncate text-[11px] text-black/43">{item.variant}</p>}
                      </div>
                      <p className="text-sm font-semibold text-[#171514]">${(item.price * item.quantity).toLocaleString()}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-black/10 bg-[#fafafa] p-0.5">
                        <button type="button" onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white" aria-label={`Decrease ${item.name} quantity`}>
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold">{item.quantity}</span>
                        <button type="button" onClick={() => onUpdateQuantity(item.id, item.quantity + 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white" aria-label={`Increase ${item.name} quantity`}>
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button type="button" onClick={() => onRemoveItem(item.id)} className="grid h-8 w-8 place-items-center rounded-full text-black/35 transition-colors hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${item.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <footer className="border-t border-black/10 bg-white px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
            <div className="space-y-2 text-xs text-black/52">
              <div className="flex justify-between"><span>Subtotal</span><span>${subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>${shipping.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Estimated tax</span><span>${tax.toFixed(2)}</span></div>
            </div>
            <div className="mt-4 flex items-end justify-between border-t border-black/10 pt-4">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-black/42">Total</span>
              <span className="text-2xl font-semibold">${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <button type="button" onClick={onCheckout} className="mt-4 h-12 w-full rounded-lg bg-black text-sm font-semibold text-white transition-colors hover:bg-[#2a2927]">
              Checkout
            </button>
            <button type="button" onClick={onClose} className="mt-2 h-10 w-full text-xs font-medium text-black/48 transition-colors hover:text-black">
              Continue shopping
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
