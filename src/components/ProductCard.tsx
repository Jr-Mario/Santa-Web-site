import { useState } from 'react';
import { Check, Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.tsx';
import type { Product } from '../types.ts';
import { formatINR, getDiscountPercent } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted, openQuickView } = useShop();
  const wishlisted = isWishlisted(product.id);
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const displayPrice = product.discountPrice ?? product.price;
  const [addedFlash, setAddedFlash] = useState(false);

  const handleAdd = () => {
    addToCart(product, 1, true);
    setAddedFlash(true);
    window.setTimeout(() => setAddedFlash(false), 1100);
  };

  return (
    <article className="group flex flex-col bg-[#113829] border border-[#215A42] transition-all duration-200 hover:-translate-y-1 hover:border-[#E0B34E] hover:shadow-[0_14px_34px_rgba(23,67,49,0.1)]">
      {/* Image frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D2E21]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ProductImage
            src={product.images[0]}
            alt={product.name}
            focus={product.imageFocus}
            className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />
        </Link>

        {/* Single subtle text tag (no pill badge spam) */}
        {(product.stock === 0 || discountPct) && (
          <span
            className={`absolute top-3 left-3 px-2 py-0.5 text-[11px] font-medium tracking-wide ${
              product.stock === 0
                ? 'bg-[#252525] text-white'
                : 'bg-[#B91C22] text-white'
            }`}
          >
            {product.stock === 0 ? 'Sold out' : `${discountPct}% off`}
          </span>
        )}

        {/* Wishlist + Quick View stacked actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className="flex items-center justify-center w-9 h-9 bg-[#0B2C1F]/92 text-[#FBF7EE] hover:text-[#F49A93] border border-[#215A42] transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${wishlisted ? 'animate-heart-pop' : ''}`}
              fill={wishlisted ? '#B91C22' : 'none'}
              stroke={wishlisted ? '#B91C22' : 'currentColor'}
              strokeWidth={1.75}
            />
          </button>
          <button
            type="button"
            onClick={() => openQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="flex items-center justify-center w-9 h-9 bg-[#0B2C1F]/92 text-[#FBF7EE] hover:text-[#F2CA68] border border-[#215A42] transition-all duration-200 md:opacity-0 md:group-hover:opacity-100 md:translate-y-1 md:group-hover:translate-y-0 cursor-pointer"
          >
            <Eye className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Hover quick-add button on desktop */}
        <div className="hidden md:block absolute inset-x-3 bottom-3 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <button
            type="button"
            disabled={product.stock === 0}
            onClick={handleAdd}
            className={`btn-festive w-full flex items-center justify-center gap-2 py-2.5 text-[#FFFDF8] text-xs font-medium tracking-wide disabled:bg-[#3A4D44] disabled:cursor-not-allowed cursor-pointer transition-colors ${
              addedFlash ? 'bg-[#0F4C33] border border-[#E0B34E]' : 'bg-[#B91C22] hover:bg-[#911318]'
            }`}
          >
            {addedFlash ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added to bag</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{product.stock === 0 ? 'Out of stock' : 'Add to bag'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Clean aligned metadata */}
      <div className="flex flex-col flex-1 p-4 md:p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#B8C4B8] mb-1.5">
          <span className="uppercase tracking-[0.08em] truncate">{product.categoryName}</span>
          <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
            <Star className="w-3 h-3 text-[#B88A2E]" fill="#E0B34E" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-display text-[17px] leading-snug text-[#FBF7EE] group-hover:text-[#F2CA68] transition-colors line-clamp-2 mb-3"
        >
          {product.name}
        </Link>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3 border-t border-[#F4EFE4]">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#F2CA68]">
              {formatINR(displayPrice)}
            </span>
            {product.discountPrice && product.discountPrice < product.price && (
              <span className="text-xs text-[#9BB0A2] line-through">
                {formatINR(product.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock === 0}
            onClick={handleAdd}
            className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B91C22] hover:bg-[#911318] text-[#FFFDF8] text-xs font-medium disabled:bg-[#3A4D44]"
          >
            {addedFlash ? 'Added' : 'Add'}
          </button>
          <span className="hidden md:inline text-[11px] text-[#B8C4B8]">
            {product.stock === 0 ? 'Restocking' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
          </span>
        </div>
      </div>
    </article>
  );
}
