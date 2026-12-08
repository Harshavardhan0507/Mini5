import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, LogIn, AlertCircle, ArrowLeft, Sprout } from 'lucide-react';

/**
 * Staff sign-in for the business panel. Kept separate from the customer login so
 * owners and admins land straight on /admin instead of the farmer dashboard.
 */
export default function AdminLogin() {
  const { login, logout, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Already signed in with staff access — go straight to the panel
  useEffect(() => {
    if (user && (user.role === 'admin' || user.role === 'owner')) {
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (!res.success) {
        setError(res.message || 'Failed to sign in. Please check your credentials.');
        return;
      }

      if (res.user?.role === 'admin' || res.user?.role === 'owner') {
        navigate('/admin', { replace: true });
        return;
      }

      // Customers must not stay signed in on the staff page
      logout();
      setError('This is a customer account. Use the store login instead.');
    } catch {
      setError('Connection error with the server. Please verify the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl mx-auto flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Admin &amp; Owner sign in</h2>
          <p className="text-xs text-slate-500">
            Business panel: orders received, delivery details, products and team access.
          </p>
        </div>

        {user && user.role === 'customer' && (
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl flex items-start justify-between gap-2">
            <span>
              Signed in as <b>{user.email}</b> (customer). Staff access has not been granted to this account.
            </span>
            <button
              type="button"
              onClick={logout}
              className="shrink-0 font-bold text-amber-800 hover:underline"
            >
              Switch
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Staff email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@store.com"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-agro-500 focus:bg-white transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-agro-500 focus:bg-white transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Signing in...' : 'Open business panel'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 space-y-2 text-center text-xs text-slate-600">
          <Link to="/login" className="inline-flex items-center gap-1 font-bold text-agro-600 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Customer login
          </Link>
          <p className="text-[11px] text-slate-400">
            Access is limited to accounts the store owner has made admin or owner.
          </p>
          <p className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Sprout className="w-3 h-3" /> No staff account yet? Ask the store owner to grant access.
          </p>
        </div>
      </div>
    </div>
  );
}
