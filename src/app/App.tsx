import { lazy, Suspense, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { SetupCards } from './components/SetupCards';
import { MachineComparison } from './components/MachineComparison';
import { WhyDecent } from './components/WhyDecent';
import { VideoAndBlog } from './components/VideoAndBlog';
import { Accessories } from './components/Accessories';
import { Ambassadors } from './components/Ambassadors';
import { Footer } from './components/Footer';
import { ShoppingCart } from './components/ShoppingCart';
import type { DE1Model, ProductSelection, RecommendedAccessory } from './components/ProductPage';
import { publicAsset } from './lib/publicAsset';

const Checkout = lazy(() => import('./components/Checkout').then((module) => ({ default: module.Checkout })));
const OrderSuccess = lazy(() => import('./components/OrderSuccess').then((module) => ({ default: module.OrderSuccess })));
const Support = lazy(() => import('./components/Support').then((module) => ({ default: module.Support })));
const ProductPage = lazy(() => import('./components/ProductPage').then((module) => ({ default: module.ProductPage })));

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  variant?: string;
}

function productFromHash(): DE1Model | null {
  const match = window.location.hash.match(/^#product-(de1pro|de1xl|de1xxl)$/i);
  return match ? match[1].toUpperCase() as DE1Model : null;
}

export default function App() {
  const initialProduct = productFromHash();
  const [page, setPage] = useState<'home' | 'product' | 'checkout' | 'success' | 'support'>(initialProduct ? 'product' : 'home');
  const [selectedProductModel, setSelectedProductModel] = useState<DE1Model>(initialProduct ?? 'DE1PRO');
  const [orderNumber, setOrderNumber] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [completedOrderItems, setCompletedOrderItems] = useState<CartItem[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const syncPageToLocation = () => {
      const product = productFromHash();
      if (!product) return;
      setSelectedProductModel(product);
      setPage('product');
    };
    window.addEventListener('popstate', syncPageToLocation);
    window.addEventListener('hashchange', syncPageToLocation);
    return () => {
      window.removeEventListener('popstate', syncPageToLocation);
      window.removeEventListener('hashchange', syncPageToLocation);
    };
  }, []);

  useEffect(() => {
    const descriptions: Record<typeof page, string> = {
      home: 'Explore Decent Espresso machines, pressure and flow profiling, accessories, support, and the Decent coffee community.',
      product: `Configure the Decent ${selectedProductModel} espresso machine.`,
      checkout: 'Complete your Decent Espresso order.',
      success: 'Your Decent Espresso order has been placed.',
      support: 'Get support for Decent Espresso machines, software, orders, and accessories.',
    };
    const titles: Record<typeof page, string> = {
      home: 'Decent Espresso',
      product: `${selectedProductModel} | Decent Espresso`,
      checkout: 'Checkout | Decent Espresso',
      success: 'Order confirmed | Decent Espresso',
      support: 'Support | Decent Espresso',
    };
    document.title = titles[page];
    document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute('content', descriptions[page]);
  }, [page, selectedProductModel]);

  const handleUpdateQuantity = (id: string, quantity: number) => {
    setCartItems(items =>
      items.map(item =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems(items => items.filter(item => item.id !== id));
  };

  const handleCheckout = () => {
    setCartOpen(false);
    setPage('checkout');
  };

  const handleViewProduct = (model: DE1Model) => {
    setSelectedProductModel(model);
    setPage('product');
    window.history.pushState({}, '', `#product-${model.toLowerCase()}`);
    window.scrollTo(0, 0);
  };

  const handleCloseProduct = () => {
    window.history.pushState({}, '', `${window.location.pathname}${window.location.search}`);
    setPage('home');
    window.scrollTo(0, 0);
  };

  const handleAddConfiguredProduct = (selection: ProductSelection) => {
    const id = `${selection.model}-${selection.finish}-${selection.voltage}`;
    setCartItems((items) => {
      const existing = items.find((item) => item.id === id);
      if (existing) {
        return items.map((item) => item.id === id
          ? { ...item, quantity: item.quantity + selection.quantity }
          : item);
      }
      return [...items, {
        id,
        name: selection.model,
        price: selection.price,
        quantity: selection.quantity,
        image: publicAsset('/images/decent/de1pro_v146_360.avif'),
        variant: `${selection.finish}, ${selection.voltage}`,
      }];
    });
  };

  const handleAddRecommendedAccessory = (accessory: RecommendedAccessory) => {
    setCartItems((items) => {
      const existing = items.find((item) => item.id === accessory.id);
      if (existing) {
        return items.map((item) => item.id === accessory.id
          ? { ...item, quantity: item.quantity + 1 }
          : item);
      }
      return [...items, {
        id: accessory.id,
        name: accessory.name,
        price: accessory.price,
        quantity: 1,
        image: accessory.image,
      }];
    });
  };

  const handleBackToShopping = () => {
    setPage('home');
  };

  const handleOrderComplete = (orderNum: string) => {
    setOrderNumber(orderNum);
    setCompletedOrderItems([...cartItems]);
    setCartItems([]);
    setPage('success');
  };

  const handleContinueShopping = () => {
    setPage('home');
  };

  if (page === 'success') {
    return (
      <Suspense fallback={null}>
        <OrderSuccess
          orderNumber={orderNumber}
          items={completedOrderItems}
          onContinueShopping={handleContinueShopping}
        />
      </Suspense>
    );
  }

  if (page === 'checkout') {
    return (
      <Suspense fallback={null}>
        <Checkout 
          items={cartItems} 
          onBack={handleBackToShopping}
          onOrderComplete={handleOrderComplete}
        />
      </Suspense>
    );
  }

  if (page === 'product') {
    return (
      <>
        <Suspense fallback={null}>
          <ProductPage
            initialModel={selectedProductModel}
            cartItemCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
            onBack={handleCloseProduct}
            onCartClick={() => setCartOpen(true)}
            onAddToCart={handleAddConfiguredProduct}
            onAddAccessory={handleAddRecommendedAccessory}
            onCheckout={handleCheckout}
          />
        </Suspense>
        <ShoppingCart
          isOpen={cartOpen}
          onClose={() => setCartOpen(false)}
          items={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onCheckout={handleCheckout}
        />
      </>
    );
  }

  if (page === 'support') {
    return (
      <div>
        <Header 
          onCartClick={() => setCartOpen(true)} 
          cartItemCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
          onSupportClick={() => setPage('support')}
          onLogoClick={() => setPage('home')}
          onProductClick={handleViewProduct}
        />
        <Suspense fallback={null}><Support /></Suspense>
        <Footer />
      </div>
    );
  }

  return (
    <div className="overflow-x-clip bg-gradient-to-b from-white via-gray-50 to-white">
      <Header 
        onCartClick={() => setCartOpen(true)} 
        cartItemCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
        onSupportClick={() => setPage('support')}
        onLogoClick={() => setPage('home')}
        onProductClick={handleViewProduct}
      />
      <Hero />
      <SetupCards />
      <div id="models"><MachineComparison onViewProduct={handleViewProduct} /></div>
      <div id="accessories"><Accessories /></div>
      <div id="why-decent"><WhyDecent /></div>
      <div id="stories"><VideoAndBlog /></div>
      <div id="ambassadors"><Ambassadors /></div>
      <Footer />
      
      <ShoppingCart
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={handleCheckout}
      />
    </div>
  );
}
