import { useState } from 'react';
import { ArrowLeft, CreditCard, Lock, MapPin, User, Mail, Phone, Truck } from 'lucide-react';
import { motion } from 'motion/react';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  variant?: string;
}

interface CheckoutProps {
  items: CartItem[];
  onBack: () => void;
  onOrderComplete: (orderNumber: string) => void;
}

export function Checkout({ items, onBack, onOrderComplete }: CheckoutProps) {
  const [step, setStep] = useState<'shipping' | 'payment'>('shipping');
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    phone: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
    nameOnCard: '',
  });

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = shippingMethod === 'express' ? 75 : 25;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length) {
      return parts.join(' ');
    } else {
      return value;
    }
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    
    if (v.length >= 2) {
      return v.slice(0, 2) + '/' + v.slice(2, 4);
    }
    
    return v;
  };

  const formatCVV = (value: string) => {
    return value.replace(/[^0-9]/gi, '').slice(0, 4);
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCardNumber(e.target.value);
    if (formatted.replace(/\s/g, '').length <= 16) {
      setFormData({ ...formData, cardNumber: formatted });
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatExpiry(e.target.value);
    setFormData({ ...formData, expiry: formatted });
  };

  const handleCVVChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCVV(e.target.value);
    setFormData({ ...formData, cvv: formatted });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'shipping') {
      setStep('payment');
    } else {
      // Generate order number
      const orderNumber = 'DC' + Date.now().toString().slice(-8);
      onOrderComplete(orderNumber);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-gray-50 to-white">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[1400px] mx-auto px-6 py-6">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-primary hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to cart
          </button>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Left side - Form */}
          <div>
            <div className="mb-8">
              <h1 className="text-3xl lg:text-4xl text-primary mb-4">Checkout</h1>
              
              {/* Progress steps */}
              <div className="flex items-center gap-4 mb-8">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    step === 'shipping' ? 'bg-accent text-white' : 'bg-accent text-white'
                  }`}>
                    1
                  </div>
                  <span className="text-primary">Shipping</span>
                </div>
                <div className="flex-1 h-px bg-gray-200"></div>
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    step === 'payment' ? 'bg-accent text-white' : 'bg-gray-200 text-gray-400'
                  }`}>
                    2
                  </div>
                  <span className={step === 'payment' ? 'text-primary' : 'text-primary/50'}>Payment</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {step === 'shipping' ? (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  {/* Contact Information */}
                  <div className="bg-white rounded-xl p-6 border border-gray-100">
                    <div className="flex items-center gap-2 mb-4">
                      <User className="w-5 h-5 text-accent" />
                      <h3 className="text-primary">Contact Information</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                          Email
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          placeholder="you@example.com"
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                            First Name
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.firstName}
                            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                            Last Name
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.lastName}
                            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                          Phone
                        </label>
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          placeholder="(555) 123-4567"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Shipping Address */}
                  <div className="bg-white rounded-xl p-6 border border-gray-100">
                    <div className="flex items-center gap-2 mb-4">
                      <MapPin className="w-5 h-5 text-accent" />
                      <h3 className="text-primary">Shipping Address</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                          Street Address
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                        />
                      </div>
                      <div className="grid sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                            City
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.city}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                            State
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.state}
                            onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                            ZIP
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.zip}
                            onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <fieldset className="rounded-xl border border-gray-100 bg-white p-6">
                    <legend className="sr-only">Shipping method</legend>
                    <div className="mb-4 flex items-center gap-2">
                      <Truck className="h-5 w-5 text-accent" />
                      <h3 className="text-primary">Shipping Method</h3>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {([
                        ['standard', 'Standard', '5-7 business days', 25],
                        ['express', 'Express', '2-3 business days', 75],
                      ] as const).map(([value, label, timing, cost]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setShippingMethod(value)}
                          className={`flex items-center justify-between rounded-lg border p-4 text-left transition-colors ${
                            shippingMethod === value
                              ? 'border-accent bg-accent/[0.04]'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          aria-pressed={shippingMethod === value}
                        >
                          <span>
                            <span className="block text-sm font-medium text-primary">{label}</span>
                            <span className="mt-1 block text-xs text-primary/50">{timing}</span>
                          </span>
                          <span className="text-sm font-medium text-primary">${cost}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <button
                    type="submit"
                    className="w-full px-6 py-4 bg-accent text-white rounded-xl hover:bg-accent/90 transition-all hover:shadow-lg transform hover:-translate-y-0.5"
                  >
                    Continue to Payment
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  {/* Payment Information */}
                  <div className="bg-white rounded-xl p-6 border border-gray-100">
                    <div className="flex items-center gap-2 mb-4">
                      <CreditCard className="w-5 h-5 text-accent" />
                      <h3 className="text-primary">Payment Information</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                          Card Number
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.cardNumber}
                          onChange={handleCardNumberChange}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                          placeholder="1234 5678 9012 3456"
                          maxLength={19}
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                            Expiry Date
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.expiry}
                            onChange={handleExpiryChange}
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                            placeholder="MM/YY"
                            maxLength={5}
                          />
                        </div>
                        <div>
                          <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                            CVV
                          </label>
                          <input
                            type="text"
                            required
                            value={formData.cvv}
                            onChange={handleCVVChange}
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                            placeholder="123"
                            maxLength={4}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-primary/70 mb-2" style={{ fontSize: '14px' }}>
                          Name on Card
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.nameOnCard}
                          onChange={(e) => setFormData({ ...formData, nameOnCard: e.target.value })}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 px-1 text-primary/60">
                    <Lock className="h-4 w-4 flex-shrink-0" />
                    <span className="text-xs font-medium">Secure Payment</span>
                  </div>

                  <div className="space-y-3">
                    <button
                      type="submit"
                      className="w-full px-6 py-4 bg-accent text-white rounded-xl hover:bg-accent/90 transition-all hover:shadow-lg transform hover:-translate-y-0.5"
                    >
                      Place Order - ${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep('shipping')}
                      className="w-full px-6 py-4 bg-gray-100 text-primary rounded-xl hover:bg-gray-200 transition-colors"
                    >
                      Back to Shipping
                    </button>
                  </div>
                </motion.div>
              )}
            </form>
          </div>

          {/* Right side - Order Summary */}
          <div>
            <div className="bg-white rounded-xl p-6 border border-gray-100 sticky top-24">
              <h3 className="text-primary mb-6">Order Summary</h3>
              
              <div className="space-y-4 mb-6">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="w-16 h-16 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0">
                      <ImageWithFallback
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-primary truncate">{item.name}</h4>
                      {item.variant && (
                        <p className="text-primary/60" style={{ fontSize: '13px' }}>
                          {item.variant}
                        </p>
                      )}
                      <p className="text-primary/60" style={{ fontSize: '13px' }}>
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <div className="text-primary">
                      ${(item.price * item.quantity).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-100 pt-4 space-y-3">
                <div className="flex justify-between text-primary/70" style={{ fontSize: '14px' }}>
                  <span>Subtotal</span>
                  <span>${subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-primary/70" style={{ fontSize: '14px' }}>
                  <span>Shipping ({shippingMethod === 'express' ? 'Express' : 'Standard'})</span>
                  <span>${shipping}</span>
                </div>
                <div className="flex justify-between text-primary/70" style={{ fontSize: '14px' }}>
                  <span>Tax</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <div className="pt-3 border-t border-gray-100 flex justify-between text-primary">
                  <span>Total</span>
                  <span className="text-xl">${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
