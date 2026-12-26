import { useState, type FormEvent } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductImage } from '../components/ProductImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { formatINR, getDeliveryCharge } from '../utils/format.ts';

export function CartPage() {
  const {
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    updateCartQty,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
  } = useShop();
  const { isAuthenticated } = useAuth();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [applying, setApplying] = useState(false);

  const subtotalAfterDiscount = Math.max(0, cartSubtotal - couponDiscount);
  const deliveryCharge = cart.length > 0 ? getDeliveryCharge('standard', subtotalAfterDiscount) : 0;
  const total = subtotalAfterDiscount + deliveryCharge;

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    const res = await applyCouponCode(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
    setApplying(false);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-24 text-center">
        <ShoppingBag className="w-12 h-12 mx-auto text-[#F2CA68]/30 mb-4" strokeWidth={1.25} />
        <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68] mb-3">Your shopping bag is empty</h1>
        <p className="text-sm text-[#B8C4B8] max-w-md mx-auto mb-8">
          Browse our evergreen trees, fluted glass ornaments, warm lighting, and linen-wrapped gifts to begin building your holiday order.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318]"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68] mb-8">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start">
        {/* Cart Items */}
        <div className="bg-[#113829] border border-[#215A42] divide-y divide-[#1E523C]">
          {cart.map((item) => (
            <div key={item.productId} className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
              <Link to={`/product/${item.slug}`} className="w-full sm:w-28 aspect-[4/3] bg-[#0D2E21] shrink-0 overflow-hidden">
                <ProductImage src={item.image} alt={item.name} focus={item.imageFocus} className="w-full h-full" />
              </Link>
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#B8C4B8]">{item.categoryName}</p>
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-display text-lg text-[#FBF7EE] hover:text-[#F2CA68]"
                    >
                      {item.name}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    aria-label={`Remove ${item.name}`}
                    className="text-[#9BB0A2] hover:text-[#F49A93] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="inline-flex items-center border border-[#2B6B50] bg-[#0A291D]">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#0E3123] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm font-medium tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      aria-label="Increase quantity"
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#0E3123] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-base font-semibold text-[#F2CA68]">{formatINR(item.price * item.quantity)}</p>
                    {item.originalPrice > item.price && (
                      <p className="text-xs text-[#9BB0A2] line-through">
                        {formatINR(item.originalPrice * item.quantity)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary & Coupon */}
        <aside className="bg-[#113829] border border-[#215A42] p-6 space-y-6 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl text-[#F2CA68]">Order Summary</h2>

          {/* Coupon Form */}
          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label htmlFor="coupon-input" className="block text-xs uppercase tracking-wider text-[#C8D1C6]">
              Coupon Code
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-input"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="e.g. FESTIVE15"
                className="flex-1 px-3 py-2.5 border border-[#2B6B50] text-sm uppercase focus:outline-none focus:border-[#E0B34E]"
              />
              <button
                type="submit"
                disabled={applying}
                className="px-4 py-2.5 bg-[#B91C22] text-[#FFFDF8] text-xs font-medium hover:bg-[#911318] cursor-pointer"
              >
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#F2CA68] pt-1">
                <span>Applied: <strong>{appliedCoupon.code}</strong></span>
                <button type="button" onClick={removeCoupon} className="text-[#F49A93] underline cursor-pointer">
                  Remove
                </button>
              </div>
            )}
            {couponMsg && (
              <p className={`text-xs ${couponMsg.ok ? 'text-[#F2CA68]' : 'text-[#F49A93]'}`}>{couponMsg.text}</p>
            )}
          </form>

          {/* Breakdown */}
          <div className="space-y-3 pt-4 border-t border-[#1E523C] text-sm tabular-nums">
            <div className="flex justify-between text-[#DDD6C7]">
              <span>Subtotal</span>
              <span>{formatINR(cartSubtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#F2CA68]">
                <span>Coupon Discount</span>
                <span>−{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#DDD6C7]">
              <span>Estimated Delivery</span>
              <span>{deliveryCharge === 0 ? 'Complimentary' : formatINR(deliveryCharge)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#F2CA68] pt-3 border-t border-[#215A42]">
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <Link
              to={isAuthenticated ? '/checkout' : '/login?next=/checkout'}
              className="btn-festive w-full flex items-center justify-center gap-2 py-3.5 bg-[#B91C22] text-white text-sm font-medium hover:bg-[#911318] transition-colors"
            >
              <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {!isAuthenticated && (
              <p className="text-center text-xs text-[#B8C4B8]">
                New here?{' '}
                <Link to="/register?next=/checkout" className="text-[#F2CA68] font-medium hover:underline">
                  Create an account
                </Link>{' '}
                to complete delivery &amp; payment.
              </p>
            )}
            <Link
              to="/shop"
              className="w-full block text-center py-2.5 text-sm text-[#F2CA68] hover:underline"
            >
              Continue Shopping
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
