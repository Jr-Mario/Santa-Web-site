import { useEffect, useState, type FormEvent } from 'react';
import { Lock, ShieldCheck, UserCheck, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ProductImage } from '../components/ProductImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';
import type { Order } from '../types.ts';
import { formatINR, getDeliveryCharge } from '../utils/format.ts';

interface PendingTestPayment {
  order: Order;
  razorpayOrderId: string;
  testSignatureToken: string;
  note: string;
}

export function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart, cartSubtotal, appliedCoupon, couponDiscount, applyCouponCode, removeCoupon, clearCart, notify } = useShop();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState(user?.address?.line1 || '');
  const [line2, setLine2] = useState(user?.address?.line2 || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [state, setState] = useState(user?.address?.state || '');
  const [pincode, setPincode] = useState(user?.address?.pincode || '');
  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express' | 'gift-wrap'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [testModal, setTestModal] = useState<PendingTestPayment | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!user) return;
    setCustomerName((v) => v || user.name || '');
    setCustomerEmail((v) => v || user.email || '');
    setCustomerPhone((v) => v || user.phone || '');
    if (user.address) {
      setLine1((v) => v || user.address?.line1 || '');
      setLine2((v) => v || user.address?.line2 || '');
      setCity((v) => v || user.address?.city || '');
      setState((v) => v || user.address?.state || '');
      setPincode((v) => v || user.address?.pincode || '');
    }
  }, [user]);

  if (cart.length === 0 && !testModal) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-[#F2CA68] mb-3">Nothing to check out yet</h1>
        <p className="text-sm text-[#B8C4B8] mb-7">Add Christmas trees, ornaments, or gifts to your bag first.</p>
        <Link to="/shop" className="inline-block px-7 py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium">
          Explore the Shop
        </Link>
      </div>
    );
  }

  const afterDiscount = Math.max(0, cartSubtotal - couponDiscount);
  const deliveryCharge = getDeliveryCharge(deliveryMethod, afterDiscount);
  const total = afterDiscount + deliveryCharge;

  if (!isAuthenticated) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
          <div className="bg-[#113829] border border-[#215A42] p-8 sm:p-10">
            <div className="w-11 h-11 flex items-center justify-center bg-[#154230] border border-[#E0B34E] text-[#F2CA68] mb-5">
              <UserCheck className="w-5 h-5" />
            </div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">
              Required Before Delivery &amp; Payment
            </p>
            <h1 className="font-display text-3xl text-[#F2CA68] mb-3">
              Sign in to complete your order
            </h1>
            <p className="text-sm text-[#C8D1C6] leading-relaxed mb-7 max-w-md">
              To keep your delivery details, invoices, and order tracking linked securely to your account, please sign in or create an account before proceeding to checkout. Your festive bag is saved.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/login?next=/checkout"
                className="btn-festive flex-1 text-center px-6 py-3.5 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] transition-colors"
              >
                Sign In to Continue
              </Link>
              <Link
                to="/register?next=/checkout"
                className="flex-1 text-center px-6 py-3.5 border border-[#E0B34E] text-[#F2CA68] text-sm font-medium hover:bg-[#154230] transition-colors"
              >
                Create Account
              </Link>
            </div>
            <p className="mt-5 text-xs text-[#B8C4B8]">
              You&apos;ll be brought straight back to checkout once signed in.
            </p>
          </div>

          <aside className="bg-[#154230] border border-[#215A42] p-6 space-y-4">
            <h2 className="font-display text-xl text-[#F2CA68]">Your Saved Bag</h2>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.productId} className="flex gap-3 text-sm">
                  <div className="w-12 h-12 shrink-0 bg-[#0E3123] overflow-hidden">
                    <ProductImage src={item.image} alt={item.name} focus={item.imageFocus} className="w-full h-full" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#FBF7EE] text-xs line-clamp-1">{item.name}</p>
                    <p className="text-[11px] text-[#B8C4B8] tabular-nums">Qty {item.quantity}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#F2CA68] tabular-nums shrink-0">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[#246046] space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-[#C8D1C6]">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#F2CA68]">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>−{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-[#F2CA68] pt-2 border-t border-[#246046]">
                <span>Estimated Total</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await applyCouponCode(couponInput);
    setCouponMsg(res.message);
    if (res.ok) setCouponInput('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const orderRes = await api.post<{ order: Order }>('/orders', {
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: { line1, line2, city, state, pincode },
        deliveryMethod,
        paymentMethod,
        couponCode: appliedCoupon?.code,
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      const order = orderRes.data.order;

      if (paymentMethod === 'cod') {
        clearCart();
        notify(`Order ${order.orderNumber} placed (Cash on Delivery).`);
        navigate(`/order-placed/${order.orderNumber}`, { state: { order } });
        return;
      }

      // Initialize Razorpay or clearly labelled Test Payment order
      const payRes = await api.post<{
        mode: 'live' | 'test';
        razorpayOrderId: string;
        testSignatureToken?: string;
        note?: string;
      }>('/payments/create-order', { orderId: order.id });

      if (payRes.data.mode === 'test' && payRes.data.testSignatureToken) {
        setTestModal({
          order,
          razorpayOrderId: payRes.data.razorpayOrderId,
          testSignatureToken: payRes.data.testSignatureToken,
          note: payRes.data.note || 'Development test payment mode active.',
        });
      } else {
        setError('Live Razorpay checkout script is required when RAZORPAY_KEY_ID is configured.');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not place your order. Please verify your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmTestPayment = async () => {
    if (!testModal) return;
    setVerifying(true);
    try {
      const verifyRes = await api.post<{ verified: boolean; order: Order }>('/payments/verify', {
        orderId: testModal.order.id,
        razorpayOrderId: testModal.razorpayOrderId,
        razorpayPaymentId: `TEST-PAY-${Date.now().toString().slice(-6)}`,
        razorpaySignature: testModal.testSignatureToken,
      });
      clearCart();
      setTestModal(null);
      notify(`Payment verified & order ${verifyRes.data.order.orderNumber} placed.`);
      navigate(`/order-placed/${verifyRes.data.order.orderNumber}`, { state: { order: verifyRes.data.order } });
    } catch (err) {
      notify(extractErrorMessage(err, 'Payment verification failed.'), 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68] mb-8">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-10 items-start">
        <div className="space-y-8">
          {error && (
            <div role="alert" className="p-4 bg-[#4A1216] border border-[#A63A40] text-sm text-[#F49A93]">
              {error}
            </div>
          )}

          {/* Customer Information */}
          <section className="bg-[#113829] border border-[#215A42] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-[#F2CA68]">1. Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Full Name</label>
                <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Phone Number (India)</label>
                <input type="tel" required placeholder="98XXXXXXXX" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]" />
              </div>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Email Address</label>
              <input type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]" />
            </div>
          </section>

          {/* Shipping Address */}
          <section className="bg-[#113829] border border-[#215A42] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-[#F2CA68]">2. Shipping Address</h2>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Address Line 1</label>
              <input type="text" required value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="Flat, building, street name" className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Landmark / Area (optional)</label>
              <input type="text" value={line2} onChange={(e) => setLine2(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">City</label>
                <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">State</label>
                <input type="text" required value={state} onChange={(e) => setState(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]" />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">PIN Code</label>
                <input type="text" required pattern="\d{6}" maxLength={6} placeholder="400001" value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))} className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm tabular-nums focus:outline-none focus:border-[#E0B34E]" />
              </div>
            </div>
          </section>

          {/* Delivery Options */}
          <section className="bg-[#113829] border border-[#215A42] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-[#F2CA68]">3. Delivery Option</h2>
            <div className="space-y-3">
              {[
                { id: 'standard', label: 'Standard Courier (4–6 business days)', note: afterDiscount >= 1999 ? 'Complimentary' : '₹129' },
                { id: 'express', label: 'Express Holiday Air (2–3 business days)', note: afterDiscount >= 4999 ? 'Complimentary' : '₹249' },
                { id: 'gift-wrap', label: 'Signature Wax-Seal Gift Wrapping & Card', note: '₹199' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center justify-between gap-4 p-4 border cursor-pointer transition-colors ${
                    deliveryMethod === opt.id ? 'border-[#E0B34E] bg-[#154230]' : 'border-[#215A42] hover:border-[#E0B34E]'
                  }`}
                >
                  <div className="flex items-center gap-3 text-sm">
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === opt.id}
                      onChange={() => setDeliveryMethod(opt.id as 'standard' | 'express' | 'gift-wrap')}
                      className="accent-[#0F4C33]"
                    />
                    <span className="text-[#FBF7EE]">{opt.label}</span>
                  </div>
                  <span className="text-sm font-medium text-[#F2CA68] tabular-nums shrink-0">{opt.note}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Payment Method */}
          <section className="bg-[#113829] border border-[#215A42] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-[#F2CA68]">4. Payment Method</h2>
            <div className="space-y-3">
              <label className={`flex items-start gap-3 p-4 border cursor-pointer ${paymentMethod === 'razorpay' ? 'border-[#E0B34E] bg-[#154230]' : 'border-[#215A42]'}`}>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="accent-[#0F4C33] mt-1"
                />
                <div>
                  <p className="text-sm font-medium text-[#FBF7EE]">Razorpay Online Payment (UPI, Card, Netbanking)</p>
                  <p className="text-xs text-[#B8C4B8] mt-0.5">
                    Runs in clearly labelled Test Payment Mode when live Razorpay API keys are not configured.
                  </p>
                </div>
              </label>

              <label className={`flex items-start gap-3 p-4 border cursor-pointer ${paymentMethod === 'cod' ? 'border-[#E0B34E] bg-[#154230]' : 'border-[#215A42]'}`}>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="accent-[#0F4C33] mt-1"
                />
                <div>
                  <p className="text-sm font-medium text-[#FBF7EE]">Cash on Delivery (COD)</p>
                  <p className="text-xs text-[#B8C4B8] mt-0.5">Pay in cash or UPI upon delivery to your doorstep.</p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Sticky Order Summary */}
        <aside className="bg-[#113829] border border-[#215A42] p-6 space-y-5 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl text-[#F2CA68]">Order Summary</h2>
          <div className="max-h-64 overflow-y-auto divide-y divide-[#1E523C] pr-1">
            {cart.map((item) => (
              <div key={item.productId} className="py-3 flex items-center gap-3">
                <div className="w-14 h-14 bg-[#0D2E21] shrink-0 overflow-hidden">
                  <ProductImage src={item.image} alt={item.name} focus={item.imageFocus} className="w-full h-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-[#FBF7EE] line-clamp-1">{item.name}</p>
                  <p className="text-xs text-[#B8C4B8] tabular-nums">Qty {item.quantity}</p>
                </div>
                <span className="text-xs font-semibold text-[#F2CA68] tabular-nums shrink-0">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="pt-3 border-t border-[#1E523C] space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon code"
                className="flex-1 px-3 py-2 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-xs uppercase focus:outline-none focus:border-[#E0B34E]"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-2 bg-[#0F4C33] text-[#FFFDF8] text-xs font-medium cursor-pointer"
              >
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#F2CA68]">
                <span>{appliedCoupon.code} applied</span>
                <button type="button" onClick={removeCoupon} className="text-[#F49A93] underline cursor-pointer">Remove</button>
              </div>
            )}
            {couponMsg && <p className="text-xs text-[#C8D1C6]">{couponMsg}</p>}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#1E523C] text-sm tabular-nums">
            <div className="flex justify-between text-[#DDD6C7]">
              <span>Subtotal</span>
              <span>{formatINR(cartSubtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#F2CA68]">
                <span>Discount</span>
                <span>−{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#DDD6C7]">
              <span>Delivery</span>
              <span>{deliveryCharge === 0 ? 'Complimentary' : formatINR(deliveryCharge)}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[#F2CA68] pt-3 border-t border-[#215A42]">
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#B91C22] text-white text-sm font-medium hover:bg-[#911318] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{submitting ? 'Processing...' : paymentMethod === 'cod' ? 'Place Order (COD)' : `Proceed to Pay ${formatINR(total)}`}</span>
          </button>

          <p className="text-[11px] text-[#B8C4B8] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F2CA68]" />
            <span>Server-verified pricing &amp; signature checks</span>
          </p>
        </aside>
      </form>

      {/* Clearly Labelled Development Test Payment Modal */}
      {testModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
          <div className="bg-[#113829] border border-[#215A42] max-w-md w-full p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#F49A93] font-semibold">
                  Test Payment Mode (Development)
                </p>
                <h3 className="font-display text-2xl text-[#F2CA68] mt-1">Razorpay Sandbox Flow</h3>
              </div>
              <button
                type="button"
                onClick={() => setTestModal(null)}
                aria-label="Close test payment dialog"
                className="text-[#B8C4B8] hover:text-[#FBF7EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#C8D1C6] leading-relaxed bg-[#0A291D] border border-[#215A42] p-3.5">
              {testModal.note} No real card is charged. Confirming verifies a server-signed HMAC payment token for order <strong>{testModal.order.orderNumber}</strong>.
            </p>
            <div className="flex items-center justify-between py-3 border-y border-[#1E523C] text-sm">
              <span className="text-[#C8D1C6]">Amount to verify</span>
              <span className="text-xl font-semibold text-[#F2CA68] tabular-nums">{formatINR(testModal.order.total)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  const createdOrder = testModal.order;
                  clearCart();
                  setTestModal(null);
                  navigate(`/order-placed/${createdOrder.orderNumber}`, { state: { order: createdOrder } });
                }}
                className="py-3 border border-[#2B6B50] text-xs font-medium text-[#FBF7EE] cursor-pointer"
              >
                Pay Later / Cancel
              </button>
              <button
                type="button"
                disabled={verifying}
                onClick={handleConfirmTestPayment}
                className="py-3 bg-[#B91C22] text-[#FFFDF8] text-xs font-medium hover:bg-[#911318] cursor-pointer"
              >
                {verifying ? 'Verifying...' : 'Confirm Test Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
