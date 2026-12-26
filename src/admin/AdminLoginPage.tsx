import { useEffect, useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';

export function AdminLoginPage() {
  const { isAdmin, login, claimAdmin, logout } = useAuth();
  const { notify } = useShop();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get<{ configured: boolean }>('/auth/admin-status')
      .then((res) => setConfigured(res.data.configured))
      .catch(() => setConfigured(true))
      .finally(() => setChecking(false));
  }, []);

  if (isAdmin) return <Navigate to="/admin" replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (!configured) {
        await claimAdmin({ name, email, password });
        notify('Administrator account created.');
        navigate('/admin');
      } else {
        const user = await login(email, password);
        if (user.role !== 'admin') {
          logout();
          setError('This account does not have administrator privileges.');
          return;
        }
        notify('Signed in to Admin Dashboard.');
        navigate('/admin');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF8] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#E6E1D3] p-8 sm:p-10">
        <div className="flex items-center gap-2.5 text-[#0F4C33] mb-6">
          <Lock className="w-5 h-5" strokeWidth={1.75} />
          <span className="font-display text-xl">Santa&apos;s Catalogue</span>
        </div>

        <h1 className="font-display text-3xl text-[#0F4C33] mb-2">
          {checking ? 'Admin Portal' : configured ? 'Administrator Sign In' : 'First-Run Admin Setup'}
        </h1>
        <p className="text-sm text-[#6B665B] mb-7">
          {configured
            ? 'Enter your administrator credentials to manage products, inventory, orders, and coupons.'
            : 'No administrator account is set up yet. Create your store admin password below to lock and secure the dashboard.'}
        </p>

        {!checking && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="p-3 bg-[#FDF1F0] border border-[#E7C0BE] text-xs text-[#B91C22]">
                {error}
              </div>
            )}

            {!configured && (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1.5">Admin Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Store Manager"
                  className="w-full px-3.5 py-2.5 border border-[#D7D1C2] text-sm focus:outline-none focus:border-[#0F4C33]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1.5">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@santascatalogue.in"
                className="w-full px-3.5 py-2.5 border border-[#D7D1C2] text-sm focus:outline-none focus:border-[#0F4C33]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1.5">
                {configured ? 'Password' : 'Choose Password (8+ characters)'}
              </label>
              <input
                type="password"
                required
                minLength={configured ? 1 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D7D1C2] text-sm focus:outline-none focus:border-[#0F4C33]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium hover:bg-[#093322] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Please wait...' : configured ? 'Sign In to Admin' : 'Create Admin Account'}
            </button>
          </form>
        )}

        <div className="mt-7 pt-5 border-t border-[#EFEBE0] text-center">
          <Link to="/" className="text-xs text-[#6B665B] hover:text-[#0F4C33]">
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
