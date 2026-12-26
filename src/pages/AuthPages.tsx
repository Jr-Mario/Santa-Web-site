import { useState, type FormEvent } from 'react';
import { LogOut, Package, User as UserIcon } from 'lucide-react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';

function getSafeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="bg-[#113829] border border-[#215A42] p-7 sm:p-9">
        <div className="mb-7">
          <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">
            Santa&apos;s Catalogue Account
          </p>
          <h1 className="font-display text-3xl text-[#F2CA68] mb-1.5">{title}</h1>
          <p className="text-sm text-[#B8C4B8]">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, isAuthenticated, isAdmin } = useAuth();
  const { notify } = useShop();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const isCheckoutRedirect = nextPath === '/checkout';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={nextPath || (isAdmin ? '/admin' : '/profile')} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email, password);
      notify(`Welcome back, ${user.name}.`);
      navigate(nextPath || (user.role === 'admin' ? '/admin' : '/profile'));
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign In"
      subtitle={
        isCheckoutRedirect
          ? 'Sign in to complete your delivery address and payment. Your bag is saved.'
          : 'Access your orders, saved addresses, and review history.'
      }
    >
      {isCheckoutRedirect && (
        <div className="mb-4 px-3.5 py-2.5 bg-[#154230] border border-[#E0B34E] text-xs text-[#F2CA68]">
          Account required for checkout &amp; order tracking.
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="px-3.5 py-2.5 bg-[#4A1216] border border-[#A63A40] text-xs text-[#F49A93]">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs uppercase tracking-wider text-[#C8D1C6]">Password</label>
            <Link to="/forgot-password" className="text-xs text-[#F2CA68] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] disabled:opacity-60 cursor-pointer"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-[#B8C4B8]">
        New to Santa&apos;s Catalogue?{' '}
        <Link
          to={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
          className="text-[#F2CA68] font-medium hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { notify } = useShop();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const isCheckoutRedirect = nextPath === '/checkout';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to={nextPath || '/profile'} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const user = await register({ name, email, phone, password });
      notify(`Welcome to Santa's Catalogue, ${user.name}.`);
      navigate(nextPath || '/profile');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create Account"
      subtitle={
        isCheckoutRedirect
          ? 'Create your account to enter delivery details and pay securely. Your bag is saved.'
          : 'Enjoy faster checkout, order tracking, and holiday updates.'
      }
    >
      {isCheckoutRedirect && (
        <div className="mb-4 px-3.5 py-2.5 bg-[#154230] border border-[#E0B34E] text-xs text-[#F2CA68]">
          Account required for checkout &amp; order tracking.
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="px-3.5 py-2.5 bg-[#4A1216] border border-[#A63A40] text-xs text-[#F49A93]">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Phone Number (optional)</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Confirm Password</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] disabled:opacity-60 cursor-pointer"
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-[#B8C4B8]">
        Already registered?{' '}
        <Link
          to={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
          className="text-[#F2CA68] font-medium hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setDevToken(null);
    setLoading(true);
    try {
      const res = await api.post<{ message: string; devResetToken?: string }>('/auth/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.devResetToken) setDevToken(res.data.devResetToken);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Reset Password" subtitle="Enter the email registered with your account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="px-3.5 py-2.5 bg-[#4A1216] border border-[#A63A40] text-xs text-[#F49A93]">{error}</div>}
        {message && <div className="px-3.5 py-2.5 bg-[#F0F7F4] border border-[#C3DCD1] text-xs text-[#F2CA68]">{message}</div>}
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] cursor-pointer"
        >
          {loading ? 'Preparing link...' : 'Send Reset Link'}
        </button>
      </form>
      {devToken && (
        <div className="mt-5 p-3.5 bg-[#0A291D] border border-[#2B6B50] text-xs space-y-2">
          <p className="text-[#C8D1C6]">Development reset link ready:</p>
          <Link to={`/reset-password?token=${encodeURIComponent(devToken)}`} className="text-[#F49A93] font-medium underline">
            Proceed to Reset Password
          </Link>
        </div>
      )}
      <p className="mt-6 text-center text-sm text-[#B8C4B8]">
        <Link to="/login" className="text-[#F2CA68] hover:underline">Back to Sign In</Link>
      </p>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      window.setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <AuthShell title="Choose New Password" subtitle="Set a fresh password for your account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="px-3.5 py-2.5 bg-[#4A1216] border border-[#A63A40] text-xs text-[#F49A93]">{error}</div>}
        {done && <div className="px-3.5 py-2.5 bg-[#F0F7F4] border border-[#C3DCD1] text-xs text-[#F2CA68]">Password updated. Redirecting to sign in...</div>}
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Reset Token</label>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm font-mono focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">New Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
          />
        </div>
        <button type="submit" className="w-full py-3 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] cursor-pointer">
          Update Password
        </button>
      </form>
    </AuthShell>
  );
}

export function ProfilePage() {
  const { user, isAuthenticated, updateProfile, logout } = useAuth();
  const { notify } = useShop();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState(user?.address?.line1 || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [state, setState] = useState(user?.address?.state || '');
  const [pincode, setPincode] = useState(user?.address?.pincode || '');
  const [saving, setSaving] = useState(false);

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name,
        phone,
        address: { line1, city, state, pincode },
      });
      notify('Profile updated.');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-[#215A42]">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-1">My Account</p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#F2CA68]">{user.name}</h1>
          <p className="text-sm text-[#B8C4B8]">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#2B6B50] text-sm text-[#FBF7EE] hover:border-[#B91C22] hover:text-[#F49A93] w-fit cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-8">
        <nav className="space-y-2 text-sm">
          <Link to="/profile" className="flex items-center gap-2.5 px-4 py-2.5 bg-[#0F4C33] text-[#FFFDF8]">
            <UserIcon className="w-4 h-4" />
            <span>Profile &amp; Address</span>
          </Link>
          <Link to="/orders" className="flex items-center gap-2.5 px-4 py-2.5 bg-[#113829] border border-[#215A42] text-[#FBF7EE] hover:border-[#E0B34E]">
            <Package className="w-4 h-4" />
            <span>My Orders</span>
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin" className="block px-4 py-2.5 bg-[#B91C22] text-white font-medium">
              Open Admin Dashboard
            </Link>
          )}
        </nav>

        <form onSubmit={handleSave} className="bg-[#113829] border border-[#215A42] p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl text-[#F2CA68]">Account Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
              />
            </div>
          </div>

          <h3 className="font-display text-lg text-[#F2CA68] pt-3 border-t border-[#1E523C]">Saved Shipping Address</h3>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#C8D1C6] mb-1.5">Street Address</label>
            <input
              type="text"
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
            />
            <input
              type="text"
              placeholder="State"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
            />
            <input
              type="text"
              placeholder="PIN Code"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="px-3.5 py-2.5 border border-[#2B6B50] text-sm focus:outline-none focus:border-[#E0B34E]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 bg-[#B91C22] text-[#FFFDF8] text-sm font-medium hover:bg-[#911318] cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
