import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../services/api.ts';
import type { CartItem, Category, Coupon, Product } from '../types.ts';

const CART_KEY = 'santas_catalogue_cart_v1';
const WISHLIST_KEY = 'santas_catalogue_wishlist_v1';
const SNOW_KEY = 'santas_catalogue_snow_v1';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface ShopContextValue {
  cart: CartItem[];
  wishlist: Product[];
  categories: Category[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  snowEnabled: boolean;
  toggleSnow: () => void;
  quickViewProduct: Product | null;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  refreshCategories: () => Promise<void>;
  notify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

const ShopContext = createContext<ShopContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(CART_KEY, []));
  const [wishlist, setWishlist] = useState<Product[]>(() => readStorage<Product[]>(WISHLIST_KEY, []));
  const [categories, setCategories] = useState<Category[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState<boolean>(() => readStorage<boolean>(SNOW_KEY, true));
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SNOW_KEY, JSON.stringify(snowEnabled));
    } catch {
      // Ignore storage quota errors
    }
  }, [snowEnabled]);

  const refreshCategories = useCallback(async () => {
    try {
      const res = await api.get<{ categories: Category[] }>('/categories');
      setCategories(res.data.categories);
    } catch {
      // Ignore initial load error
    }
  }, []);

  useEffect(() => {
    void refreshCategories();
  }, [refreshCategories]);

  const notify = useCallback((text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const addToCart = useCallback((product: Product, quantity = 1, openDrawer = true) => {
    if (product.stock <= 0) {
      notify(`${product.name} is currently out of stock.`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((i) => (i.productId === product.id ? { ...i, quantity: nextQty, stock: product.stock } : i));
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          slug: product.slug,
          categoryName: product.categoryName,
          image: product.images[0],
          imageFocus: product.imageFocus,
          price: product.discountPrice ?? product.price,
          originalPrice: product.price,
          stock: product.stock,
          quantity: Math.min(product.stock, Math.max(1, quantity)),
        },
      ];
    });
    notify(`Added ${product.name} to your bag.`);
    if (openDrawer) setIsCartOpen(true);
  }, [notify]);

  const updateCartQty = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(i.stock, quantity) } : i
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const isWishlisted = useCallback((productId: string) => {
    return wishlist.some((p) => p.id === productId);
  }, [wishlist]);

  const toggleWishlist = useCallback((product: Product) => {
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        notify(`Removed ${product.name} from wishlist.`, 'info');
        return prev.filter((p) => p.id !== product.id);
      }
      notify(`Saved ${product.name} to wishlist.`);
      return [product, ...prev];
    });
  }, [notify]);

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlist((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.quantity, 0), [cart]);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minOrderValue) return 0;
    let d = appliedCoupon.discountType === 'percent'
      ? Math.round((cartSubtotal * appliedCoupon.discountValue) / 100)
      : appliedCoupon.discountValue;
    if (appliedCoupon.maxDiscount && d > appliedCoupon.maxDiscount) d = appliedCoupon.maxDiscount;
    return Math.min(d, cartSubtotal);
  }, [appliedCoupon, cartSubtotal]);

  const applyCouponCode = useCallback(async (code: string) => {
    try {
      const res = await api.post<{ coupon: Coupon; discount: number }>('/coupons/validate', {
        code: code.trim().toUpperCase(),
        subtotal: cartSubtotal,
      });
      setAppliedCoupon(res.data.coupon);
      return { ok: true, message: `Coupon ${res.data.coupon.code} applied — you save ₹${res.data.discount.toLocaleString('en-IN')}.` };
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not apply coupon.';
      return { ok: false, message: msg };
    }
  }, [cartSubtotal]);

  const removeCoupon = useCallback(() => setAppliedCoupon(null), []);

  return (
    <ShopContext.Provider
      value={{
        cart,
        wishlist,
        categories,
        cartCount,
        cartSubtotal,
        appliedCoupon,
        couponDiscount,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        snowEnabled,
        toggleSnow: () => setSnowEnabled((v) => !v),
        quickViewProduct,
        openQuickView: (product: Product) => setQuickViewProduct(product),
        closeQuickView: () => setQuickViewProduct(null),
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        removeFromWishlist,
        isWishlisted,
        applyCouponCode,
        removeCoupon,
        refreshCategories,
        notify,
      }}
    >
      {children}
      {/* Clean bottom-right toast feedback */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 pointer-events-none max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto px-4 py-3 text-sm font-medium shadow-lg border transition-smooth ${
              t.tone === 'error'
                ? 'bg-[#B91C22] text-white border-[#911318]'
                : t.tone === 'info'
                  ? 'bg-[#252525] text-[#FFFDF8] border-[#3d3d3d]'
                  : 'bg-[#0F4C33] text-[#FFFDF8] border-[#1A6947]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ShopContext.Provider>
  );
}

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
