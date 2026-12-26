import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api } from '../services/api.ts';
import type { Product } from '../types.ts';

const PAGE_SIZE = 12;

export function ShopPage() {
  const { categories } = useShop();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || 'all';
  const sort = searchParams.get('sort') || 'popular';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = searchParams.get('minRating') || '';
  const inStockOnly = searchParams.get('inStock') === 'true';

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'all') params.set('category', category);
    if (sort) params.set('sort', sort);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minRating) params.set('minRating', minRating);
    if (inStockOnly) params.set('inStock', 'true');

    api.get<{ products: Product[] }>(`/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.data.products);
        setVisibleCount(PAGE_SIZE);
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
  }, [search, category, sort, maxPrice, minRating, inStockOnly]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const displayed = products.slice(0, visibleCount);
  const hasActiveFilters = Boolean(search || category !== 'all' || maxPrice || minRating || inStockOnly);

  const FilterControls = (
    <div className="space-y-7">
      {/* Category */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#F2CA68] mb-3">Category</h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', 'all')}
            className={`w-full text-left py-1.5 text-sm cursor-pointer transition-colors ${
              category === 'all' ? 'text-[#F2CA68] font-semibold' : 'text-[#C8D1C6] hover:text-[#F2CA68]'
            }`}
          >
            All Products
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`w-full flex items-center justify-between text-left py-1.5 text-sm cursor-pointer transition-colors ${
                category === cat.slug ? 'text-[#F2CA68] font-semibold' : 'text-[#C8D1C6] hover:text-[#F2CA68]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs text-[#9BB0A2] tabular-nums">{cat.productCount ?? ''}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price range */}
      <div className="pt-6 border-t border-[#215A42]">
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#F2CA68] mb-3">Maximum Price</h3>
        <div className="space-y-2 text-sm">
          {[
            { label: 'Any price', val: '' },
            { label: 'Under ₹1,000', val: '1000' },
            { label: 'Under ₹2,500', val: '2500' },
            { label: 'Under ₹5,000', val: '5000' },
            { label: 'Under ₹15,000', val: '15000' },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center gap-2.5 text-[#DDD6C7] cursor-pointer">
              <input
                type="radio"
                name="maxPrice"
                checked={maxPrice === opt.val}
                onChange={() => updateParam('maxPrice', opt.val)}
                className="accent-[#0F4C33]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Rating */}
      <div className="pt-6 border-t border-[#215A42]">
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#F2CA68] mb-3">Customer Rating</h3>
        <div className="space-y-2 text-sm">
          {[
            { label: 'All ratings', val: '' },
            { label: '4.5 & above', val: '4.5' },
            { label: '4.8 & above', val: '4.8' },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center gap-2.5 text-[#DDD6C7] cursor-pointer">
              <input
                type="radio"
                name="minRating"
                checked={minRating === opt.val}
                onChange={() => updateParam('minRating', opt.val)}
                className="accent-[#0F4C33]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="pt-6 border-t border-[#215A42]">
        <label className="flex items-center gap-2.5 text-sm text-[#FBF7EE] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="accent-[#0F4C33] w-4 h-4"
          />
          <span>In stock only</span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full py-2.5 border border-[#2B6B50] text-xs font-medium text-[#FBF7EE] hover:border-[#E0B34E] cursor-pointer"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      {/* Page Header */}
      <div className="pb-8 border-b border-[#215A42] mb-8">
        <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">
          Complete Collection
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68]">
            Shop Christmas Catalogue
          </h1>
          <p className="text-sm text-[#B8C4B8] tabular-nums">
            Showing {displayed.length} of {products.length} products
          </p>
        </div>
      </div>

      {/* Toolbar: Search + Sort + Mobile Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam('search', searchInput.trim());
          }}
          className="relative flex-1 max-w-md"
        >
          <Search className="w-4 h-4 text-[#9BB0A2] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#113829] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </form>

        <div className="flex items-center gap-3 sm:ml-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 bg-[#113829] border border-[#2B6B50] text-sm text-[#FBF7EE] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="px-4 py-2.5 bg-[#113829] border border-[#2B6B50] text-sm text-[#FBF7EE] focus:outline-none focus:border-[#E0B34E] cursor-pointer"
          >
            <option value="popular">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-10 items-start">
        <aside className="hidden lg:block sticky top-28 bg-[#113829] border border-[#215A42] p-6">
          {FilterControls}
        </aside>

        <div>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-[#113829] border border-[#215A42] h-[340px] animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#113829] border border-[#215A42] px-6 py-16 text-center">
              <p className="font-display text-2xl text-[#F2CA68] mb-2">No products match your filters</p>
              <p className="text-sm text-[#B8C4B8] mb-6">Try adjusting the price range, category, or search keywords.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {displayed.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleCount < products.length && (
                <div className="text-center mt-12">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="px-8 py-3 border border-[#E0B34E] text-[#F2CA68] text-sm font-medium hover:bg-[#0F4C33] hover:text-[#FFFDF8] transition-colors cursor-pointer"
                  >
                    Load More Products ({products.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative w-full max-w-xs bg-[#0A291D] h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#215A42]">
              <h2 className="font-display text-xl text-[#F2CA68]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1 text-[#C8D1C6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterControls}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full mt-6 py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium"
            >
              Show {products.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
