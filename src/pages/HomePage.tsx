import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowRight, Check, Copy, Gift, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FairyLightsStrip } from '../components/FairyLightsStrip.tsx';
import { FestiveDivider } from '../components/FestiveDivider.tsx';
import { FestiveLookBuilder } from '../components/FestiveLookBuilder.tsx';
import { HolidayCountdown } from '../components/HolidayCountdown.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';
import type { Coupon, Product } from '../types.ts';

const HERO_IMAGE = '/src/assets/images/hero_christmas_living_1798204101729.jpg';
const GIFTS_IMAGE = '/src/assets/images/category_gifts_santa_1798204108022.jpg';

const HERO_SPOTLIGHTS = [
  {
    id: 'trees',
    label: 'Trees',
    title: 'Royal Nordmann Fir',
    subtitle: 'Full-bodied 7 ft heirloom silhouettes',
    image: '/src/assets/images/category_christmas_tree_1798204104843.jpg',
    to: '/category/christmas-trees',
  },
  {
    id: 'ornaments',
    label: 'Ornaments',
    title: 'Fluted Glass Baubles',
    subtitle: 'Hand-finished with velvet ribbons',
    image: '/src/assets/images/category_ornaments_1798204106172.jpg',
    to: '/category/ornaments',
  },
  {
    id: 'lights',
    label: 'Lighting',
    title: 'Champagne Micro-LEDs',
    subtitle: 'Warm copper glow for mantels & trees',
    image: '/src/assets/images/category_lights_1798204106991.jpg',
    to: '/category/christmas-lights',
  },
];

const SPARK_VECTORS = [
  { dx: '-42px', dy: '-34px' },
  { dx: '40px', dy: '-36px' },
  { dx: '-56px', dy: '6px' },
  { dx: '56px', dy: '4px' },
  { dx: '-28px', dy: '38px' },
  { dx: '30px', dy: '36px' },
  { dx: '0px', dy: '-48px' },
  { dx: '12px', dy: '44px' },
];

const SAMPLE_REVIEWS = [
  {
    id: 'sr-1',
    name: 'Ananya Deshmukh',
    city: 'Mumbai',
    product: 'Royal Nordmann Fir Tree (7 ft)',
    quote: 'Assembly took twelve minutes straight out of the box. The molded outer tips look indistinguishable from a fresh Nordmann fir under warm lights.',
  },
  {
    id: 'sr-2',
    name: 'Rohan Malhotra',
    city: 'New Delhi',
    product: 'Heirloom Fluted Glass Bauble Set',
    quote: 'Every fluted bauble arrived safely nestled inside the linen compartment box. The velvet ribbons immediately elevated our living room tree.',
  },
  {
    id: 'sr-3',
    name: 'Meera Nair',
    city: 'Bengaluru',
    product: 'Cedar Wreath with Velvet Bow',
    quote: 'The deep crimson velvet bow hangs gracefully and the cedar fullness feels balanced and enduring without looking glossy or artificial.',
  },
];

