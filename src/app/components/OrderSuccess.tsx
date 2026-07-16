import { useEffect, useRef } from 'react';
import { Check, Package, Truck, MapPin, Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import confetti from 'canvas-confetti';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  variant?: string;
}

interface OrderSuccessProps {
  orderNumber: string;
  items: CartItem[];
  onContinueShopping: () => void;
}

export function OrderSuccess({ orderNumber, items, onContinueShopping }: OrderSuccessProps) {
  const confettiTriggered = useRef(false);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = 25;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  useEffect(() => {
    if (!confettiTriggered.current) {
      confettiTriggered.current = true;
      
      // Confetti burst
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      function randomInRange(min: number, max: number) {
        return Math.random() * (max - min) + min;
      }

      const interval: any = setInterval(function() {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
      }, 250);

      return () => clearInterval(interval);
    }
  }, []);

  const estimatedDelivery = new Date();
  estimatedDelivery.setDate(estimatedDelivery.getDate() + 5);
  const deliveryDate = estimatedDelivery.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-gray-50 to-white py-12">
      <div className="max-w-3xl mx-auto px-6">
        {/* Success Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', duration: 0.6 }}
          className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
        >
          <Check className="w-12 h-12 text-white" strokeWidth={3} />
        </motion.div>

        {/* Success Message */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl lg:text-4xl text-primary mb-3">Order Placed Successfully!</h1>
          <p className="text-primary/60 text-lg mb-2">
            Thank you for your purchase
          </p>
          <p className="text-primary/60">
            A confirmation email has been sent to your inbox
          </p>
        </motion.div>

        {/* Order Number */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-accent/5 rounded-xl p-6 mb-6 border border-accent/20 text-center"
        >
          <p className="text-primary/70 mb-1" style={{ fontSize: '14px' }}>
            Order Number
          </p>
          <p className="text-2xl text-accent tracking-wider">
            {orderNumber}
          </p>
        </motion.div>

        {/* Delivery Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl p-6 mb-6 border border-gray-100"
        >
          <div className="flex items-center gap-3 mb-4">
            <Truck className="w-6 h-6 text-accent" />
            <h3 className="text-primary">Delivery Information</h3>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Calendar className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-primary" style={{ fontSize: '14px' }}>
                  Estimated Delivery
                </p>
                <p className="text-primary/60" style={{ fontSize: '13px' }}>
                  {deliveryDate}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <Package className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-primary" style={{ fontSize: '14px' }}>
                  Tracking Number
                </p>
                <p className="text-primary/60" style={{ fontSize: '13px' }}>
                  Will be sent via email once shipped
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Order Items */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl p-6 mb-6 border border-gray-100"
        >
          <h3 className="text-primary mb-4">Order Summary</h3>
          
          <div className="space-y-4 mb-6">
            {items.map((item) => (
              <div key={item.id} className="flex gap-4 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                <div className="w-20 h-20 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0">
                  <ImageWithFallback
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-primary">{item.name}</h4>
                  {item.variant && (
                    <p className="text-primary/60" style={{ fontSize: '13px' }}>
                      {item.variant}
                    </p>
                  )}
                  <p className="text-primary/60" style={{ fontSize: '13px' }}>
                    Quantity: {item.quantity}
                  </p>
                </div>
                <div className="text-primary text-right">
                  ${(item.price * item.quantity).toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-100 pt-4 space-y-2">
            <div className="flex justify-between text-primary/70" style={{ fontSize: '14px' }}>
              <span>Subtotal</span>
              <span>${subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-primary/70" style={{ fontSize: '14px' }}>
              <span>Shipping</span>
              <span>${shipping}</span>
            </div>
            <div className="flex justify-between text-primary/70" style={{ fontSize: '14px' }}>
              <span>Tax</span>
              <span>${tax.toFixed(2)}</span>
            </div>
            <div className="pt-2 border-t border-gray-100 flex justify-between text-primary">
              <span>Total</span>
              <span className="text-xl">${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="space-y-3"
        >
          <button
            onClick={onContinueShopping}
            className="w-full px-6 py-4 bg-accent text-white rounded-xl hover:bg-accent/90 transition-all hover:shadow-lg transform hover:-translate-y-0.5"
          >
            Continue Shopping
          </button>
          <button
            onClick={() => window.print()}
            className="w-full px-6 py-4 bg-gray-100 text-primary rounded-xl hover:bg-gray-200 transition-colors"
          >
            Print Receipt
          </button>
        </motion.div>
      </div>
    </div>
  );
}
