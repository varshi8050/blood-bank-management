import { useState } from 'react';
import { auth, setTokens } from '../utils/api';

type Page = 'home' | 'find' | 'emergency' | 'donate' | 'about' | 'login' | 'profile' | 'admin-login' | 'admin';

interface Props {
  navigate: (page: Page) => void;
  onAdminLogin: () => void;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export default function AdminLogin({ navigate, onAdminLogin, showToast }: Props) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!form.email || !form.password) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    setError('');
    
    try {
      const result = await auth.adminLogin(form.email, form.password);
      
      if (result.accessToken) {
        setTokens(result.accessToken, result.refreshToken);
        localStorage.setItem('admin', JSON.stringify(result.admin));
        onAdminLogin();
        showToast('Welcome back, Authorized Administrator', 'success');
        navigate('admin');
      } else {
        setError(result.error || 'Invalid admin credentials');
      }
    } catch (error) {
      console.error('Admin login error:', error);
      setError('Network error. Please check your connection and ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12 animate-page"
      style={{ background: 'linear-gradient(160deg, #0D0D0D 0%, #1A1A1A 100%)' }}>
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(196,30,58,0.08) 0%, transparent 60%)' }} />

      <div className="relative w-full max-w-sm">
        {/* Card */}
        <div className="rounded-3xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)' }}>
          {/* Header */}
          <div className="px-8 pt-10 pb-8 text-center" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            {/* Shield icon */}
            <div className="w-16 h-16 mx-auto mb-5 rounded-2xl flex items-center justify-center"
              style={{ background: 'rgba(196,30,58,0.12)', border: '1px solid rgba(196,30,58,0.2)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#C41E3A" strokeWidth="1.8">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <h1 className="font-display text-2xl font-bold text-white mb-1">Admin Portal</h1>
            <p className="text-white/30 text-sm font-mono">Restricted access only</p>
          </div>

          {/* Form */}
          <div className="px-8 py-8 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Admin Email
              </label>
              <input
                type="email"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200"
                placeholder="Enter admin email"
                value={form.email}
                onChange={e => { setForm(p => ({ ...p, email: e.target.value })); setError(''); }}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1.5px solid rgba(255,255,255,0.1)',
                  color: 'white',
                  fontFamily: 'var(--font-body)',
                }}
                onFocus={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(196,30,58,0.5)'}
                onBlur={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(255,255,255,0.1)'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Password
              </label>
              <input
                type="password"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200"
                placeholder="••••••••"
                value={form.password}
                onChange={e => { setForm(p => ({ ...p, password: e.target.value })); setError(''); }}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1.5px solid rgba(255,255,255,0.1)',
                  color: 'white',
                  fontFamily: 'var(--font-body)',
                }}
                onFocus={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(196,30,58,0.5)'}
                onBlur={e => (e.target as HTMLInputElement).style.borderColor = 'rgba(255,255,255,0.1)'}
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl text-xs text-red-300" style={{ background: 'rgba(196,30,58,0.12)', border: '1px solid rgba(196,30,58,0.2)' }}>
                {error}
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-300 mt-2 cursor-pointer"
              style={{
                background: loading ? 'rgba(255,255,255,0.08)' : 'linear-gradient(135deg, #C41E3A, #E84363)',
                color: loading ? 'rgba(255,255,255,0.4)' : 'white',
                boxShadow: loading ? 'none' : '0 8px 24px rgba(196,30,58,0.3)',
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin-slow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
                  </svg>
                  Verifying…
                </span>
              ) : 'Access Admin Panel'}
            </button>

          </div>
        </div>

        {/* Back link */}
        <div className="mt-6 text-center">
          <button onClick={() => navigate('home')} className="text-sm text-white/25 hover:text-white/60 transition-colors font-mono">
            ← Back to main site
          </button>
        </div>
      </div>
    </div>
  );
}
