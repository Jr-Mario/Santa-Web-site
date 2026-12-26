import { useEffect, useState, type FormEvent } from 'react';
import { Heart, Menu, Search, ShoppingBag, Snowflake, User, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useShop } from '../context/ShopContext.tsx';

export function Header() {
  const { cartCount, wishlist, openCart, snowEnabled, toggleSnow } = useShop();
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartBump, setCartBump] = useState(false);

  useEffect(() => {
    if (cartCount === 0) return;
    setCartBump(true);
    const id = window.setTimeout(() => setCartBump(false), 360);
    return () => window.clearTimeout(id);
  }, [cartCount]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Shop', to: '/shop' },
    { label: 'Categories', to: '/categories' },
    { label: 'Gifts', to: '/gifts' },
    { label: 'Offers', to: '/offers' },
  ];

  return (
    <div className="sticky top-0 z-40">
      {bannerVisible && (
        <div className="bg-[#B91C22] text-[#FFFDF8] text-[11px] sm:text-xs px-4 h-9 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={toggleSnow}
            aria-label={snowEnabled ? 'Turn off snowfall effect' : 'Turn on snowfall effect'}
            className="hidden sm:inline-flex items-center gap-1.5 text-[#F6D98B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Snowflake className={`w-3.5 h-3.5 ${snowEnabled ? 'opacity-100' : 'opacity-50'}`} />
            <span>{snowEnabled ? 'Snow on' : 'Snow off'}</span>
          </button>
          <p className="truncate text-center flex-1 tracking-wide">
            Complimentary shipping above ₹1,999
            <span className="mx-2 text-[#F6D98B]" aria-hidden="true">·</span>
            Use code <strong className="font-semibold text-[#F6D98B]">FESTIVE15</strong> for 15% off
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSnow}
              aria-label={snowEnabled ? 'Turn off snowfall effect' : 'Turn on snowfall effect'}
              className="sm:hidden p-1 text-[#F6D98B] hover:text-white cursor-pointer"
            >
              <Snowflake className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="p-1 text-[#FFFDF8]/85 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <header className="bg-[#072017]/95 backdrop-blur-sm border-b border-[#E0B34E]/55">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6 lg:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#FBF7EE] hover:text-[#F2CA68] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link
              to="/"
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F2CA68] whitespace-nowrap shrink-0"
            >
              Santa&apos;s Catalogue
            </Link>
          </div>

          {/* Zone 2: Primary navigation links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-[#F2CA68] font-medium border-[#B91C22]'
                      : 'text-[#DDD6C7] border-transparent hover:text-[#F49A93] hover:border-[#E0B34E]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Functional shopper affordances */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              className="flex items-center justify-center w-9 h-9 text-[#FBF7EE] hover:text-[#F2CA68] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <Link
              to={isAdmin ? '/admin' : isAuthenticated ? '/profile' : '/login'}
              aria-label="Account"
              className="flex items-center justify-center w-9 h-9 text-[#FBF7EE] hover:text-[#F2CA68] transition-colors"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </Link>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlist.length})`}
              className="relative flex items-center justify-center w-9 h-9 text-[#FBF7EE] hover:text-[#F49A93] transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.75} />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center bg-[#B91C22] text-white text-[10px] font-semibold tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Shopping bag (${cartCount})`}
              className="relative flex items-center justify-center w-9 h-9 text-[#FBF7EE] hover:text-[#F2CA68] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
              {cartCount > 0 && (
                <span
                  className={`absolute top-1 right-0.5 min-w-[16px] h-4 px-1 flex items-center justify-center bg-[#0F4C33] text-[#FFFDF8] text-[10px] font-semibold tabular-nums ${
                    cartBump ? 'animate-badge-bump' : ''
                  }`}
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Slide-down search bar */}
        {searchOpen && (
          <div className="border-t border-[#215A42] bg-[#113829] px-4 sm:px-6 lg:px-10 py-3">
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex items-center gap-3">
              <Search className="w-4 h-4 text-[#B8C4B8] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search trees, glass baubles, fairy lights, wreaths, gifts..."
                className="flex-1 bg-transparent text-sm text-[#FBF7EE] placeholder:text-[#9BB0A2] focus:outline-none py-1.5"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#0F4C33] text-[#FFFDF8] text-xs font-medium whitespace-nowrap cursor-pointer hover:bg-[#093322]"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-[#B8C4B8] hover:text-[#FBF7EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#215A42] bg-[#0A291D] px-4 py-4 space-y-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2.5 text-sm border-b border-[#1E523C] ${
                    isActive ? 'text-[#F2CA68] font-semibold' : 'text-[#FBF7EE]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="pt-2 flex flex-col gap-1">
              <Link
                to="/track-order"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm text-[#C8D1C6]"
              >
                Track Order
              </Link>
              <Link
                to="/cart"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm text-[#C8D1C6]"
              >
                Shopping Cart ({cartCount})
              </Link>
              <Link
                to={isAuthenticated ? '/profile' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm text-[#C8D1C6]"
              >
                {isAuthenticated ? 'My Account' : 'Sign In / Register'}
              </Link>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
