import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightning } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/landing.css';

const STATUS_MESSAGES = [
  { t: 'Booting ', h: 'Engine v2.4' },
  { t: 'Loading ', h: 'Forecast Models' },
  { t: 'Syncing ', h: 'Inventory Data' },
  { t: 'Preparing ', h: 'Dashboard' },
  { t: '', h: '', ready: true }
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [msgIndex, setMsgIndex] = useState(0);
  const [exiting, setExiting] = useState(false);

  const destination = isAuthenticated ? '/dashboard' : '/login';

  useEffect(() => {
    document.title = 'InventoryIQ | AI Inventory & Reorder Intelligence';

    const interval = setInterval(() => {
      setMsgIndex((prev) => {
        if (prev >= STATUS_MESSAGES.length - 1) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 600);

    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 3200);

    const navTimer = setTimeout(() => {
      sessionStorage.setItem('iq_splash_seen', '1');
      navigate(destination, { replace: true });
    }, 3600);

    return () => {
      clearInterval(interval);
      clearTimeout(exitTimer);
      clearTimeout(navTimer);
    };
  }, [destination, navigate]);

  const currentMsg = STATUS_MESSAGES[msgIndex];

  const handleContinueNow = () => {
    sessionStorage.setItem('iq_splash_seen', '1');
    navigate(destination, { replace: true });
  };

  return (
    <div className="splash-page">
      <div className="bg-radial" />
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="grid-bg" />

      <div className={`flash${exiting ? ' on' : ''}`} />

      <div className={`scene${exiting ? ' exit' : ''}`}>
        <div className="logo-assembly">
          <div className="logo-glow" />
          <div className="ring ring-1" />
          <div className="ring ring-2" />
          <div className="ring ring-3" />
          <div className="cdot cdot-tl" />
          <div className="cdot cdot-tr" />
          <div className="cdot cdot-br" />
          <div className="logo-core">
            <svg viewBox="0 0 100 100" fill="none">
              <rect x="24" y="52" width="10" height="22" rx="3" fill="#fff" opacity="0.6" />
              <rect x="42" y="40" width="10" height="34" rx="3" fill="#fff" opacity="0.8" />
              <rect x="60" y="26" width="10" height="48" rx="3" fill="#fff" />
              <path d="M20 62 Q38 48 55 36 T80 20" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
              <circle cx="80" cy="20" r="6" fill="#38bdf8" stroke="#fff" strokeWidth="2.5" />
            </svg>
          </div>
        </div>

        <div className="text-block">
          <div className="brand-name">
            Inventory<span>IQ</span>
          </div>
          <div className="tagline">Forecast • Reorder • Grow</div>
        </div>

        <div className="status-bar">
          <div className="progress-ring">
            <svg viewBox="0 0 36 36">
              <defs>
                <linearGradient id="progressGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <circle className="ring-bg" cx="18" cy="18" r="15.5" />
              <circle className="ring-progress" cx="18" cy="18" r="15.5" />
            </svg>
            <div className="ring-center-icon">
              <Lightning size={14} weight="bold" />
            </div>
          </div>

          <div className="status-row">
            <div className="status-dot" />
            <div className="status-msg">
              {currentMsg.ready ? (
                <span className="ready">All Systems Ready</span>
              ) : (
                <>
                  {currentMsg.t}
                  <b>{currentMsg.h}</b>
                </>
              )}
            </div>
          </div>

          <button type="button" className="splash-skip-btn" onClick={handleContinueNow}>
            {isAuthenticated ? 'Enter Dashboard →' : 'Continue to Sign In →'}
          </button>
        </div>
      </div>
    </div>
  );
}
