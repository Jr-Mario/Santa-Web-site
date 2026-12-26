import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AdminAnalyticsPage, AdminLayout, AdminOverviewPage } from './admin/AdminDashboard.tsx';
import { AdminLoginPage } from './admin/AdminLoginPage.tsx';
import { AdminCouponsPage, AdminCustomersPage, AdminOrdersPage } from './admin/AdminOperations.tsx';
import { AdminCategoriesPage, AdminInventoryPage, AdminProductsPage } from './admin/AdminProducts.tsx';
import { Layout } from './components/Layout.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ShopProvider } from './context/ShopContext.tsx';
import { ForgotPasswordPage, LoginPage, ProfilePage, RegisterPage, ResetPasswordPage } from './pages/AuthPages.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { GiftsPage } from './pages/GiftsPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { OffersPage } from './pages/OffersPage.tsx';
import { MyOrdersPage, OrderConfirmationPage, OrderDetailPage, TrackOrderPage } from './pages/OrdersPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { WishlistPage } from './pages/WishlistPage.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
      <p className="text-xs uppercase tracking-[0.2em] text-[#B91C22] font-medium">Page Not Found</p>
      <h1 className="font-display text-4xl text-[#0F4C33]">Lost in the snow?</h1>
      <p className="text-sm text-[#6B665B]">The page you were looking for could not be found in our holiday catalogue.</p>
      <Link to="/" className="inline-block mt-2 px-7 py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium">
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ShopProvider>
          <ScrollToTop />
          <Routes>
            {/* Admin Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="inventory" element={<AdminInventoryPage />} />
              <Route path="coupons" element={<AdminCouponsPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
            </Route>

            {/* Customer Storefront Routes */}
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/category/:slug" element={<CategoriesPage />} />
              <Route path="/product/:id" element={<ProductDetailPage />} />
              <Route path="/gifts" element={<GiftsPage />} />
              <Route path="/offers" element={<OffersPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/orders" element={<MyOrdersPage />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
              <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="/order-placed/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ShopProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
