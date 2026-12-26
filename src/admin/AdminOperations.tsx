import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { useShop } from '../context/ShopContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';
import type { Coupon, Order, OrderStatus, User } from '../types.ts';
import { formatDate, formatDateTime, formatINR } from '../utils/format.ts';

const STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersPage() {
  const { notify } = useShop();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ orders: Order[] }>('/orders')
      .then((res) => setOrders(res.data.orders))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await api.put<{ order: Order }>(`/orders/${orderId}/status`, { status });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data.order : o)));
      notify(`Order updated to ${status}.`);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Fulfillment</p>
        <h1 className="font-display text-3xl text-[#0F4C33]">Manage Orders ({orders.length})</h1>
      </div>

      <div className="bg-white border border-[#E6E1D3] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[780px]">
          <thead className="text-[11px] uppercase tracking-wider text-[#6B665B] bg-[#F6F4EC] border-b border-[#E6E1D3]">
            <tr>
              <th className="py-3 px-4 font-medium">Order</th>
              <th className="py-3 px-4 font-medium">Customer</th>
              <th className="py-3 px-4 font-medium">Items</th>
              <th className="py-3 px-4 font-medium">Payment</th>
              <th className="py-3 px-4 font-medium">Total</th>
              <th className="py-3 px-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4EFE4]">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-[#6B665B]">Loading orders...</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id}>
                <td className="py-3 px-4">
                  <p className="font-mono text-xs font-semibold text-[#0F4C33]">{o.orderNumber}</p>
                  <p className="text-[11px] text-[#6B665B]">{formatDate(o.createdAt)}</p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-[#252525]">{o.customerName}</p>
                  <p className="text-xs text-[#6B665B]">{o.shippingAddress.city}, {o.shippingAddress.state}</p>
                </td>
                <td className="py-3 px-4 text-xs text-[#4F4B43] tabular-nums">{o.items.length} item(s)</td>
                <td className="py-3 px-4 text-xs capitalize">
                  <span className={o.paymentStatus === 'paid' ? 'text-[#0F4C33] font-medium' : 'text-[#9A6A1F]'}>
                    {o.paymentStatus}
                  </span>
                  <span className="text-[#8A8478]"> · {o.paymentMode}</span>
                </td>
                <td className="py-3 px-4 font-semibold text-[#0F4C33] tabular-nums">{formatINR(o.total)}</td>
                <td className="py-3 px-4">
                  <select
                    aria-label={`Update status for ${o.orderNumber}`}
                    value={o.status}
                    onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                    className="px-2.5 py-1.5 border border-[#D7D1C2] text-xs bg-white cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface LoginSessionEntry {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  action: 'register' | 'login' | 'admin-claim';
  loggedInAt: string;
}

interface MongoStatus {
  configured: boolean;
  connected: boolean;
  databaseName: string | null;
  error: string | null;
}

export function AdminCustomersPage() {
  const { notify } = useShop();
  const [users, setUsers] = useState<User[]>([]);
  const [sessions, setSessions] = useState<LoginSessionEntry[]>([]);
  const [mongo, setMongo] = useState<MongoStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  const loadData = () => {
    setLoading(true);
    return Promise.all([
      api.get<{ users: User[]; mongo?: MongoStatus }>('/users'),
      api.get<{ sessions: LoginSessionEntry[]; mongo?: MongoStatus }>('/users/login-history'),
    ])
      .then(([uRes, sRes]) => {
        setUsers(uRes.data.users);
        setSessions(sRes.data.sessions);
        setMongo(uRes.data.mongo || sRes.data.mongo || null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleRetryMongo = async () => {
    setRetrying(true);
    try {
      const res = await api.post<{ connected: boolean; mongo: MongoStatus }>('/health/reconnect-mongo');
      setMongo(res.data.mongo);
      if (res.data.connected) {
        notify(`Connected to MongoDB "${res.data.mongo.databaseName}".`);
        await loadData();
      } else {
        notify('Still unable to reach MongoDB Atlas. Check Network Access (0.0.0.0/0).', 'error');
      }
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Accounts</p>
          <h1 className="font-display text-3xl text-[#0F4C33]">Registered Users &amp; Login History</h1>
          {mongo && (
            <p className={`text-xs mt-2 ${mongo.connected ? 'text-[#0F4C33] font-medium' : 'text-[#5F5B52]'}`}>
              {mongo.connected
                ? `Connected to MongoDB "${mongo.databaseName}" — all users, logins, products, and orders sync live.`
                : mongo.configured
                  ? 'MongoDB URI is set, awaiting Atlas IP access (allow 0.0.0.0/0 in Atlas Network Access, then click Retry).'
                  : 'Add MONGODB_URI to your secrets to connect MongoDB.'}
            </p>
          )}
        </div>
        {mongo && !mongo.connected && mongo.configured && (
          <button
            type="button"
            disabled={retrying}
            onClick={handleRetryMongo}
            className="px-4 py-2 bg-[#0F4C33] text-[#FFFDF8] text-xs font-medium hover:bg-[#093322] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {retrying ? 'Connecting...' : 'Retry MongoDB Connection'}
          </button>
        )}
      </div>

      <div className="bg-white border border-[#E6E1D3] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[700px]">
          <thead className="text-[11px] uppercase tracking-wider text-[#6B665B] bg-[#F6F4EC] border-b border-[#E6E1D3]">
            <tr>
              <th className="py-3 px-4 font-medium">Name</th>
              <th className="py-3 px-4 font-medium">Email</th>
              <th className="py-3 px-4 font-medium">Role</th>
              <th className="py-3 px-4 font-medium">Logins</th>
              <th className="py-3 px-4 font-medium">Last Login</th>
              <th className="py-3 px-4 font-medium">Orders</th>
              <th className="py-3 px-4 text-right font-medium">Total Spent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4EFE4]">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#6B665B]">Loading users...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#6B665B]">No registered users yet.</td></tr>
            ) : users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-medium text-[#252525]">{u.name}</td>
                <td className="py-3 px-4 text-[#5F5B52]">{u.email}</td>
                <td className="py-3 px-4 capitalize text-xs">{u.role}</td>
                <td className="py-3 px-4 tabular-nums">{u.loginCount ?? 0}</td>
                <td className="py-3 px-4 text-xs text-[#6B665B]">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}</td>
                <td className="py-3 px-4 tabular-nums">{u.orderCount ?? 0}</td>
                <td className="py-3 px-4 text-right font-semibold tabular-nums">{formatINR(u.totalSpent ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-[#0F4C33]">Recent Register &amp; Login Activity</h2>
        <div className="bg-white border border-[#E6E1D3] overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[600px]">
            <thead className="text-[11px] uppercase tracking-wider text-[#6B665B] bg-[#F6F4EC] border-b border-[#E6E1D3]">
              <tr>
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Event</th>
                <th className="py-3 px-4 text-right font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4EFE4]">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-[#6B665B]">Loading activity...</td></tr>
              ) : sessions.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-[#6B665B]">No login events recorded yet.</td></tr>
              ) : sessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-medium text-[#252525]">{s.name}</td>
                  <td className="py-3 px-4 text-[#5F5B52]">{s.email}</td>
                  <td className="py-3 px-4 capitalize text-xs">{s.role}</td>
                  <td className="py-3 px-4 capitalize text-xs text-[#0F4C33] font-medium">{s.action.replace('-', ' ')}</td>
                  <td className="py-3 px-4 text-right text-xs text-[#6B665B] tabular-nums">{formatDateTime(s.loggedInAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function AdminCouponsPage() {
  const { notify } = useShop();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderValue, setMinOrderValue] = useState('1000');
  const [validUntil, setValidUntil] = useState('2026-12-31');
  const [description, setDescription] = useState('');

  const loadCoupons = () => {
    api.get<{ coupons: Coupon[] }>('/coupons').then((res) => setCoupons(res.data.coupons));
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/coupons', {
        code: code.toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minOrderValue: Number(minOrderValue),
        validUntil,
        description,
      });
      setCode('');
      setDescription('');
      loadCoupons();
      notify('Coupon created.');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/coupons/${id}`);
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      notify('Coupon deleted.');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Promotions</p>
        <h1 className="font-display text-3xl text-[#0F4C33]">Coupon Management</h1>
      </div>

      <form onSubmit={handleCreate} className="bg-white border border-[#E6E1D3] p-6 space-y-4">
        <h2 className="font-display text-xl text-[#0F4C33]">Create Coupon</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <input type="text" required placeholder="CODE (e.g. XMAS20)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="px-3 py-2 border border-[#D7D1C2] text-sm uppercase" />
          <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percent' | 'flat')} className="px-3 py-2 border border-[#D7D1C2] text-sm bg-white">
            <option value="percent">Percent (%)</option>
            <option value="flat">Flat (INR)</option>
          </select>
          <input type="number" min={1} required placeholder="Value" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="px-3 py-2 border border-[#D7D1C2] text-sm" />
          <input type="number" min={0} placeholder="Min order (INR)" value={minOrderValue} onChange={(e) => setMinOrderValue(e.target.value)} className="px-3 py-2 border border-[#D7D1C2] text-sm" />
          <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="px-3 py-2 border border-[#D7D1C2] text-sm" />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="text" placeholder="Short description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} className="flex-1 px-3 py-2 border border-[#D7D1C2] text-sm" />
          <button type="submit" className="px-6 py-2.5 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium cursor-pointer">Create Coupon</button>
        </div>
      </form>

      <div className="bg-white border border-[#E6E1D3] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[640px]">
          <thead className="text-[11px] uppercase tracking-wider text-[#6B665B] bg-[#F6F4EC] border-b border-[#E6E1D3]">
            <tr>
              <th className="py-3 px-4 font-medium">Code</th>
              <th className="py-3 px-4 font-medium">Discount</th>
              <th className="py-3 px-4 font-medium">Min Order</th>
              <th className="py-3 px-4 font-medium">Valid Until</th>
              <th className="py-3 px-4 font-medium">Uses</th>
              <th className="py-3 px-4 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4EFE4]">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-mono font-semibold text-[#0F4C33]">{c.code}</td>
                <td className="py-3 px-4 tabular-nums">
                  {c.discountType === 'percent' ? `${c.discountValue}%` : formatINR(c.discountValue)}
                </td>
                <td className="py-3 px-4 tabular-nums">{formatINR(c.minOrderValue)}</td>
                <td className="py-3 px-4 text-xs text-[#6B665B]">{formatDate(c.validUntil)}</td>
                <td className="py-3 px-4 tabular-nums">{c.usageCount}</td>
                <td className="py-3 px-4 text-right">
                  <button type="button" onClick={() => handleDelete(c.id)} aria-label={`Delete ${c.code}`} className="text-[#B91C22] p-1.5 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