export function HomePage() {
  const { categories, notify } = useShop();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Interactive hero spotlight
  const [activeSpotlightId, setActiveSpotlightId] = useState(HERO_SPOTLIGHTS[0].id);

  // Interactive category filter inside Best Sellers
  const [activeProductTab, setActiveProductTab] = useState<string>('featured');

  // Interactive wax-sealed coupon unwrap
  const [unwrappedIds, setUnwrappedIds] = useState<string[]>([]);
  const [sparkingId, setSparkingId] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [submittingNl, setSubmittingNl] = useState(false);
  const [nlMessage, setNlMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ products: Product[] }>('/products?sort=popular'),
      api.get<{ coupons: Coupon[] }>('/coupons/active'),
    ])
      .then(([prodRes, couponRes]) => {
        if (!active) return;
        setAllProducts(prodRes.data.products);
        setCoupons(couponRes.data.coupons.slice(0, 3));
      })
      .catch(() => {
        // Keep clean empty fallback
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
    notify(`Coupon code ${code} copied.`);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleUnwrap = (couponId: string) => {
    if (!unwrappedIds.includes(couponId)) {
      setUnwrappedIds((prev) => [...prev, couponId]);
      setSparkingId(couponId);
      window.setTimeout(() => setSparkingId((cur) => (cur === couponId ? null : cur)), 750);
    }
  };

  const handleRevealAllCoupons = () => {
    setUnwrappedIds(coupons.map((c) => c.id));
  };

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingNl(true);
    setNlMessage(null);
    try {
      const res = await api.post<{ message: string }>('/newsletter', { email });
      setNlMessage(res.data.message);
      setEmail('');
    } catch (err) {
      setNlMessage(extractErrorMessage(err, 'Please enter a valid email address.'));
    } finally {
      setSubmittingNl(false);
    }
  };

  const activeSpotlight =
    HERO_SPOTLIGHTS.find((s) => s.id === activeSpotlightId) || HERO_SPOTLIGHTS[0];

  const featuredCategories = categories.filter((c) => c.featured).slice(0, 6);

  const productTabs = useMemo(() => {
    const names = Array.from(new Set(allProducts.map((p) => p.categoryName))).slice(0, 5);
    return [{ key: 'featured', label: 'Best Sellers' }, ...names.map((n) => ({ key: n, label: n }))];
  }, [allProducts]);

  const displayedProducts = useMemo(() => {
    if (activeProductTab === 'featured') {
      const best = allProducts.filter((p) => p.bestSeller);
      return (best.length >= 4 ? best : allProducts).slice(0, 8);
    }
    return allProducts.filter((p) => p.categoryName === activeProductTab).slice(0, 8);
  }, [allProducts, activeProductTab]);

  return (
    <div>
      {/* 1. Editorial Hero with Countdown, Fairy Lights & Interactive Spotlight */}
      <section className="relative w-full min-h-[560px] sm:min-h-[620px] lg:min-h-[670px] overflow-hidden bg-[#0F4C33] flex flex-col justify-between">
        <img
          src={HERO_IMAGE}
          alt="Sunlit living room dressed with a Nordmann fir Christmas tree, warm fairy lights, and cedar mantel garland"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right lg:object-center animate-hero-zoom"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#093322]/92 via-[#093322]/62 to-[#B91C22]/22"
          aria-hidden="true"
        />

        <div className="relative flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
          <div className="max-w-xl text-[#FFFDF8] space-y-5">
            <HolidayCountdown />
            <p className="text-xs tracking-[0.22em] uppercase text-[#E0B34E] font-medium pt-1">
              Holiday Collection 2026
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[60px] leading-[1.06] font-medium tracking-tight">
              Make This Christmas Magical.
            </h1>
            <p className="text-sm sm:text-base text-[#FFFDF8]/88 leading-relaxed max-w-md font-light">
              Heirloom glass ornaments, lifelike Nordmann fir trees, warm champagne lighting, and linen-wrapped gifts crafted for enduring winter traditions.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/shop"
                className="btn-festive inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#B91C22] text-white text-sm font-medium tracking-wide hover:bg-[#911318] transition-colors"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/gifts"
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#FFFDF8]/60 text-[#FFFDF8] text-sm font-medium hover:bg-[#113829]/10 transition-colors"
              >
                <span>Explore Gifts</span>
              </Link>
            </div>
          </div>

          {/* Interactive Hero Spotlight Card */}
          <div className="hidden lg:flex flex-col w-[300px] bg-[#10261D]/82 backdrop-blur-md border border-[#E0B34E]/35 p-4 text-[#FFFDF8] shrink-0">
            <div className="flex items-center justify-between gap-1 mb-3 border-b border-[#FFFDF8]/15 pb-2.5">
              {HERO_SPOTLIGHTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSpotlightId(s.id)}
                  className={`flex-1 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    s.id === activeSpotlightId
                      ? 'text-[#10261D] bg-[#E0B34E]'
                      : 'text-[#FFFDF8]/75 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <Link
              key={activeSpotlight.id}
              to={activeSpotlight.to}
              className="group block animate-unwrap"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#0F4C33] mb-3">
                <ProductImage
                  src={activeSpotlight.image}
                  alt={activeSpotlight.title}
                  className="w-full h-full transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="font-display text-lg text-white leading-snug">
                {activeSpotlight.title}
              </p>
              <p className="text-xs text-[#FFFDF8]/75 mt-0.5 mb-3">
                {activeSpotlight.subtitle}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E0B34E] group-hover:text-white transition-colors">
                <span>Browse {activeSpotlight.label.toLowerCase()}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </div>

        {/* Glowing warm fairy lights strung along the hero base */}
        <div className="relative z-10 -mb-px">
          <FairyLightsStrip variant="hero" />
        </div>
      </section>

      {/* 2. Featured Categories */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-16 lg:pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">Shop by Department</p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#F2CA68]">Featured Categories</h2>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F2CA68] border-b border-[#E0B34E] pb-0.5 hover:text-[#F49A93] w-fit"
          >
            <span>View all departments</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group relative aspect-[4/3] overflow-hidden bg-[#0E3123] border border-transparent hover:border-[#E0B34E] transition-colors block"
            >
              <ProductImage
                src={cat.image}
                alt={cat.name}
                className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.06]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 text-[#FFFDF8]">
                <h3 className="font-display text-2xl leading-tight mb-1">{cat.name}</h3>
                <p className="text-xs text-[#FFFDF8]/85 inline-flex items-center gap-1.5">
                  <span>{cat.productCount ?? 0} curated pieces</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#E0B34E] group-hover:translate-x-1 transition-transform">
                    Explore
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <FestiveDivider label="Seasonal Favourites" />

      {/* 3. Best-Selling Products with Interactive Category Tabs */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl text-[#F2CA68]">
              {activeProductTab === 'featured' ? 'Best-Selling Pieces' : activeProductTab}
            </h2>
          </div>
          <Link
            to="/shop?sort=popular"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F2CA68] border-b border-[#E0B34E] pb-0.5 hover:text-[#F49A93] w-fit"
          >
            <span>Browse full catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Interactive segmented filter bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-7 border-b border-[#215A42]">
          {productTabs.map((tab) => {
            const active = activeProductTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveProductTab(tab.key)}
                className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#B91C22] text-[#FFFDF8] border border-[#E0B34E]/60'
                    : 'bg-[#113829] text-[#DDD6C7] border border-[#215A42] hover:border-[#E0B34E] hover:text-[#F2CA68]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-[#113829] border border-[#215A42] h-[340px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div key={activeProductTab} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-unwrap">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Interactive Tree Decorating Studio */}
      <FestiveLookBuilder products={allProducts} />

      <FestiveDivider label="Curated Gifting" />

      {/* 5. Christmas Gift Collection Editorial Split */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 bg-[#113829] border border-[#215A42] items-stretch">
          <div className="relative min-h-[340px] lg:min-h-[480px] overflow-hidden bg-[#0D2E21]">
            <ProductImage
              src={GIFTS_IMAGE}
              alt="Linen-wrapped Christmas gift boxes with wax seals and porcelain Father Christmas figurine"
              className="w-full h-full lg:absolute lg:inset-0"
            />
          </div>
          <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-3">
              Wrapped With Care
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#F2CA68] leading-tight mb-4">
              The Christmas Gift Collection
            </h2>
            <p className="text-sm sm:text-base text-[#C8D1C6] leading-relaxed mb-8 max-w-md">
              From wax-sealed stocking stuffers under ₹500 to fireside luxury hampers dressed in deep forest paper and crimson satin.
            </p>

            <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-8 text-sm">
              {[
                { label: 'Gifts for Him', to: '/gifts?filter=him' },
                { label: 'Gifts for Her', to: '/gifts?filter=her' },
                { label: 'Gifts for Kids', to: '/gifts?filter=kids' },
                { label: 'Under ₹500', to: '/gifts?filter=under-500' },
                { label: 'Under ₹1,000', to: '/gifts?filter=under-1000' },
                { label: 'Premium Hampers', to: '/gifts?filter=premium' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center justify-between py-2.5 border-b border-[#215A42] text-[#FBF7EE] hover:text-[#F2CA68] hover:border-[#E0B34E] transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9BB0A2] transition-transform group-hover:translate-x-1 group-hover:text-[#F49A93]" />
                </Link>
              ))}
            </div>

            <Link
              to="/gifts"
              className="btn-festive inline-flex items-center gap-2 px-7 py-3.5 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] transition-colors w-fit"
            >
              <span>Explore Gift Guide</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Interactive Unwrap-to-Reveal Festive Offers Banner */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-20">
        <div className="festive-ribbon-edge" aria-hidden="true" />
        <div className="holiday-velvet-bg text-[#FFFDF8] px-6 py-12 sm:px-12 sm:py-14 border-x border-b border-[#1A6947]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-lg">
              <p className="text-xs uppercase tracking-[0.18em] text-[#E0B34E] font-medium mb-2">
                Holiday Gift Envelopes
              </p>
              <h2 className="font-display text-3xl sm:text-4xl leading-tight mb-3">
                Unwrap Seasonal Savings
              </h2>
              <p className="text-sm text-[#FFFDF8]/80 leading-relaxed mb-4">
                Click any wax-sealed envelope to reveal a festive coupon code, then copy and apply it in your bag.
              </p>
              {coupons.length > 0 && unwrappedIds.length < coupons.length && (
                <button
                  type="button"
                  onClick={handleRevealAllCoupons}
                  className="text-xs font-medium text-[#E0B34E] border-b border-[#E0B34E]/60 pb-0.5 hover:text-white cursor-pointer"
                >
                  Reveal all offers
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 max-w-2xl">
              {coupons.map((c, idx) => {
                const revealed = unwrappedIds.includes(c.id);
                const sparking = sparkingId === c.id;
                return (
                  <div
                    key={c.id}
                    className={`relative min-h-[146px] p-4 flex flex-col justify-between transition-all duration-200 ${
                      revealed
                        ? 'bg-[#093322] border border-[#E0B34E]/60 animate-unwrap'
                        : 'bg-[#B91C22]/90 border border-[#E0B34E]/50 hover:border-[#E0B34E] hover:-translate-y-0.5 cursor-pointer'
                    }`}
                  >
                    {/* Gold spark burst on unwrap */}
                    {sparking && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible" aria-hidden="true">
                        {SPARK_VECTORS.map((vec, i) => (
                          <span
                            key={i}
                            className="gold-spark absolute w-2 h-2 bg-[#E0B34E] rotate-45"
                            style={{ '--dx': vec.dx, '--dy': vec.dy } as CSSProperties}
                          />
                        ))}
                      </div>
                    )}

                    {revealed ? (
                      <>
                        <div>
                          <p className="font-mono text-base font-semibold text-[#E0B34E] tracking-wider">{c.code}</p>
                          <p className="text-xs text-[#FFFDF8]/85 mt-1.5 leading-relaxed">
                            {c.discountType === 'percent' ? `${c.discountValue}% off` : `₹${c.discountValue} off`} orders above ₹{c.minOrderValue.toLocaleString('en-IN')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(c.code)}
                          className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#FFFDF8] hover:text-[#E0B34E] cursor-pointer w-fit"
                        >
                          {copiedCode === c.code ? <Check className="w-3.5 h-3.5 text-[#E0B34E]" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCode === c.code ? 'Copied!' : 'Copy code'}</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUnwrap(c.id)}
                        className="w-full h-full flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer py-2"
                        aria-label={`Unwrap festive offer ${idx + 1}`}
                      >
                        <span className="w-10 h-10 flex items-center justify-center border border-[#E0B34E] bg-[#911318] text-[#E0B34E]">
                          <Gift className="w-5 h-5" />
                        </span>
                        <div>
                          <p className="font-display text-sm text-white">Envelope #{idx + 1}</p>
                          <p className="text-[11px] text-[#FFFDF8]/85 mt-0.5">Tap to unwrap</p>
                        </div>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#FFFDF8]/15 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#FFFDF8]/75">
              Complimentary gift message card included on every December order.
            </p>
            <Link
              to="/offers"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E0B34E] hover:text-white"
            >
              <span>View all festive offers</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Clearly Labelled Sample Reviews */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#B8C4B8] font-medium mb-2">
              Sample Customer Reviews
            </p>
            <h2 className="font-display text-3xl text-[#F2CA68]">Notes From Festive Homes</h2>
          </div>
          <p className="text-xs text-[#B8C4B8]">
            Sample preview quotes displayed until live verified reviews are posted.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {SAMPLE_REVIEWS.map((rev) => (
            <article key={rev.id} className="pt-6 border-t border-[#2B6B50] flex flex-col">
              <div className="flex items-center gap-1 mb-3" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 text-[#B88A2E]" fill="#E0B34E" />
                ))}
              </div>
              <p className="text-sm text-[#EDE6D6] leading-relaxed mb-5 flex-1">
                &ldquo;{rev.quote}&rdquo;
              </p>
              <div className="text-xs text-[#B8C4B8]">
                <p className="font-medium text-[#FBF7EE]">{rev.name} <span className="text-[#9BB0A2] font-normal">· {rev.city}</span></p>
                <p className="mt-0.5">{rev.product} · Sample</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 8. Newsletter Subscription */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-20">
        <div className="bg-[#4A1014] border border-[#8D2A2F] overflow-hidden text-center">
          <div className="festive-ribbon-edge" aria-hidden="true" />
          <div className="px-6 py-12 sm:px-12">
          <p className="text-xs uppercase tracking-[0.18em] text-[#F49A93] font-medium mb-2">
            Seasonal Letters
          </p>
          <h2 className="font-display text-3xl text-[#F2CA68] mb-3">
            Receive Our Holiday Catalogue &amp; Early Access
          </h2>
          <p className="text-sm text-[#C8D1C6] max-w-md mx-auto mb-7">
            Seasonal styling notes, limited-run ornament releases, and subscriber-only winter offers.
          </p>
          <form onSubmit={handleNewsletter} className="max-w-md mx-auto flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 px-4 py-3 bg-[#113829] border border-[#2B6B50] text-sm text-[#FBF7EE] placeholder:text-[#9BB0A2] focus:outline-none focus:border-[#E0B34E]"
            />
            <button
              type="submit"
              disabled={submittingNl}
              className="btn-festive px-6 py-3 bg-[#E0B34E] text-[#093322] text-sm font-semibold hover:bg-[#F0CE7D] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {submittingNl ? 'Saving...' : 'Subscribe'}
            </button>
          </form>
          {nlMessage && (
            <p className="mt-4 text-sm text-[#F2CA68] font-medium" role="status">
              {nlMessage}
            </p>
          )}
          </div>
        </div>
      </section>
    </div>
  );
}
