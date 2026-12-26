import { useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingCart,
  Store,
  Tag,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ProductImage } from '../components/ProductImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import type { Order, Product } from '../types.ts';
import { formatDate, formatINR } from '../utils/format.ts';

interface AnalyticsData {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
  };
  recentOrders: Order[];
  bestSellers: { productId: string; name: string; image: string; units: number; revenue: number }[];
  lowStock: Product[];
  statusOverview: { status: string; count: number }[];
  categoryRevenue: { category: string; revenue: number }[];
  salesTrend: { date: string; revenue: number; orders: number }[];
}

const ADMIN_LINKS = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: Package },
  { label: 'Categories', to: '/admin/categories', icon: FolderKanban },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingCart },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Coupons', to: '/admin/coupons', icon: Tag },
  { label: 'Sales Analytics', to: '/admin/analytics', icon: BarChart3 },
];

export function AdminLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0F4C33] text-[#FFFDF8]">
      <div className="px-6 py-5 border-b border-[#1A6947] flex items-center justify-between">
        <div>
          <p className="font-display text-xl text-white">Santa&apos;s Catalogue</p>
          <p className="text-[11px] text-[#E0B34E] tracking-wide">Admin Console</p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1 text-[#FFFDF8]/80"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {ADMIN_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#093322] text-[#E0B34E] font-medium'
                    : 'text-[#FFFDF8]/80 hover:bg-[#1A6947]/50 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#1A6947] space-y-2 text-xs">
        <p className="px-2 text-[#FFFDF8]/70 truncate">{user?.email}</p>
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 text-[#FFFDF8]/85 hover:text-white hover:bg-[#1A6947]/50"
        >
          <Store className="w-4 h-4" />
          <span>View Storefront</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/admin/login');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-[#FFFDF8]/85 hover:text-[#E0B34E] hover:bg-[#1A6947]/50 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FFFDF8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-64 h-full">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-14 px-4 bg-[#0F4C33] text-[#FFFDF8] flex items-center justify-between sticky top-0 z-30">
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open menu">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display text-lg">Admin Console</span>
          <Link to="/" className="text-xs text-[#E0B34E]">Store</Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-[1280px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function AdminOverviewPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<AnalyticsData>('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="h-64 bg-white border border-[#E6E1D3] animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Overview</p>
        <h1 className="font-display text-3xl text-[#0F4C33]">Store Dashboard</h1>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Revenue', value: formatINR(data.metrics.totalRevenue) },
          { label: 'Total Orders', value: data.metrics.totalOrders },
          { label: 'Customers', value: data.metrics.totalCustomers },
          { label: 'Products', value: data.metrics.totalProducts },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-[#E6E1D3] p-5">
            <p className="text-xs uppercase tracking-wider text-[#6B665B]">{kpi.label}</p>
            <p className="font-display text-2xl sm:text-3xl text-[#0F4C33] mt-2 tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Sales Chart & Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6">
        <section className="bg-white border border-[#E6E1D3] p-6">
          <h2 className="font-display text-xl text-[#0F4C33] mb-4">Sales Trend (INR)</h2>
          <div className="h-64 min-w-0">
            {data.salesTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#6B665B]">
                No sales data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data.salesTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEBE0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B665B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B665B' }} />
                  <Tooltip formatter={(val) => formatINR(Number(val))} />
                  <Bar dataKey="revenue" fill="#0F4C33" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="bg-white border border-[#E6E1D3] p-6">
          <h2 className="font-display text-xl text-[#0F4C33] mb-4">Order Status Overview</h2>
          <div className="space-y-3">
            {data.statusOverview.map((s) => (
              <div key={s.status} className="flex items-center justify-between py-2 border-b border-[#F5F2EA] text-sm">
                <span className="text-[#4F4B43]">{s.status}</span>
                <span className="font-semibold text-[#0F4C33] tabular-nums">{s.count}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6">
        <section className="bg-white border border-[#E6E1D3] p-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl text-[#0F4C33]">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-[#B91C22] hover:underline">Manage all</Link>
          </div>
          <table className="w-full text-sm text-left min-w-[460px]">
            <thead className="text-[11px] uppercase tracking-wider text-[#6B665B] border-b border-[#E6E1D3]">
              <tr>
                <th className="py-2 pr-3 font-medium">Order</th>
                <th className="py-2 pr-3 font-medium">Customer</th>
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F2EA]">
              {data.recentOrders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 pr-3 font-mono text-xs text-[#0F4C33]">{o.orderNumber}</td>
                  <td className="py-2.5 pr-3">{o.customerName}</td>
                  <td className="py-2.5 pr-3 text-xs text-[#6B665B]">{formatDate(o.createdAt)}</td>
                  <td className="py-2.5 pr-3 text-xs font-medium text-[#B91C22]">{o.status}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{formatINR(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-[#E6E1D3] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl text-[#0F4C33]">Low-Stock Alerts</h2>
            <Link to="/admin/inventory" className="text-xs text-[#B91C22] hover:underline">Update stock</Link>
          </div>
          {data.lowStock.length === 0 ? (
            <p className="text-sm text-[#6B665B]">All products are comfortably stocked.</p>
          ) : (
            <div className="divide-y divide-[#F5F2EA]">
              {data.lowStock.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <span className="truncate text-[#252525]">{p.name}</span>
                  <span className="text-xs font-semibold text-[#B91C22] shrink-0 tabular-nums">
                    {p.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Best sellers */}
      <section className="bg-white border border-[#E6E1D3] p-6">
        <h2 className="font-display text-xl text-[#0F4C33] mb-4">Best-Selling Products</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {data.bestSellers.map((bs) => (
            <div key={bs.productId} className="border border-[#EFEBE0] p-3 space-y-2">
              <ProductImage src={bs.image} alt={bs.name} className="w-full aspect-[4/3] bg-[#F3EFE4]" />
              <p className="text-xs font-medium text-[#252525] line-clamp-2">{bs.name}</p>
              <p className="text-xs text-[#6B665B] tabular-nums">{bs.units} sold · {formatINR(bs.revenue)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    api.get<AnalyticsData>('/analytics/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data) return <div className="h-64 bg-white border border-[#E6E1D3] animate-pulse" />;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Reports</p>
        <h1 className="font-display text-3xl text-[#0F4C33]">Sales Analytics</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E6E1D3] p-6">
          <h2 className="font-display text-xl text-[#0F4C33] mb-4">Revenue by Category</h2>
          <div className="h-72 min-w-0">
            {data.categoryRevenue.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#6B665B]">
                No category revenue data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data.categoryRevenue} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEBE0" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#6B665B' }} />
                  <YAxis type="category" dataKey="category" width={115} tick={{ fontSize: 11, fill: '#252525' }} />
                  <Tooltip formatter={(val) => formatINR(Number(val))} />
                  <Bar dataKey="revenue" fill="#B91C22" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="bg-white border border-[#E6E1D3] p-6">
          <h2 className="font-display text-xl text-[#0F4C33] mb-4">Orders Over Time</h2>
          <div className="h-72 min-w-0">
            {data.salesTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#6B665B]">
                No order trend data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data.salesTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEBE0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B665B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B665B' }} />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#E0B34E" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
