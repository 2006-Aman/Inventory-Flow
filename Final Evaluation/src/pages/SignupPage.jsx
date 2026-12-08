import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Buildings,
  CheckCircle,
  Circle,
  EnvelopeSimple,
  Lock,
  LockKey,
  ShieldCheck,
  User,
  UserPlus,
  WarningCircle,
  XCircle
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/auth.css';

const PASSWORD_RULES = [
  { key: 'length', label: 'Min 8 characters', test: (p) => p.length >= 8 },
  { key: 'upper', label: 'Uppercase (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { key: 'lower', label: 'Lowercase (a-z)', test: (p) => /[a-z]/.test(p) },
  { key: 'number', label: 'Number (0-9)', test: (p) => /[0-9]/.test(p) },
  { key: 'special', label: 'Special (!@#$...)', test: (p) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(p) }
];

export default function SignupPage() {
  const navigate = useNavigate();
  const { register, isAuthenticated } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Create Account | InventoryIQ System';
  }, []);

  const strength = useMemo(() => {
    const showMeter = password.length > 0 || confirmPassword.length > 0;
    const ruleStates = PASSWORD_RULES.map((r) => ({ ...r, passed: r.test(password) }));
    const matchPassed = password.length > 0 && password === confirmPassword;
    const allRules = [...ruleStates, { key: 'match', label: 'Passwords match', passed: matchPassed }];
    const passedCount = allRules.filter((r) => r.passed).length;

    let level = 'weak';
    let label = 'Weak';
    if (passedCount <= 2) {
      level = 'weak';
      label = 'Weak';
    } else if (passedCount <= 4) {
      level = 'medium';
      label = 'Medium';
    } else if (passedCount === 5) {
      level = 'strong';
      label = 'Strong';
    } else {
      level = 'excellent';
      label = 'Excellent';
    }

    let activeBars = 0;
    if (passedCount > 0 && passedCount <= 2) activeBars = 1;
    else if (passedCount <= 4) activeBars = 2;
    else if (passedCount === 5) activeBars = 3;
    else if (passedCount === 6) activeBars = 4;

    return { showMeter, allRules, passedCount, level, label, activeBars };
  }, [password, confirmPassword]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (strength.passedCount < 6) {
      const failed = [];
      if (!PASSWORD_RULES[0].test(password)) failed.push('at least 8 characters');
      if (!PASSWORD_RULES[1].test(password)) failed.push('an uppercase letter');
      if (!PASSWORD_RULES[2].test(password)) failed.push('a lowercase letter');
      if (!PASSWORD_RULES[3].test(password)) failed.push('a number');
      if (!PASSWORD_RULES[4].test(password)) failed.push('a special character');
      if (password !== confirmPassword) failed.push('passwords must match');
      setError(`Password needs: ${failed.join(', ')}`);
      return;
    }

    if (!agreed) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }

    setSubmitting(true);
    const result = await register({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      organization: organization.trim() || 'InventoryIQ Systems',
      password,
      role: 'user'
    });
    setSubmitting(false);

    if (!result.success) {
      setError(result.message);
      return;
    }

    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-orbs">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>
      <div className="auth-bg-grid" />

      <div className="auth-card signup-card">
        <Link to="/" className="auth-logo">
          <div style={{ width: 44, height: 44 }}>
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
              <defs>
                <linearGradient id="signup-logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <rect x="6" y="6" width="88" height="88" rx="24" fill="url(#signup-logo-grad)" />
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
          <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, color: '#ffffff' }}>Create Your Account</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: '#94a3b8' }}>Start forecasting, reordering &amp; managing stock</p>
        </div>

        {error && (
          <div className="error-alert" role="alert">
            <WarningCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <User size={15} style={{ color: '#38bdf8' }} /> First Name
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Aman"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <User size={15} style={{ color: '#38bdf8' }} /> Last Name
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Sharma"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <EnvelopeSimple size={15} style={{ color: '#38bdf8' }} /> Business Email
            </label>
            <input
              type="email"
              className="form-control"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Buildings size={15} style={{ color: '#38bdf8' }} /> Organization / Company
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="InventoryIQ Systems"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={15} style={{ color: '#38bdf8' }} /> Password
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <LockKey size={15} style={{ color: '#38bdf8' }} /> Confirm Password
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {strength.showMeter && (
            <div className="pwd-strength-box">
              <div className="pwd-strength-header">
                <div className="pwd-strength-title">
                  <ShieldCheck size={16} style={{ color: '#38bdf8' }} />
                  <span>Password Strength</span>
                </div>
                <span className="pwd-strength-label" data-level={strength.level}>
                  {strength.label}
                </span>
              </div>

              <div className="pwd-bar-segments">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`pwd-bar-seg${idx < strength.activeBars ? ` active-${strength.level}` : ''}`}
                  />
                ))}
              </div>

              <div className="pwd-rules-grid">
                {strength.allRules.map((rule) => (
                  <div key={rule.key} className={`pwd-rule ${rule.passed ? 'pass' : 'fail'}`}>
                    {rule.passed ? (
                      <CheckCircle size={15} />
                    ) : password.length === 0 && confirmPassword.length === 0 ? (
                      <Circle size={15} />
                    ) : (
                      <XCircle size={15} />
                    )}
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginBottom: 24, fontSize: 13 }}>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#cbd5e1', cursor: 'pointer', lineHeight: 1.4 }}>
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
                style={{ accentColor: '#0284c7', width: 16, height: 16, marginTop: 2 }}
              />
              <span>
                I agree to the{' '}
                <span style={{ color: '#38bdf8' }}>Terms of Service</span> and{' '}
                <span style={{ color: '#38bdf8' }}>Privacy Policy</span>
              </span>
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
            <UserPlus size={18} /> {submitting ? 'Creating Account...' : 'Create Free Account'}
          </button>
        </form>

        <div
          style={{
            marginTop: 24,
            textAlign: 'center',
            fontSize: 13.5,
            color: '#94a3b8',
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: 20
          }}
        >
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#38bdf8', fontWeight: 700, textDecoration: 'none' }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
