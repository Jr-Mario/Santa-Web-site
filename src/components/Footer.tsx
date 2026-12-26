import { Instagram, Mail, MapPin, Phone, Share2, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FairyLightsStrip } from './FairyLightsStrip.tsx';

export function Footer() {
  return (
    <footer className="bg-[#093322] text-[#FFFDF8] mt-20 relative overflow-hidden">
      <div className="festive-ribbon-edge" aria-hidden="true" />
      <FairyLightsStrip variant="footer" className="opacity-95" />
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-14 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand column */}
          <div className="space-y-4">
            <Link to="/" className="font-display text-2xl font-semibold text-[#FFFDF8] block">
              Santa&apos;s Catalogue
            </Link>
            <p className="text-sm text-[#FFFDF8]/75 leading-relaxed max-w-xs">
              Thoughtfully curated Christmas trees, hand-blown ornaments, warm lighting, and heirloom gifts delivered across India.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                aria-label="Instagram"
                className="w-9 h-9 flex items-center justify-center border border-[#FFFDF8]/25 text-[#FFFDF8]/80 hover:border-[#E0B34E] hover:text-[#E0B34E] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="#youtube"
                onClick={(e) => e.preventDefault()}
                aria-label="YouTube"
                className="w-9 h-9 flex items-center justify-center border border-[#FFFDF8]/25 text-[#FFFDF8]/80 hover:border-[#E0B34E] hover:text-[#E0B34E] transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href="#share"
                onClick={(e) => e.preventDefault()}
                aria-label="Share catalogue"
                className="w-9 h-9 flex items-center justify-center border border-[#FFFDF8]/25 text-[#FFFDF8]/80 hover:border-[#E0B34E] hover:text-[#E0B34E] transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Shop links */}
          <div>
            <h3 className="font-display text-base text-[#E0B34E] mb-4">Collections</h3>
            <ul className="space-y-2.5 text-sm text-[#FFFDF8]/80">
              <li><Link to="/category/christmas-trees" className="hover:text-white transition-colors">Christmas Trees</Link></li>
              <li><Link to="/category/ornaments" className="hover:text-white transition-colors">Ornaments</Link></li>
              <li><Link to="/category/christmas-lights" className="hover:text-white transition-colors">Christmas Lights</Link></li>
              <li><Link to="/category/home-decorations" className="hover:text-white transition-colors">Home Decorations</Link></li>
              <li><Link to="/category/santa-collection" className="hover:text-white transition-colors">Santa Collection</Link></li>
              <li><Link to="/category/festive-accessories" className="hover:text-white transition-colors">Festive Accessories</Link></li>
            </ul>
          </div>

          {/* Customer care */}
          <div>
            <h3 className="font-display text-base text-[#E0B34E] mb-4">Customer Care</h3>
            <ul className="space-y-2.5 text-sm text-[#FFFDF8]/80">
              <li><Link to="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
              <li><Link to="/orders" className="hover:text-white transition-colors">My Orders</Link></li>
              <li><Link to="/wishlist" className="hover:text-white transition-colors">Saved Wishlist</Link></li>
              <li><Link to="/offers" className="hover:text-white transition-colors">Festive Offers &amp; Coupons</Link></li>
              <li><Link to="/gifts" className="hover:text-white transition-colors">Christmas Gift Guide</Link></li>
              <li><Link to="/admin/login" className="hover:text-white transition-colors">Admin Portal</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-display text-base text-[#E0B34E] mb-4">Holiday Studio</h3>
            <ul className="space-y-3 text-sm text-[#FFFDF8]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E0B34E] mt-0.5 shrink-0" />
                <span>24 Kala Ghoda Lane, Fort, Mumbai 400001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#E0B34E] shrink-0" />
                <span className="tabular-nums">+91 22 4890 1225</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#E0B34E] shrink-0" />
                <span>care@santascatalogue.in</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#FFFDF8]/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFFDF8]/65">
          <p>&copy; {new Date().getFullYear()} Santa&apos;s Catalogue. All prices listed in INR (inclusive of GST).</p>
          <p>Test Payment Mode · Cash on Delivery Available Across India</p>
        </div>
      </div>
    </footer>
  );
}
