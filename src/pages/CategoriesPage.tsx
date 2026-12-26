import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api } from '../services/api.ts';
import type { Product } from '../types.ts';

export function CategoriesPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { categories } = useShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState('popular');

  const activeCategory = slug ? categories.find((c) => c.slug === slug) : undefined;

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    api.get<{ products: Product[] }>(`/products?category=${encodeURIComponent(slug)}&sort=${sort}`)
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
  }, [slug, sort]);

  // All Categories overview
  if (!slug) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        <div className="max-w-2xl mb-12">
          <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">
            Santa&apos;s Catalogue
          </p>
          <h1 className="font-display text-4xl text-[#F2CA68] mb-3">
            Explore Our Departments
          </h1>
          <p className="text-sm sm:text-base text-[#C8D1C6] leading-relaxed">
            Every room, doorway, and gift table deserves thoughtful winter detail. Browse our seven curated holiday collections below.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group bg-[#113829] border border-[#215A42] overflow-hidden flex flex-col hover:shadow-[0_10px_28px_rgba(23,67,49,0.08)] transition-shadow"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#0D2E21]">
                <ProductImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-2 text-xs text-[#B8C4B8] mb-2">
                  <span className="uppercase tracking-[0.1em]">Department</span>
                  <span className="tabular-nums">{cat.productCount ?? 0} items</span>
                </div>
                <h2 className="font-display text-2xl text-[#F2CA68] mb-2 group-hover:text-[#F49A93] transition-colors">
                  {cat.name}
                </h2>
                <p className="text-sm text-[#C8D1C6] leading-relaxed mb-5 flex-1">
                  {cat.description}
                </p>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F2CA68]">
                  <span>Browse collection</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Dedicated Category Banner */}
      <section className="relative h-[280px] sm:h-[320px] bg-[#0F4C33] overflow-hidden">
        {activeCategory && (
          <ProductImage
            src={activeCategory.image}
            alt={activeCategory.name}
            className="absolute inset-0 w-full h-full opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#10261D]/90 via-[#10261D]/65 to-[#10261D]/30" />
        <div className="relative max-w-[1320px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex flex-col justify-center text-[#FFFDF8]">
          <nav className="text-xs text-[#FFFDF8]/75 mb-3 flex items-center gap-2">
            <Link to="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <Link to="/categories" className="hover:text-white">Categories</Link>
            <span>/</span>
            <span className="text-[#E0B34E]">{activeCategory?.name || slug}</span>
          </nav>
          <h1 className="font-display text-3xl sm:text-5xl mb-2">
            {activeCategory?.name || 'Collection'}
          </h1>
          <p className="text-sm sm:text-base text-[#FFFDF8]/85 max-w-xl">
            {activeCategory?.bannerSubtitle || 'Curated pieces for a timeless holiday home.'}
          </p>
        </div>
      </section>

      {/* Switcher strip + grid */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-[#215A42]">
          <div className="flex items-center gap-4 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className={`text-sm whitespace-nowrap shrink-0 pb-1 border-b transition-colors ${
                  cat.slug === slug
                    ? 'text-[#F2CA68] font-semibold border-[#E0B34E]'
                    : 'text-[#B8C4B8] border-transparent hover:text-[#F2CA68]'
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <select
            aria-label="Sort category products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3.5 py-2 bg-[#113829] border border-[#2B6B50] text-sm text-[#FBF7EE] w-fit cursor-pointer"
          >
            <option value="popular">Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest</option>
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#113829] border border-[#215A42] h-[340px] animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-[#113829] border border-[#215A42] p-14 text-center">
            <p className="font-display text-2xl text-[#F2CA68] mb-2">No items in this department yet</p>
            <Link to="/shop" className="text-sm text-[#F49A93] underline">Browse all products</Link>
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
