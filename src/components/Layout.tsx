import { Outlet } from 'react-router-dom';
import { CartDrawer } from './CartDrawer.tsx';
import { Footer } from './Footer.tsx';
import { Header } from './Header.tsx';
import { QuickViewModal } from './QuickViewModal.tsx';
import { Snowfall } from './Snowfall.tsx';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0A291D] text-[#FBF7EE] relative">
      <Snowfall />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}
