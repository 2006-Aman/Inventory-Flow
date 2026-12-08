import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { EnvelopeSimple, Eye, EyeSlash, Lock, SignIn, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/auth.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  const [email, setEmail] = useState('demo@inventoryflow.com');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Sign In | InventoryIQ System';
  }, []);

  if (isAuthenticated) {
    const dest = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password!');
      return;
    }

    setSubmitting(true);
    const result = await login(email.trim(), password);
    setSubmitting(false);

    if (!result.success) {
      setError(result.message);
      return;
    }

    const dest = location.state?.from?.pathname || '/dashboard';
    navigate(dest, { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-orbs">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>
      <div className="auth-bg-grid" />

      <div className="auth-card">
        <Link to="/" className="auth-logo">
          <div style={{ width: 44, height: 44 }}>
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
              <defs>
                <linearGradient id="auth-logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <rect x="6" y="6" width="88" height="88" rx="24" fill="url(#auth-logo-grad)" />
              <rect x="24" y="52" width="10" height="22" rx="3" fill="#ffffff" opacity="0.6" />
              <rect x="42" y="40" width="10" height="34" rx="3" fill="#ffffff" opacity="0.8" />
              <rect x="60" y="26" width="10" height="48" rx="3" fill="#ffffff" />
              <path d="M 20 62 Q 38 48 55 36 T 80 20" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" fill="none" />
              <circle cx="80" cy="20" r="6" fill="#38bdf8" stroke="#ffffff" strokeWidth="2.5" />
            </svg>
          </div>
          <h1>
            Inventory<span>IQ</span>
          </h1>
        </Link>

        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, color: '#ffffff' }}>Welcome Back</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: '#94a3b8' }}>Sign in to your account to continue</p>
        </div>

        {error && (
          <div className="error-alert" role="alert">
            <WarningCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <EnvelopeSimple size={15} style={{ color: '#38bdf8' }} /> Email Address
            </label>
            <input
              type="email"
              className="form-control"
              placeholder="demo@inventoryflow.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Lock size={15} style={{ color: '#38bdf8' }} /> Password
              </span>
              <span style={{ color: '#38bdf8', fontSize: 12, fontWeight: 500 }}>Demo: password123</span>
            </label>
            <div className="password-field-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ paddingRight: 44 }}
              />
              <button
                type="button"
                className="password-toggle-btn"
                title="Show/Hide Password"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, fontSize: 13 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#cbd5e1', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: '#0284c7', width: 16, height: 16 }}
              />
              Remember me
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-save"
            style={{
              width: '100%',
              padding: 13,
              fontSize: 15,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10
            }}
          >
            <SignIn size={18} /> {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div
          style={{
            marginTop: 28,
            textAlign: 'center',
            fontSize: 13.5,
            color: '#94a3b8',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: 20
          }}
        >
          Don&apos;t have an account?{' '}
          <Link to="/signup" style={{ color: '#38bdf8', fontWeight: 700, textDecoration: 'none' }}>
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
