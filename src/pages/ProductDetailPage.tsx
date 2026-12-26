import { useEffect, useState, type FormEvent } from 'react';
import { Check, Heart, Minus, Package, Plus, ShieldCheck, ShoppingBag, Sparkles, Star, Truck } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';
import type { Product, Review } from '../types.ts';
import { formatDate, formatINR, getDiscountPercent } from '../utils/format.ts';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted, notify } = useShop();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    setActiveImageIdx(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    api.get<{ product: Product; reviews: Review[]; related: Product[] }>(`/products/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!active) return;
        setProduct(res.data.product);
        setReviews(res.data.reviews);
        setRelated(res.data.related);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Product not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const res = await api.post<{ review: Review; product: Product }>(`/products/${product.id}/reviews`, {
        rating: revRating,
        title: revTitle,
        location: revLocation,
        comment: revComment,
      });
      setReviews((prev) => [res.data.review, ...prev]);
      setProduct(res.data.product);
      setRevTitle('');
      setRevLocation('');
      setRevComment('');
      notify('Thank you — your review has been published.');
    } catch (err) {
      notify(extractErrorMessage(err, 'Could not submit review.'), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="aspect-[4/3] bg-[#113829] border border-[#215A42] animate-pulse" />
          <div className="space-y-4">
            <div className="h-4 w-32 bg-[#0E3123]" />
            <div className="h-10 w-3/4 bg-[#0E3123]" />
            <div className="h-6 w-1/3 bg-[#0E3123]" />
            <div className="h-28 w-full bg-[#0E3123]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-24 text-center">
        <h1 className="font-display text-3xl text-[#F2CA68] mb-3">{error || 'Product not found'}</h1>
        <Link to="/shop" className="inline-block px-6 py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium">
          Return to Shop
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const effectivePrice = product.discountPrice ?? product.price;
  const discountPct = getDiscountPercent(product.price, product.discountPrice);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-[#B8C4B8] mb-8 flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-[#F2CA68]">Home</Link>
        <span>/</span>
        <Link to={`/category/${product.category}`} className="hover:text-[#F2CA68]">{product.categoryName}</Link>
        <span>/</span>
        <span className="text-[#FBF7EE] truncate max-w-[260px]">{product.name}</span>
      </nav>

      {/* Main Contiguous PDP Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-start">
        {/* Gallery */}
        <div className="space-y-4 lg:sticky lg:top-28">
          <div className="aspect-[4/3] bg-[#113829] border border-[#215A42] overflow-hidden">
            <ProductImage
              src={product.images[activeImageIdx] || product.images[0]}
              alt={product.name}
              focus={activeImageIdx === 0 ? product.imageFocus : '50% 50%'}
              className="w-full h-full"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-24 aspect-[4/3] shrink-0 overflow-hidden border transition-colors cursor-pointer ${
                    idx === activeImageIdx ? 'border-[#E0B34E] ring-1 ring-[#0F4C33]' : 'border-[#215A42] opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductImage src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="bg-[#113829] border border-[#215A42] p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="text-xs uppercase tracking-[0.14em] text-[#F49A93] font-medium">
                {product.categoryName}
              </p>
              {product.sku && (
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#B8C4B8] tabular-nums">
                  SKU {product.sku}
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68] leading-tight">
              {product.name}
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-[#B8C4B8]">
              <span className="inline-flex items-center gap-1 tabular-nums text-[#FBF7EE] font-medium">
                <Star className="w-3.5 h-3.5 text-[#E0B34E]" fill="#E0B34E" />
                {product.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <a href="#reviews" className="hover:text-[#F2CA68] underline underline-offset-2 tabular-nums">
                {product.reviewCount} reviews
              </a>
              <span aria-hidden="true">·</span>
              <span className={product.stock === 0 ? 'text-[#F49A93] font-medium' : product.stock <= 5 ? 'text-[#F2CA68] font-medium' : 'text-[#C8D1C6]'}>
                {product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : `${product.stock} in stock`}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 pb-5 border-b border-[#1E523C] tabular-nums">
            <span className="text-3xl font-semibold text-[#F2CA68]">{formatINR(effectivePrice)}</span>
            {product.discountPrice && product.discountPrice < product.price && (
              <>
                <span className="text-base text-[#9BB0A2] line-through">{formatINR(product.price)}</span>
                {discountPct && (
                  <span className="text-xs font-medium text-[#F49A93]">Save {discountPct}%</span>
                )}
              </>
            )}
          </div>

          <p className="text-sm text-[#DDD6C7] leading-relaxed">{product.description}</p>

          {product.highlights && product.highlights.length > 0 && (
            <ul className="space-y-2 pt-1 text-sm text-[#EFE8D8]">
              {product.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#E0B34E] shrink-0 mt-0.5" />
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Quantity + Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-xs uppercase tracking-[0.12em] text-[#C8D1C6] font-medium">Quantity</span>
              <div className="inline-flex items-center border border-[#2B6B50] bg-[#0A291D]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center hover:bg-[#0E3123] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  disabled={product.stock === 0 || quantity >= product.stock}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center hover:bg-[#0E3123] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => addToCart(product, quantity, true)}
                className="flex items-center justify-center gap-2 py-3.5 bg-[#E0B34E] text-[#093322] text-sm font-semibold hover:bg-[#F2CA68] disabled:bg-[#3A4D44] disabled:text-[#9BB0A2] transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => {
                  addToCart(product, quantity, false);
                  navigate('/checkout');
                }}
                className="py-3.5 bg-[#B91C22] text-white text-sm font-semibold hover:bg-[#911318] disabled:bg-[#3A4D44] disabled:text-[#9BB0A2] transition-colors cursor-pointer"
              >
                Buy Now
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              className="w-full flex items-center justify-center gap-2 py-3 border border-[#2B6B50] text-sm text-[#FBF7EE] hover:border-[#B91C22] hover:text-[#F49A93] transition-colors cursor-pointer"
            >
              <Heart className="w-4 h-4" fill={wishlisted ? '#B91C22' : 'none'} stroke={wishlisted ? '#B91C22' : 'currentColor'} />
              <span>{wishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
            </button>
          </div>

          {/* Delivery notes */}
          <div className="pt-5 border-t border-[#1E523C] space-y-2.5 text-xs text-[#C8D1C6]">
            <p className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#F2CA68] shrink-0" />
              <span>Complimentary standard shipping across India on orders above ₹1,999.</span>
            </p>
            <p className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#F2CA68] shrink-0" />
              <span>Carefully boxed in protective holiday packaging. Cash on Delivery supported.</span>
            </p>
          </div>

          {/* Box Contents & Care */}
          {(product.inTheBox || product.careNote) && (
            <div className="pt-5 border-t border-[#1E523C] space-y-3 text-xs text-[#DDD6C7]">
              {product.inTheBox && (
                <div className="flex items-start gap-2.5">
                  <Package className="w-4 h-4 text-[#F2CA68] shrink-0 mt-0.5" />
                  <p>
                    <span className="text-[#FBF7EE] font-medium">In the box: </span>
                    {product.inTheBox}
                  </p>
                </div>
              )}
              {product.careNote && (
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#F2CA68] shrink-0 mt-0.5" />
                  <p>
                    <span className="text-[#FBF7EE] font-medium">Care &amp; storage: </span>
                    {product.careNote}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Specifications */}
          {product.specifications.length > 0 && (
            <div className="pt-6 border-t border-[#1E523C]">
              <h2 className="font-display text-xl text-[#F2CA68] mb-4">Specifications</h2>
              <dl className="divide-y divide-[#1E523C] text-sm">
                {product.specifications.map((spec) => (
                  <div key={spec.label} className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#B8C4B8]">{spec.label}</dt>
                    <dd className="text-[#FBF7EE] font-medium text-right">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section id="reviews" className="mt-20 pt-12 border-t border-[#215A42]">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12 items-start">
          <div>
            <h2 className="font-display text-3xl text-[#F2CA68] mb-2">Customer Reviews</h2>
            <p className="text-sm text-[#B8C4B8] mb-8">
              {reviews.length > 0
                ? 'Entries labelled “Sample” represent preview feedback until verified customer reviews accumulate.'
                : 'No reviews yet. Be the first to share your thoughts on this piece.'}
            </p>

            <div className="space-y-6">
              {reviews.map((rev) => (
                <article key={rev.id} className="pb-6 border-b border-[#215A42]">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5 text-[#B88A2E]"
                          fill={i < rev.rating ? '#E0B34E' : 'none'}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#9BB0A2]">
                      {formatDate(rev.createdAt)} {rev.isSample ? '· Sample' : ''}
                    </span>
                  </div>
                  <h3 className="font-display text-lg text-[#FBF7EE] mb-1">{rev.title}</h3>
                  <p className="text-sm text-[#DDD6C7] leading-relaxed mb-2">{rev.comment}</p>
                  <p className="text-xs text-[#B8C4B8]">
                    {rev.userName} <span aria-hidden="true">·</span> {rev.location}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div className="bg-[#113829] border border-[#215A42] p-6">
            <h3 className="font-display text-xl text-[#F2CA68] mb-2">Write a Review</h3>
            {!isAuthenticated ? (
              <div className="text-sm text-[#C8D1C6] space-y-4">
                <p>Please sign in to post a review for {product.name}.</p>
                <Link
                  to="/login"
                  className="inline-block px-5 py-2.5 bg-[#0F4C33] text-[#FFFDF8] text-xs font-medium"
                >
                  Sign In to Review
                </Link>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRevRating(n)}
                        className="p-1 cursor-pointer"
                        aria-label={`Rate ${n} stars`}
                      >
                        <Star className="w-5 h-5 text-[#B88A2E]" fill={n <= revRating ? '#E0B34E' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Review headline"
                  className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
                />
                <input
                  type="text"
                  value={revLocation}
                  onChange={(e) => setRevLocation(e.target.value)}
                  placeholder="City (optional)"
                  className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
                />
                <textarea
                  required
                  rows={4}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share how this piece looks in your home..."
                  className="w-full px-3.5 py-2.5 bg-[#0A291D] text-[#FBF7EE] placeholder:text-[#9BB0A2] border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-3 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] disabled:opacity-60 cursor-pointer"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-3xl text-[#F2CA68] mb-8">You May Also Love</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
