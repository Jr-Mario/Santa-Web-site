import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api } from '../services/api.ts';
import type { Coupon, Product } from '../types.ts';
import { formatDate } from '../utils/format.ts';

export function OffersPage() {
  const { notify } = useShop();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [discountedProducts, setDiscountedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ coupons: Coupon[] }>('/coupons/active'),
      api.get<{ products: Product[] }>('/products?discounted=true&sort=price-asc'),
    ])
      .then(([cRes, pRes]) => {
        if (!active) return;
        setCoupons(cRes.data.coupons);
        setDiscountedProducts(pRes.data.products);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    notify(`Code ${code} copied to clipboard.`);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="max-w-2xl mb-12">
        <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">
          Festive Privileges
        </p>
        <h1 className="font-display text-4xl text-[#F2CA68] mb-3">
          Seasonal Offers &amp; Coupon Codes
        </h1>
        <p className="text-sm sm:text-base text-[#C8D1C6] leading-relaxed">
          Save on heirloom ornaments, evergreen trees, and luxury gift hampers. Enter any active code at checkout to apply automatically.
        </p>
      </div>

      {/* Coupons grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="bg-[#113829] border border-[#215A42] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <div className="space-y-1.5">
              <p className="font-mono text-xl font-semibold text-[#F2CA68] tracking-wider">{c.code}</p>
              <p className="text-sm text-[#EDE6D6]">{c.description}</p>
              <p className="text-xs text-[#B8C4B8]">
                Min order ₹{c.minOrderValue.toLocaleString('en-IN')}
                {c.maxDiscount ? ` · Max discount ₹${c.maxDiscount.toLocaleString('en-IN')}` : ''}
                {' · '}Valid until {formatDate(c.validUntil)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(c.code)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#B91C22] text-[#FFFDF8] text-xs font-medium hover:bg-[#911318] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCode === c.code ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode === c.code ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Discounted products */}
      <div className="pt-10 border-t border-[#215A42]">
        <div className="flex items-end justify-between mb-8">
          <h2 className="font-display text-3xl text-[#F2CA68]">Marked-Down Favourites</h2>
          <span className="text-xs text-[#B8C4B8] tabular-nums">{discountedProducts.length} items on offer</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#113829] border border-[#215A42] h-[340px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {discountedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
