import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Sprout, LogIn, AlertCircle, ShieldCheck } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        navigate(from, { replace: true });
      } else {
        setError(res.message || 'Failed to login. Please check your credentials.');
      }
    } catch {
      setError('Connection error with the server. Please verify the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('farmer.harsha@kisan.com');
    setPassword('kisan1234');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-agro-100 text-agro-700 rounded-2xl mx-auto flex items-center justify-center">
            <Sprout className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">{t.auth.loginTitle}</h2>
          <p className="text-xs text-slate-500">{t.auth.loginSub}</p>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. farmer@kisan.com"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-agro-500 focus:bg-white transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.auth.password}
            </label>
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
            className="w-full py-3 bg-agro-600 hover:bg-agro-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Logging in...' : t.auth.loginBtn}</span>
          </button>
        </form>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={fillDemo}
            className="text-xs text-agro-600 hover:text-agro-700 underline font-semibold"
          >
            Click to autofill demo farmer account
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
          <span>{t.auth.noAccount} </span>
          <Link to="/register" className="font-bold text-agro-600 hover:underline">
            {t.auth.registerLink}
          </Link>
        </div>

        <Link
          to="/admin/login"
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 hover:border-slate-300 hover:bg-white transition"
        >
          <span className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span className="text-left">
              <span className="block text-[11px] font-bold text-slate-800">Store admin or owner?</span>
              <span className="block text-[10px] text-slate-500">Sign in to the business panel</span>
            </span>
          </span>
          <span className="text-[11px] font-bold text-agro-600">Open &rarr;</span>
        </Link>
      </div>
    </div>
  );
}
