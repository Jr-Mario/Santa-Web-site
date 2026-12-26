import { useEffect, useState, type FormEvent } from 'react';
import { Banknote, Check, CheckCircle2, Clock, Copy, CreditCard, MapPin, Package, Search, Sparkles, Truck } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ProductImage } from '../components/ProductImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';
import type { Order, OrderStatus } from '../types.ts';
import { formatDateTime, formatINR } from '../utils/format.ts';

const TIMELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for delivery',
  'Delivered',
];

const DELIVERY_LABELS: Record<string, { label: string; eta: string }> = {
  standard: { label: 'Standard Courier', eta: 'Estimated 4–6 business days' },
  express: { label: 'Express Holiday Air', eta: 'Estimated 2–3 business days' },
  'gift-wrap': { label: 'Signature Gift-Wrap Delivery', eta: 'Estimated 4–6 business days' },
};

function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return (
      <div className="p-4 bg-[#4A1216] border border-[#A63A40] text-sm text-[#F49A93] font-medium">
        This order has been cancelled.
      </div>
    );
  }
  const activeIdx = Math.max(0, TIMELINE_STEPS.indexOf(status));
  return (
    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
      {TIMELINE_STEPS.map((step, idx) => {
        const reached = idx <= activeIdx;
        return (
          <div key={step} className="space-y-1.5">
            <div className={`h-1.5 w-full ${reached ? 'bg-[#E0B34E]' : 'bg-[#1A4D38]'}`} />
            <p className={`text-[11px] ${reached ? 'text-[#F2CA68] font-semibold' : 'text-[#9BB0A2]'}`}>
              {step}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const stateOrder = (location.state as { order?: Order } | null)?.order;
  const [order, setOrder] = useState<(Partial<Order> & { city?: string; state?: string }) | null>(stateOrder || null);
  const [loading, setLoading] = useState(!stateOrder);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (stateOrder) {
      setOrder(stateOrder);
      setLoading(false);
      setNotFound(false);
      return;
    }
    if (!orderNumber) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    api
      .get<{ order: Partial<Order> & { city?: string; state?: string } }>(`/orders/track/${encodeURIComponent(orderNumber)}`)
      .then((res) => setOrder(res.data.order))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [stateOrder, orderNumber]);

  const resolvedOrderNumber = order?.orderNumber || orderNumber || '';
  const isCOD = order?.paymentMethod === 'cod' || order?.paymentMode === 'cod';
  const isPaidOnline = !isCOD && order?.paymentStatus === 'paid';
  const isPendingOnline = !isCOD && order && order.paymentStatus !== 'paid';
  const deliveryInfo = DELIVERY_LABELS[order?.deliveryMethod || 'standard'] || DELIVERY_LABELS.standard;

  const handleCopy = async () => {
    if (!resolvedOrderNumber) return;
    try {
      await navigator.clipboard.writeText(resolvedOrderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-[#113829] border border-[#215A42] p-10 animate-pulse space-y-5">
          <div className="h-14 w-14 mx-auto bg-[#0D2E21]" />
          <div className="h-8 w-2/3 mx-auto bg-[#0D2E21]" />
          <div className="h-24 w-full bg-[#0D2E21]" />
        </div>
      </div>
    );
  }

  if (notFound && !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Package className="w-10 h-10 mx-auto text-[#F2CA68]/50" />
        <h1 className="font-display text-3xl text-[#F2CA68]">Order not found</h1>
        <p className="text-sm text-[#B8C4B8]">
          We couldn&apos;t locate order reference <span className="font-mono text-[#F2CA68]">{orderNumber}</span>.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to="/track-order" className="px-6 py-3 bg-[#E0B34E] text-[#093322] text-sm font-semibold">
            Track Order
          </Link>
          <Link to="/shop" className="px-6 py-3 border border-[#2B6B50] text-[#FBF7EE] text-sm font-medium">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-[#113829] border border-[#215A42] overflow-hidden shadow-2xl animate-unwrap">
        {/* Celebratory Banner */}
        <div className="relative px-6 sm:px-10 pt-10 pb-8 text-center bg-gradient-to-b from-[#174A36] via-[#113829] to-[#113829] border-b border-[#215A42]">
          <div className="mx-auto w-16 h-16 flex items-center justify-center bg-[#0A291D] border-2 border-[#E0B34E] text-[#F2CA68] mb-5 relative">
            <CheckCircle2 className="w-9 h-9 text-[#E0B34E]" strokeWidth={1.75} />
            <Sparkles className="w-4 h-4 text-[#F2CA68] absolute -top-2 -right-2" />
          </div>

          <p className="text-xs uppercase tracking-[0.18em] text-[#F49A93] font-semibold mb-2">
            {isCOD
              ? 'Order Placed · Cash on Delivery'
              : isPaidOnline
                ? 'Order Placed · Online Payment Verified'
                : isPendingOnline
                  ? 'Order Placed · Payment Pending'
                  : 'Order Placed'}
          </p>

          <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68] leading-tight">
            {isCOD
              ? 'Your Order Is Placed!'
              : isPaidOnline
                ? 'Payment Successful & Order Placed!'
                : 'Your Order Is Reserved'}
          </h1>

          <p className="text-sm text-[#DDD6C7] mt-3 max-w-lg mx-auto leading-relaxed">
            {isCOD ? (
              <>
                Thank you for shopping with Santa&apos;s Catalogue. Please keep{' '}
                <strong className="text-[#F2CA68] tabular-nums">{order?.total ? formatINR(order.total) : 'the order total'}</strong>{' '}
                ready in cash or UPI when our courier reaches your doorstep.
              </>
            ) : isPaidOnline ? (
              <>
                Thank you! Your online payment of{' '}
                <strong className="text-[#F2CA68] tabular-nums">{order?.total ? formatINR(order.total) : 'your order'}</strong>{' '}
                has been confirmed and your festive items are being prepared for dispatch.
              </>
            ) : isPendingOnline ? (
              <>
                Your order has been placed and reserved. Please complete your online payment to begin priority packing.
              </>
            ) : (
              <>Thank you for shopping with Santa&apos;s Catalogue. Your festive order is confirmed.</>
            )}
          </p>

          {/* Order Reference Chip */}
          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 bg-[#0A291D] border border-[#2B6B50]">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#B8C4B8]">Order ID</span>
            <strong className="font-mono text-sm sm:text-base text-[#F2CA68] tracking-wide">
              {resolvedOrderNumber}
            </strong>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy order number"
              className="inline-flex items-center gap-1 text-[11px] text-[#C8D1C6] hover:text-[#F2CA68] pl-2 border-l border-[#215A42] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#E0B34E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Details Body */}
        <div className="p-6 sm:p-10 space-y-7">
          {order && (
            <>
              {/* Payment & Delivery Breakdown Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Payment Method Card */}
                <div className="p-5 bg-[#0D2E21] border border-[#215A42] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#B8C4B8] font-medium">
                      {isCOD ? (
                        <Banknote className="w-4 h-4 text-[#E0B34E]" />
                      ) : isPendingOnline ? (
                        <Clock className="w-4 h-4 text-[#F49A93]" />
                      ) : (
                        <CreditCard className="w-4 h-4 text-[#E0B34E]" />
                      )}
                      <span>Payment</span>
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 border ${
                        isPaidOnline
                          ? 'bg-[#174A36] border-[#E0B34E] text-[#F2CA68]'
                          : isCOD
                            ? 'bg-[#2C2410] border-[#E0B34E]/70 text-[#F2CA68]'
                            : 'bg-[#4A1216] border-[#A63A40] text-[#F49A93]'
                      }`}
                    >
                      {isCOD ? 'Pay on Delivery' : isPaidOnline ? 'Paid' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#FBF7EE]">
                    {isCOD
                      ? 'Cash on Delivery (COD)'
                      : order.paymentMode === 'test'
                        ? 'Online Payment (Test Mode)'
                        : 'Online Payment (Razorpay)'}
                  </p>
                  <p className="text-xs text-[#C8D1C6] tabular-nums">
                    {isCOD
                      ? `Amount due at doorstep: ${order.total ? formatINR(order.total) : '—'}`
                      : isPaidOnline
                        ? `Amount paid: ${order.total ? formatINR(order.total) : '—'}`
                        : `Amount due: ${order.total ? formatINR(order.total) : '—'}`}
                  </p>
                  {order.paymentReference && (
                    <p className="text-[11px] font-mono text-[#9BB0A2] truncate">
                      Ref: {order.paymentReference}
                    </p>
                  )}
                </div>

                {/* Delivery Summary Card */}
                <div className="p-5 bg-[#0D2E21] border border-[#215A42] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#B8C4B8] font-medium">
                      <Truck className="w-4 h-4 text-[#E0B34E]" />
                      <span>Delivery</span>
                    </span>
                    <span className="text-[11px] font-medium text-[#F2CA68]">
                      {order.status || 'Confirmed'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#FBF7EE]">{deliveryInfo.label}</p>
                  <p className="text-xs text-[#C8D1C6]">{deliveryInfo.eta}</p>
                  {(order.shippingAddress || order.city) && (
                    <p className="text-[11px] text-[#9BB0A2] flex items-start gap-1.5 pt-0.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#E0B34E]" />
                      <span>
                        {order.customerName ? `${order.customerName} — ` : ''}
                        {order.shippingAddress
                          ? `${order.shippingAddress.line1}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.pincode}`
                          : `${order.city || ''}${order.state ? `, ${order.state}` : ''}`}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Order Progress Timeline */}
              <div className="pt-5 border-t border-[#1E523C] space-y-3">
                <p className="text-xs uppercase tracking-[0.14em] text-[#B8C4B8] font-medium">
                  Order Status Timeline
                </p>
                <OrderTimeline status={order.status || (isCOD ? 'Pending' : 'Confirmed')} />
              </div>

              {/* Items Ordered */}
              {order.items && order.items.length > 0 && (
                <div className="pt-5 border-t border-[#1E523C] space-y-2">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#B8C4B8] font-medium mb-2">
                    Items in Your Order ({order.items.reduce((sum, i) => sum + i.quantity, 0)})
                  </p>
                  <div className="divide-y divide-[#1E523C]">
                    {order.items.map((item) => (
                      <div key={item.productId} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <div className="flex items-center gap-3 min-w-0">
                          <ProductImage src={item.image} alt={item.name} className="w-14 h-14 bg-[#0D2E21] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[#FBF7EE] font-medium line-clamp-1">{item.name}</p>
                            <p className="text-xs text-[#B8C4B8] tabular-nums">
                              Qty {item.quantity} × {formatINR(item.price)}
                            </p>
                          </div>
                        </div>
                        <span className="font-semibold text-[#F2CA68] tabular-nums shrink-0">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Totals */}
              <div className="pt-4 border-t border-[#215A42] space-y-2 text-sm tabular-nums">
                {typeof order.subtotal === 'number' && (
                  <div className="flex justify-between text-[#C8D1C6]">
                    <span>Subtotal</span>
                    <span>{formatINR(order.subtotal)}</span>
                  </div>
                )}
                {typeof order.discount === 'number' && order.discount > 0 && (
                  <div className="flex justify-between text-[#F2CA68]">
                    <span>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                    <span>−{formatINR(order.discount)}</span>
                  </div>
                )}
                {typeof order.deliveryCharge === 'number' && (
                  <div className="flex justify-between text-[#C8D1C6]">
                    <span>Delivery</span>
                    <span>{order.deliveryCharge === 0 ? 'Complimentary' : formatINR(order.deliveryCharge)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-3 border-t border-[#215A42] text-base sm:text-lg font-semibold text-[#F2CA68]">
                  <span>{isCOD ? 'Total Payable on Delivery' : isPaidOnline ? 'Total Paid Online' : 'Total Order Amount'}</span>
                  <span>{order.total ? formatINR(order.total) : '—'}</span>
                </div>
              </div>
            </>
          )}

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <Link
              to={`/track-order?number=${encodeURIComponent(resolvedOrderNumber)}`}
              className="text-center px-5 py-3.5 bg-[#B91C22] text-white text-sm font-semibold hover:bg-[#911318] transition-colors"
            >
              Track Order
            </Link>
            <Link
              to="/orders"
              className="text-center px-5 py-3.5 bg-[#E0B34E] text-[#093322] text-sm font-semibold hover:bg-[#F2CA68] transition-colors"
            >
              View My Orders
            </Link>
            <Link
              to="/shop"
              className="text-center px-5 py-3.5 border border-[#2B6B50] text-[#FBF7EE] text-sm font-medium hover:border-[#E0B34E] hover:text-[#F2CA68] transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MyOrdersPage() {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    api.get<{ orders: Order[] }>('/orders/my-orders')
      .then((res) => setOrders(res.data.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Package className="w-10 h-10 mx-auto text-[#F2CA68]/40" />
        <h1 className="font-display text-3xl text-[#F2CA68]">Sign in to view your orders</h1>
        <p className="text-sm text-[#B8C4B8]">Or track a guest order anytime using your order number.</p>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/login" className="px-6 py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium">Sign In</Link>
          <Link to="/track-order" className="px-6 py-3 border border-[#2B6B50] text-[#FBF7EE] text-sm font-medium">Track Order</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
      <div className="flex items-end justify-between pb-6 mb-8 border-b border-[#215A42]">
        <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68]">My Orders</h1>
        <Link to="/track-order" className="text-sm text-[#F2CA68] hover:underline">Track by order ID</Link>
      </div>

      {loading ? (
        <div className="h-40 bg-[#113829] border border-[#215A42] animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-[#113829] border border-[#215A42] p-12 text-center space-y-4">
          <p className="font-display text-2xl text-[#F2CA68]">No orders placed yet</p>
          <Link to="/shop" className="inline-block px-6 py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div key={order.id} className="bg-[#113829] border border-[#215A42] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E523C]">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#F2CA68]">{order.orderNumber}</p>
                  <p className="text-xs text-[#B8C4B8]">{formatDateTime(order.createdAt)}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-sm font-semibold text-[#F2CA68]">{formatINR(order.total)}</p>
                  <p className="text-xs text-[#F49A93] font-medium">{order.status}</p>
                </div>
              </div>
              <OrderTimeline status={order.status} />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#C8D1C6]">
                <span>{order.items.length} item(s) · Payment: {order.paymentStatus}</span>
                <Link to={`/orders/${order.id}`} className="text-[#F2CA68] font-medium underline">View Order Details</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api.get<{ order: Order }>(`/orders/${encodeURIComponent(id)}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(extractErrorMessage(err, 'Could not load order details.')));
  }, [id]);

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-sm text-[#F49A93]">{error}</p>
        <Link to="/orders" className="text-sm text-[#F2CA68] underline">Back to My Orders</Link>
      </div>
    );
  }
  if (!order) return <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#B8C4B8]">Loading order...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#215A42]">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#F49A93] font-medium">Order Details</p>
          <h1 className="font-display text-3xl text-[#F2CA68] mt-1">{order.orderNumber}</h1>
          <p className="text-xs text-[#B8C4B8]">{formatDateTime(order.createdAt)}</p>
        </div>
        <span className="text-sm font-semibold text-[#F2CA68]">{order.status}</span>
      </div>

      <div className="bg-[#113829] border border-[#215A42] p-6 space-y-6">
        <OrderTimeline status={order.status} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#1E523C] text-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#B8C4B8] mb-2">Shipping To</p>
            <p className="font-medium text-[#FBF7EE]">{order.customerName}</p>
            <p className="text-[#DDD6C7]">{order.shippingAddress.line1}</p>
            <p className="text-[#DDD6C7]">{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}</p>
            <p className="text-[#DDD6C7] mt-1 tabular-nums">{order.customerPhone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#B8C4B8] mb-2">Payment &amp; Delivery</p>
            <p className="text-[#FBF7EE] capitalize">Method: {order.paymentMethod === 'cod' ? 'Cash on Delivery' : `Razorpay (${order.paymentMode})`}</p>
            <p className="text-[#FBF7EE] capitalize">Status: {order.paymentStatus}</p>
            <p className="text-[#FBF7EE] capitalize">Delivery: {order.deliveryMethod}</p>
          </div>
        </div>
      </div>

      <div className="bg-[#113829] border border-[#215A42] p-6 space-y-4">
        <h2 className="font-display text-2xl text-[#F2CA68]">Items</h2>
        <div className="divide-y divide-[#1E523C]">
          {order.items.map((item) => (
            <div key={item.productId} className="py-3 flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-3">
                <ProductImage src={item.image} alt={item.name} className="w-14 h-14 bg-[#0D2E21]" />
                <div>
                  <p className="font-medium text-[#FBF7EE]">{item.name}</p>
                  <p className="text-xs text-[#B8C4B8] tabular-nums">Qty {item.quantity} × {formatINR(item.price)}</p>
                </div>
              </div>
              <span className="font-semibold text-[#F2CA68] tabular-nums">{formatINR(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="pt-4 border-t border-[#215A42] space-y-2 text-sm tabular-nums">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
          {order.discount > 0 && <div className="flex justify-between text-[#F2CA68]"><span>Discount</span><span>−{formatINR(order.discount)}</span></div>}
          <div className="flex justify-between"><span>Delivery</span><span>{order.deliveryCharge === 0 ? 'Complimentary' : formatINR(order.deliveryCharge)}</span></div>
          <div className="flex justify-between font-semibold text-base text-[#F2CA68] pt-2 border-t border-[#1E523C]"><span>Total</span><span>{formatINR(order.total)}</span></div>
        </div>
      </div>
    </div>
  );
}

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const urlOrderNum = searchParams.get('number');
  const [query, setQuery] = useState(urlOrderNum || 'SC-2026-1002');
  const [tracked, setTracked] = useState<(Partial<Order> & { city?: string; state?: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performLookup = async (orderNumber: string) => {
    setError(null);
    setTracked(null);
    setLoading(true);
    try {
      const res = await api.get<{ order: Partial<Order> & { city?: string; state?: string } }>(
        `/orders/track/${encodeURIComponent(orderNumber.trim())}`
      );
      setTracked(res.data.order);
    } catch (err) {
      setError(extractErrorMessage(err, 'Order not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (urlOrderNum) {
      setQuery(urlOrderNum);
      void performLookup(urlOrderNum);
    }
  }, [urlOrderNum]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    void performLookup(query);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 space-y-8">
      <div className="text-center max-w-lg mx-auto">
        <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">Order Tracking</p>
        <h1 className="font-display text-4xl text-[#F2CA68] mb-2">Track Your Parcel</h1>
        <p className="text-sm text-[#B8C4B8]">
          Enter your Santa&apos;s Catalogue order reference (try <code className="font-mono text-[#F2CA68]">SC-2026-1002</code> or <code className="font-mono text-[#F2CA68]">SC-2026-1005</code>).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3 max-w-xl mx-auto">
        <input
          type="text"
          required
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          placeholder="SC-2026-1002"
          className="flex-1 px-4 py-3 bg-[#113829] border border-[#2B6B50] text-sm font-mono uppercase focus:outline-none focus:border-[#E0B34E]"
        />
        <button type="submit" disabled={loading} className="px-6 py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium inline-flex items-center gap-2 cursor-pointer">
          <Search className="w-4 h-4" />
          <span>{loading ? 'Checking...' : 'Track'}</span>
        </button>
      </form>

      {error && <div className="p-4 bg-[#4A1216] border border-[#A63A40] text-sm text-[#F49A93] text-center">{error}</div>}

      {tracked && (
        <div className="bg-[#113829] border border-[#215A42] p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E523C]">
            <div>
              <p className="font-mono text-lg font-semibold text-[#F2CA68]">{tracked.orderNumber}</p>
              <p className="text-xs text-[#B8C4B8]">
                Destination: {tracked.city}, {tracked.state}
              </p>
            </div>
            <span className="text-sm font-semibold text-[#F49A93]">{tracked.status}</span>
          </div>

          <OrderTimeline status={tracked.status || 'Pending'} />

          {tracked.statusHistory && tracked.statusHistory.length > 0 && (
            <div className="pt-4 border-t border-[#1E523C] space-y-3">
              <h2 className="font-display text-lg text-[#F2CA68]">Shipment Updates</h2>
              {tracked.statusHistory.slice().reverse().map((h, i) => (
                <div key={`${h.status}-${i}`} className="flex justify-between gap-4 text-xs pb-2 border-b border-[#1E523C]">
                  <div>
                    <p className="font-semibold text-[#FBF7EE]">{h.status}</p>
                    <p className="text-[#B8C4B8]">{h.note}</p>
                  </div>
                  <span className="text-[#9BB0A2] whitespace-nowrap">{formatDateTime(h.timestamp)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
