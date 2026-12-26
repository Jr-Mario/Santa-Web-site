import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { formatINR } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

export function CartDrawer() {
  const { cart, cartCount, cartSubtotal, isCartOpen, closeCart, updateCartQty, removeFromCart } = useShop();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const remainingForFreeShip = Math.max(0, 1999 - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Shopping bag"
        className="relative w-full max-w-md bg-[#0A291D] h-full flex flex-col shadow-2xl border-l border-[#215A42]"
      >
        <div className="px-6 py-5 border-b border-[#215A42] flex items-center justify-between bg-[#113829]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#F2CA68]" strokeWidth={1.75} />
            <h2 className="font-display text-xl text-[#F2CA68]">Your Bag ({cartCount})</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close bag"
            className="p-2 text-[#C8D1C6] hover:text-[#FBF7EE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#0D2E21] text-xs text-[#FBF7EE] border-b border-[#215A42] space-y-2">
            <div className="flex items-center justify-between gap-2">
              {remainingForFreeShip === 0 ? (
                <span className="text-[#F2CA68] font-medium">
                  Complimentary holiday shipping unlocked
                </span>
              ) : (
                <span>
                  Add <strong className="tabular-nums">{formatINR(remainingForFreeShip)}</strong> more for free shipping
                </span>
              )}
              <span className="text-[11px] text-[#B8C4B8] tabular-nums shrink-0">
                {Math.min(100, Math.round((cartSubtotal / 1999) * 100))}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#1A4D38] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  remainingForFreeShip === 0 ? 'bg-[#E0B34E]' : 'bg-[#B91C22]'
                }`}
                style={{ width: `${Math.min(100, Math.round((cartSubtotal / 1999) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] text-[#B8C4B8]">
              Complimentary gift message card included on every December order.
            </p>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#F2CA68]/30 mb-3" strokeWidth={1.25} />
              <p className="font-display text-xl text-[#FBF7EE] mb-1">Your bag is empty</p>
              <p className="text-sm text-[#B8C4B8] mb-6 max-w-xs">
                Explore heirloom ornaments, warm lighting, and festive home decor to fill it.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate('/shop');
                }}
                className="px-6 py-2.5 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium hover:bg-[#093322] cursor-pointer"
              >
                Explore the Shop
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.productId} className="flex gap-4 pb-5 border-b border-[#215A42]">
                <Link
                  to={`/product/${item.slug}`}
                  onClick={closeCart}
                  className="w-20 h-20 shrink-0 bg-[#0D2E21] overflow-hidden"
                >
                  <ProductImage src={item.image} alt={item.name} focus={item.imageFocus} className="w-full h-full" />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={closeCart}
                      className="font-display text-sm leading-snug text-[#FBF7EE] hover:text-[#F2CA68] line-clamp-2"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#9BB0A2] hover:text-[#F49A93] p-1 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#B8C4B8] mt-0.5">{item.categoryName}</p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#2B6B50] bg-[#113829]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#FBF7EE] hover:bg-[#0D2E21] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#FBF7EE] hover:bg-[#0D2E21] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#F2CA68] tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 bg-[#113829] border-t border-[#215A42] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#C8D1C6]">Subtotal</span>
              <span className="text-base font-semibold text-[#F2CA68] tabular-nums">{formatINR(cartSubtotal)}</span>
            </div>
            <p className="text-xs text-[#B8C4B8]">
              {isAuthenticated
                ? 'Coupons and delivery options are calculated at checkout.'
                : 'Sign in or register is required before delivery & payment.'}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate('/cart');
                }}
                className="py-3 border border-[#E0B34E] text-[#F2CA68] text-sm font-medium hover:bg-[#0D2E21] cursor-pointer"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  closeCart();
                  navigate(isAuthenticated ? '/checkout' : '/login?next=/checkout');
                }}
                className="btn-festive py-3 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] cursor-pointer"
              >
                {isAuthenticated ? 'Checkout' : 'Sign In & Pay'}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
