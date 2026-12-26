import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductImage } from '../components/ProductImage.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { formatINR } from '../utils/format.ts';

export function WishlistPage() {
  const { wishlist, removeFromWishlist, addToCart } = useShop();

  if (wishlist.length === 0) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-24 text-center">
        <Heart className="w-12 h-12 mx-auto text-[#F49A93]/30 mb-4" strokeWidth={1.25} />
        <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68] mb-3">Your wishlist is empty</h1>
        <p className="text-sm text-[#B8C4B8] max-w-md mx-auto mb-8">
          Save your favourite trees, baubles, and holiday gift ideas here while you plan your festive home.
        </p>
        <Link
          to="/shop"
          className="inline-block px-7 py-3.5 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318]"
        >
          Discover the Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <div className="flex items-end justify-between pb-6 mb-8 border-b border-[#215A42]">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-1">Saved Pieces</p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68]">Your Wishlist</h1>
        </div>
        <span className="text-sm text-[#B8C4B8] tabular-nums">{wishlist.length} saved</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {wishlist.map((product) => (
          <div key={product.id} className="bg-[#113829] border border-[#215A42] flex flex-col">
            <Link to={`/product/${product.slug}`} className="aspect-[4/3] bg-[#0D2E21] overflow-hidden block">
              <ProductImage src={product.images[0]} alt={product.name} focus={product.imageFocus} className="w-full h-full" />
            </Link>
            <div className="p-4 flex flex-col flex-1">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#B8C4B8] mb-1">{product.categoryName}</p>
              <Link to={`/product/${product.slug}`} className="font-display text-base text-[#FBF7EE] hover:text-[#F2CA68] mb-3 line-clamp-2">
                {product.name}
              </Link>
              <p className="text-sm font-semibold text-[#F2CA68] tabular-nums mb-4">
                {formatINR(product.discountPrice ?? product.price)}
              </p>
              <div className="mt-auto flex gap-2">
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={() => {
                    addToCart(product, 1, true);
                    removeFromWishlist(product.id);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-[#B91C22] text-[#FFFDF8] text-xs font-medium hover:bg-[#911318] disabled:bg-[#9E9B93] cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Move to Cart</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeFromWishlist(product.id)}
                  aria-label={`Remove ${product.name}`}
                  className="w-10 flex items-center justify-center border border-[#2B6B50] text-[#B8C4B8] hover:text-[#F49A93] hover:border-[#B91C22] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
