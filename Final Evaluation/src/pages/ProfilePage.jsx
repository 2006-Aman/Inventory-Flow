import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Buildings,
  Camera,
  CheckCircle,
  Cube,
  Desktop,
  Devices,
  EnvelopeSimple,
  FloppyDisk,
  IdentificationBadge,
  Info,
  Key,
  Lock,
  LockKey,
  MapPin,
  Phone,
  Pulse,
  ShieldCheck,
  ShoppingCartSimple,
  TrendUp,
  User,
  UserCirclePlus,
  UserGear
} from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import { apiGet } from '../api/apiClient.js';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/profile.css';

const TABS = [
  { id: 'pane-account', label: 'Account Information', icon: UserGear },
  { id: 'pane-security', label: 'Security & Password', icon: LockKey },
  { id: 'pane-devices', label: 'Active Sessions', icon: Devices },
  { id: 'pane-privileges', label: 'System Privileges', icon: ShieldCheck }
];

export default function ProfilePage() {
  const { user, updateUser, updatePassword } = useAuth();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('pane-account');
  const [salesCount, setSalesCount] = useState(0);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [toast, setToast] = useState({ visible: false, message: '', isError: false });

  useEffect(() => {
    setFirstName(user?.firstName || 'Aman');
    setLastName(user?.lastName || 'Sharma');
    setEmail(user?.email || 'demo@inventoryflow.com');
    setPhone(user?.phone || '+91 98765 43210');
    setOrganization(user?.organization || 'InventoryIQ Systems');
  }, [user]);

  useEffect(() => {
    apiGet('/api/sales')
      .then((sales) => {
        setSalesCount(Array.isArray(sales) ? sales.length : 0);
      })
      .catch(() => setSalesCount(0));
  }, []);

  const showToast = (message, isError = false) => {
    setToast({ visible: true, message, isError });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3000);
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, etc.)', true);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const maxDim = 300;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

        await updateUser({ avatarImage: compressedDataUrl }, { syncBackend: false });
        showToast('Profile photo updated successfully!');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveAvatar = async () => {
    await updateUser({ avatarImage: '' }, { syncBackend: false });
    showToast('Profile photo removed.');
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    await updateUser({
      firstName: firstName.trim() || user?.firstName || 'Aman',
      lastName: lastName.trim() || user?.lastName || '',
      email: email.trim() || user?.email || '',
      phone: phone.trim(),
      organization: organization.trim() || 'InventoryIQ Systems'
    });
    showToast('Account information saved successfully!');
  };

  const handleResetAccount = () => {
    setFirstName(user?.firstName || 'Aman');
    setLastName(user?.lastName || 'Sharma');
    setEmail(user?.email || 'demo@inventoryflow.com');
    setPhone(user?.phone || '+91 98765 43210');
    setOrganization(user?.organization || 'InventoryIQ Systems');
  };

  const handleSecuritySubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Please enter your current password!', true);
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match!', true);
      return;
    }

    const result = await updatePassword(currentPassword, newPassword);
    if (!result.success) {
      showToast(result.message, true);
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast(result.message);
  };

  const fullName = `${firstName} ${lastName}`.trim() || 'Aman Sharma';
  const initial = (firstName[0] || 'A').toUpperCase();
  const avatarImage = user?.avatarImage;
  const roleLabel = user?.role === 'admin' ? 'SUPER ADMIN' : (user?.role || 'USER').toUpperCase();
  const designation = user?.role === 'admin' ? 'System Administrator & Lead Operations Manager' : 'Inventory Operations Specialist';

  return (
    <MainLayout title="User Profile">
      <div className="profile-page">
        {/* HERO PROFILE HEADER BANNER */}
        <div
          className="profile-card-glass"
          style={{
            marginBottom: 28,
            padding: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 28
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div
                className="avatar-ring-container"
                title="Click to upload profile picture"
                onClick={() => fileInputRef.current?.click()}
              >
                <div
                  className="avatar-circle"
                  style={{
                    width: 86,
                    height: 86,
                    fontSize: 34,
                    background: avatarImage ? 'transparent' : '#0284c7',
                    color: '#ffffff',
                    fontWeight: 800,
                    border: '3px solid rgba(56, 189, 248, 0.5)',
                    boxShadow: '0 0 30px rgba(2, 132, 199, 0.4)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {avatarImage ? (
                    <img
                      src={avatarImage}
                      alt={fullName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
                    />
                  ) : (
                    initial
                  )}
                </div>
                <div className="avatar-online-dot" title="User Online" />
                <div className="avatar-upload-btn" title="Upload Photo">
                  <Camera size={14} />
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
              />
              <div className="avatar-actions" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#38bdf8',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  {avatarImage ? 'Change' : 'Upload'}
                </button>
                {avatarImage && (
                  <>
                    <span style={{ color: '#64748b', fontSize: 11 }}>·</span>
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#f87171',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6, flexWrap: 'wrap' }}>
                <h2 id="profileHeaderName" style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
                  {fullName}
                </h2>
                <span
                  style={{
                    background: 'rgba(56, 189, 248, 0.15)',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    fontSize: 11.5,
                    fontWeight: 800,
                    padding: '3px 12px',
                    borderRadius: 9999,
                    letterSpacing: '0.04em'
                  }}
                >
                  {roleLabel}
                </span>
                <span
                  style={{
                    background: 'rgba(52, 211, 153, 0.15)',
                    color: '#34d399',
                    border: '1px solid rgba(52, 211, 153, 0.35)',
                    fontSize: 11.5,
                    fontWeight: 800,
                    padding: '3px 12px',
                    borderRadius: 9999,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <CheckCircle size={13} /> VERIFIED
                </span>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 14.5, color: '#38bdf8', fontWeight: 600 }}>{designation}</p>
              <div style={{ display: 'flex', gap: 20, fontSize: 13, color: '#94a3b8', flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <EnvelopeSimple size={15} style={{ color: '#38bdf8' }} /> {email}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} style={{ color: '#38bdf8' }} /> {organization}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <Link to="/sales-history" className="stat-metric-box" style={{ textDecoration: 'none' }}>
              <ShoppingCartSimple size={26} style={{ color: '#0284c7' }} />
              <div>
                <span id="profileSalesCount" style={{ fontSize: 20, fontWeight: 800, display: 'block', lineHeight: 1 }}>
                  {salesCount}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Sales Logged
                </span>
              </div>
            </Link>
            <div className="stat-metric-box">
              <Pulse size={26} style={{ color: '#10b981' }} />
              <div>
                <span id="profileUptimeVal" style={{ fontSize: 20, fontWeight: 800, color: '#10b981', display: 'block', lineHeight: 1 }}>
                  99.9%
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  System Uptime
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* PROFILE NAVIGATION TABS */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`profile-nav-tab${activeTab === id ? ' active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>

        {/* TAB 1: ACCOUNT INFORMATION */}
        {activeTab === 'pane-account' && (
          <div className="profile-account-grid">
            <div className="profile-card-glass" style={{ padding: 32 }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 18, marginBottom: 24 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <UserCirclePlus size={22} style={{ color: '#38bdf8' }} /> Personal Information
                </h3>
              </div>

              <form onSubmit={handleSaveAccount}>
                <div className="profile-form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <User size={15} style={{ color: '#38bdf8' }} /> First Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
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
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="profile-form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <EnvelopeSimple size={15} style={{ color: '#38bdf8' }} /> Email Address
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Phone size={15} style={{ color: '#38bdf8' }} /> Phone Number
                    </label>
                    <input
                      type="tel"
                      className="form-control"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="profile-form-row-2" style={{ marginBottom: 28 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Buildings size={15} style={{ color: '#38bdf8' }} /> Organization Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <IdentificationBadge size={15} style={{ color: '#38bdf8' }} /> System Role
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={designation}
                      readOnly
                      style={{ opacity: 0.75, cursor: 'not-allowed' }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: 14,
                    justifyContent: 'flex-end',
                    paddingTop: 18,
                    borderTop: '1px solid rgba(255,255,255,0.08)'
                  }}
                >
                  <button
                    type="button"
                    className="btn-cancel"
                    style={{ padding: '10px 24px', fontSize: 13.5 }}
                    onClick={handleResetAccount}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-save"
                    style={{ padding: '10px 28px', fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
                  >
                    <FloppyDisk size={16} /> Save Profile Changes
                  </button>
                </div>
              </form>
            </div>

            <div className="profile-card-glass" style={{ padding: 24 }}>
              <h4 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Info size={18} style={{ color: '#38bdf8' }} /> Account Metadata
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: '#cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Member Since:</span>
                  <strong className="profile-meta-val">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'August 2026'}
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Role Level:</span>
                  <strong style={{ color: '#38bdf8' }}>{user?.role === 'admin' ? 'Administrator' : 'Standard User'}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SECURITY & PASSWORD */}
        {activeTab === 'pane-security' && (
          <div className="profile-card-glass" style={{ padding: 32, maxWidth: 680 }}>
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 18, marginBottom: 24 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Key size={22} style={{ color: '#38bdf8' }} /> Password &amp; Authentication
              </h3>
            </div>

            <form onSubmit={handleSecuritySubmit}>
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={15} style={{ color: '#38bdf8' }} /> Current Password
                </label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div className="profile-form-row-2" style={{ marginBottom: 28 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <LockKey size={15} style={{ color: '#38bdf8' }} /> New Password
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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
                    placeholder="Repeat new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 14, justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 18 }}>
                <button
                  type="submit"
                  className="btn-save"
                  style={{ padding: '10px 28px', fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <ShieldCheck size={16} /> Update Security Credentials
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: ACTIVE SESSIONS */}
        {activeTab === 'pane-devices' && (
          <div className="profile-card-glass" style={{ padding: 32 }}>
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 18, marginBottom: 24 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Devices size={22} style={{ color: '#38bdf8' }} /> Active Devices &amp; Login Sessions
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                className="session-device-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '20px 24px',
                  borderRadius: 16,
                  flexWrap: 'wrap',
                  gap: 16
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <Desktop size={32} style={{ color: '#38bdf8' }} />
                  <div>
                    <strong className="session-device-title" style={{ fontSize: 15, display: 'block' }}>
                      {navigator.platform || 'Desktop Browser'} · Active Web Session
                    </strong>
                    <span className="session-device-sub" style={{ fontSize: 12.5 }}>
                      JWT Bearer Session · {email}
                    </span>
                  </div>
                </div>
                <span
                  style={{
                    background: 'rgba(52, 211, 153, 0.15)',
                    color: '#34d399',
                    fontWeight: 800,
                    fontSize: 12,
                    padding: '6px 14px',
                    borderRadius: 9999,
                    border: '1px solid rgba(52, 211, 153, 0.3)'
                  }}
                >
                  THIS DEVICE (ACTIVE NOW)
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SYSTEM PRIVILEGES */}
        {activeTab === 'pane-privileges' && (
          <div className="profile-card-glass" style={{ padding: 32 }}>
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 18, marginBottom: 24 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldCheck size={22} style={{ color: '#34d399' }} /> Administrator Level Privileges
              </h3>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              <div className="privilege-card" style={{ borderRadius: 14, padding: 20 }}>
                <Cube size={28} style={{ color: '#38bdf8', marginBottom: 10 }} />
                <h4 className="privilege-title" style={{ margin: '0 0 6px', fontSize: 15 }}>
                  Stock Management
                </h4>
                <p className="privilege-desc" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>
                  Full authority to create, edit, update stock balances, and purge inventory items.
                </p>
              </div>
              <div className="privilege-card" style={{ borderRadius: 14, padding: 20 }}>
                <TrendUp size={28} style={{ color: '#34d399', marginBottom: 10 }} />
                <h4 className="privilege-title" style={{ margin: '0 0 6px', fontSize: 15 }}>
                  Forecast AI Parameters
                </h4>
                <p className="privilege-desc" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>
                  Permission to calibrate Moving Average algorithms and safety stock thresholds.
                </p>
              </div>
            </div>
          </div>
        )}

        {toast.visible && (
          <div
            style={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              background: toast.isError ? '#ef4444' : '#0ea5e9',
              color: '#ffffff',
              padding: '12px 26px',
              borderRadius: 9999,
              fontWeight: 700,
              fontSize: 13.5,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 10px 30px rgba(14, 165, 233, 0.4)',
              zIndex: 9999
            }}
          >
            <CheckCircle size={20} />
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
