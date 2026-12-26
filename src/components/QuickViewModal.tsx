import { useEffect, useState } from 'react';
import { ArrowRight, Check, Heart, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.tsx';
import { formatINR, getDiscountPercent } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

export function QuickViewModal() {
  const {
    quickViewProduct,
    closeQuickView,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useShop();

  const [qty, setQty] = useState(1);
  const [selectedImg, setSelectedImg] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setQty(1);
    setSelectedImg(0);
    setJustAdded(false);
  }, [quickViewProduct?.id]);

  useEffect(() => {
    if (!quickViewProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickView();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickViewProduct, closeQuickView]);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const wishlisted = isWishlisted(product.id);
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const displayPrice = product.discountPrice ?? product.price;
  const images = product.images?.length ? product.images : [''];

  const handleAdd = () => {
    addToCart(product, qty, true);
    setJustAdded(true);
    window.setTimeout(() => {
      setJustAdded(false);
      closeQuickView();
    }, 520);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
    >
      <div
        className="fixed inset-0 bg-[#10261D]/60 backdrop-blur-[2px]"
        onClick={closeQuickView}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-3xl bg-[#0A291D] border border-[#215A42] shadow-2xl grid grid-cols-1 md:grid-cols-2 overflow-hidden max-h-[90vh] animate-unwrap">
        <button
          type="button"
          onClick={closeQuickView}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-20 w-9 h-9 flex items-center justify-center bg-[#0B2C1F]/92 border border-[#215A42] text-[#FBF7EE] hover:text-[#F49A93] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Image side */}
        <div className="bg-[#0D2E21] flex flex-col">
          <div className="relative aspect-[4/3] md:aspect-auto md:flex-1 min-h-[240px] overflow-hidden">
            <ProductImage
              src={images[selectedImg]}
              alt={product.name}
              focus={selectedImg === 0 ? product.imageFocus : '50% 50%'}
              className="w-full h-full"
            />
            {discountPct && (
              <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#B91C22] text-white text-[11px] font-medium tracking-wide">
                {discountPct}% off
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 p-3 bg-[#0E3123] border-t border-[#215A42] overflow-x-auto">
              {images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImg(i)}
                  className={`w-14 h-12 shrink-0 overflow-hidden border transition-colors cursor-pointer ${
                    i === selectedImg ? 'border-[#E0B34E]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details side */}
        <div className="p-6 sm:p-8 flex flex-col overflow-y-auto">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#B8C4B8] mb-2">
            <span className="uppercase tracking-[0.12em] text-[#F49A93] font-medium">{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="w-3 h-3 text-[#E0B34E]" fill="#E0B34E" />
              {product.rating.toFixed(1)}
            </span>
            {product.sku && (
              <>
                <span aria-hidden="true">·</span>
                <span className="uppercase tracking-[0.08em] tabular-nums">{product.sku}</span>
              </>
            )}
          </div>

          <h2 className="font-display text-2xl text-[#F2CA68] leading-snug mb-3 pr-6">
            {product.name}
          </h2>

          <div className="flex items-baseline gap-2.5 mb-4 tabular-nums">
            <span className="text-xl font-semibold text-[#F2CA68]">{formatINR(displayPrice)}</span>
            {product.discountPrice && product.discountPrice < product.price && (
              <span className="text-sm text-[#9BB0A2] line-through">{formatINR(product.price)}</span>
            )}
          </div>

          <p className="text-sm text-[#DDD6C7] leading-relaxed mb-4 line-clamp-3">
            {product.description}
          </p>

          {product.highlights && product.highlights.length > 0 && (
            <ul className="space-y-1.5 mb-4 text-xs text-[#EFE8D8]">
              {product.highlights.slice(0, 3).map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#E0B34E] shrink-0 mt-0.5" />
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs text-[#B8C4B8] mb-5">
            {product.stock === 0
              ? 'Currently sold out — restocking soon.'
              : product.stock <= 5
                ? `Only ${product.stock} left in holiday stock.`
                : 'In stock · Ships in protective festive packaging.'}
          </p>

          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center border border-[#2B6B50] bg-[#113829]">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-11 flex items-center justify-center text-[#FBF7EE] hover:bg-[#0D2E21] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium tabular-nums">{qty}</span>
              <button
                type="button"
                disabled={qty >= product.stock}
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-11 flex items-center justify-center text-[#FBF7EE] hover:bg-[#0D2E21] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock === 0}
              onClick={handleAdd}
              className="btn-festive flex-1 h-11 px-4 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#911318] disabled:bg-[#3A4D44] disabled:cursor-not-allowed cursor-pointer"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4 text-[#E0B34E]" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>{product.stock === 0 ? 'Out of Stock' : 'Add to Bag'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className="w-11 h-11 shrink-0 flex items-center justify-center border border-[#2B6B50] bg-[#113829] hover:border-[#B91C22] cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${wishlisted ? 'animate-heart-pop' : ''}`}
                fill={wishlisted ? '#B91C22' : 'none'}
                stroke={wishlisted ? '#B91C22' : '#FBF7EE'}
              />
            </button>
          </div>

          <Link
            to={`/product/${product.slug}`}
            onClick={closeQuickView}
            className="mt-auto pt-4 border-t border-[#215A42] inline-flex items-center gap-1.5 text-sm font-medium text-[#F2CA68] hover:text-[#F49A93] w-fit"
          >
            <span>View full product details &amp; specifications</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
