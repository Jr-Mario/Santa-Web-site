import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { api } from '../services/api.ts';
import type { Product } from '../types.ts';

const GIFT_TABS = [
  { id: 'all', label: 'All Gifts', description: 'Every linen-wrapped hamper, keepsake ornament, and festive present.' },
  { id: 'him', label: 'For Him', description: 'Solid brass accents, cedarwood candles, saffron teas, and merino throws.' },
  { id: 'her', label: 'For Her', description: 'Hand-blown fluted baubles, velvet bows, fine candles, and holiday decor.' },
  { id: 'kids', label: 'For Kids', description: 'Carved wooden forest animals, stockings, nutcrackers, and Santa toy sacks.' },
  { id: 'under-500', label: 'Under ₹500', description: 'Thoughtful stocking stuffers, wax seals, and botanical wrapping sets.' },
  { id: 'under-1000', label: 'Under ₹1,000', description: 'Elevated everyday gestures ready to slip under any tree.' },
  { id: 'premium', label: 'Premium Gifts', description: 'Signature hampers, porcelain figurines, and heirloom evergreens.' },
];

export function GiftsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeFilter = searchParams.get('filter') || 'all';
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const activeTab = GIFT_TABS.find((t) => t.id === activeFilter) || GIFT_TABS[0];

  useEffect(() => {
    let active = true;
    setLoading(true);
    const url = activeFilter === 'all' ? '/products?sort=popular' : `/products?gift=${encodeURIComponent(activeFilter)}`;
    api.get<{ products: Product[] }>(url)
      .then((res) => {
        if (active) setProducts(res.data.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeFilter]);

  return (
    <div>
      {/* Gift Banner */}
      <section className="relative h-[300px] sm:h-[360px] overflow-hidden bg-[#0F4C33]">
        <ProductImage
          src="/src/assets/images/category_gifts_santa_1798204108022.jpg"
          alt="Wrapped Christmas gifts with wax seals"
          className="absolute inset-0 w-full h-full opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#10261D]/90 via-[#10261D]/65 to-[#10261D]/25" />
        <div className="relative max-w-[1320px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex flex-col justify-center text-[#FFFDF8]">
          <p className="text-xs uppercase tracking-[0.18em] text-[#E0B34E] font-medium mb-2">
            Holiday Gifting Guide
          </p>
          <h1 className="font-display text-4xl sm:text-5xl mb-3">
            Gifts Dressed With Care
          </h1>
          <p className="text-sm sm:text-base text-[#FFFDF8]/85 max-w-lg leading-relaxed">
            Whether shopping for little ones, gracious hosts, or dear friends, every piece arrives ready for wax-sealed holiday gifting.
          </p>
        </div>
      </section>

      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
        {/* Interactive segmented filter bar */}
        <div className="flex flex-wrap gap-2 pb-8 mb-8 border-b border-[#215A42]">
          {GIFT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                if (tab.id === 'all') next.delete('filter');
                else next.set('filter', tab.id);
                setSearchParams(next);
              }}
              className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-[#0F4C33] text-[#FFFDF8] border-[#E0B34E]'
                  : 'bg-[#113829] text-[#DDD6C7] border-[#2B6B50] hover:border-[#E0B34E] hover:text-[#F2CA68]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[#F2CA68]">{activeTab.label}</h2>
            <p className="text-sm text-[#B8C4B8] mt-1">{activeTab.description}</p>
          </div>
          <span className="text-xs text-[#B8C4B8] tabular-nums">{products.length} gift ideas</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#113829] border border-[#215A42] h-[340px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
