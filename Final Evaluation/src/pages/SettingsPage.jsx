import { useEffect, useRef, useState } from 'react';
import {
  ArrowsCounterClockwise,
  CheckCircle,
  Clock,
  CurrencyInr,
  Database,
  DownloadSimple,
  FloppyDisk,
  GearSix,
  Lightning,
  Percent,
  ShieldCheck,
  SlidersHorizontal,
  Storefront,
  SunDim,
  Trash,
  UploadSimple,
  Warning,
  WarningOctagon
} from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import { applyTheme } from '../components/Topbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { DEFAULT_SYSTEM_SETTINGS, getSystemSettings, saveSystemSettings } from '../utils/helpers.js';
import '../styles/settings.css';

const TABS = [
  { id: 'tab-inventory', title: 'Inventory & Reorder', desc: 'Lead time & safety stock', color: 'cyan', icon: SlidersHorizontal },
  { id: 'tab-business', title: 'Business Profile', desc: 'Store name & currency', color: 'purple', icon: Storefront },
  { id: 'tab-data', title: 'Data & Backup', desc: 'Export JSON & reset', color: 'yellow', icon: Database }
];

export default function SettingsPage() {
  const { updateUser } = useAuth();
  const { refreshProducts, refreshSales } = useData();
  const importInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('tab-inventory');
  const [settings, setSettings] = useState(() => ({
    ...getSystemSettings(),
    theme: sessionStorage.getItem('theme') || getSystemSettings().theme || 'dark'
  }));
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const syncTheme = (e) => {
      if (e.detail?.theme) {
        setSettings((prev) => ({ ...prev, theme: e.detail.theme }));
      }
    };
    window.addEventListener('themechange', syncTheme);
    return () => window.removeEventListener('themechange', syncTheme);
  }, []);

  const showToast = (message, isError = false) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, isError }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const handleSave = async () => {
    const updated = {
      ...DEFAULT_SYSTEM_SETTINGS,
      ...settings,
      defaultLeadTime: Number(settings.defaultLeadTime) || 7,
      safetyStockBuffer: Number(settings.safetyStockBuffer) || 5,
      criticalLevelPercent: Number(settings.criticalLevelPercent) || 20,
      storeName: (settings.storeName || '').trim() || 'Inventory Flow Mart',
      taxRate: Number.isFinite(Number(settings.taxRate)) ? Number(settings.taxRate) : 18
    };

    saveSystemSettings(updated);
    applyTheme(updated.theme || 'dark');
    if (updated.storeName) {
      await updateUser({ organization: updated.storeName }, { syncBackend: false });
    }
    showToast('Settings & Store Preferences Saved Successfully!');
  };

  const handleThemeChange = (newTheme) => {
    setSettings((prev) => ({ ...prev, theme: newTheme }));
    applyTheme(newTheme);
  };

  const handleExportJson = async () => {
    try {
      const [prods, salesList] = await Promise.all([
        refreshProducts({ force: true }),
        refreshSales({ force: true })
      ]);

      const backupData = {
        version: '2.0',
        timestamp: new Date().toISOString(),
        settings,
        products: Array.isArray(prods) ? prods : [],
        sales: Array.isArray(salesList) ? salesList : []
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Inventory_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast('Database Backup JSON Exported!');
    } catch {
      showToast('Failed to export backup JSON.', true);
    }
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (parsed.settings) {
          saveSystemSettings(parsed.settings);
          setSettings((prev) => ({ ...prev, ...parsed.settings }));
          if (parsed.settings.theme) {
            applyTheme(parsed.settings.theme);
          }
        }
        showToast('Backup Restored Successfully!');
      } catch {
        showToast('Invalid JSON backup file format.', true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetCache = () => {
    if (!window.confirm('Are you sure you want to reset preferences cache to defaults?')) return;
    sessionStorage.removeItem('system_settings');
    setSettings({ ...DEFAULT_SYSTEM_SETTINGS });
    applyTheme('dark');
    showToast('Preferences reset to defaults!');
  };

  return (
    <MainLayout title="Settings">
      <div className="settings-page">
        <div className="settings-subheader">
          <div className="title-group">
            <h1 className="page-title">
              <GearSix size={26} /> System Settings &amp; Preferences
            </h1>
            <p className="settings-subtext">
              Configure automated reorder rules, store profile, alert thresholds, and system backups.
            </p>
          </div>

          <div className="header-actions">
            <button type="button" className="btn-save-settings" onClick={handleSave}>
              <FloppyDisk size={18} /> Save Settings
            </button>
          </div>
        </div>

        <div className="settings-layout">
          <nav className="settings-sidebar">
            {TABS.map(({ id, title, desc, color, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`settings-tab-btn${activeTab === id ? ' active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <span className={`tab-icon ${color}`}>
                  <Icon size={20} />
                </span>
                <div className="tab-text">
                  <span className="tab-title">{title}</span>
                  <span className="tab-desc">{desc}</span>
                </div>
              </button>
            ))}
          </nav>

          <div className="settings-content-card">
            {/* TAB 1: INVENTORY & REORDER */}
            {activeTab === 'tab-inventory' && (
              <div className="settings-panel active">
                <div className="panel-header">
                  <h2>
                    <SlidersHorizontal size={20} /> Inventory &amp; Reorder Parameters
                  </h2>
                  <p>Set default safety stock days, lead times, and low stock alert thresholds.</p>
                </div>

                <div className="setting-rows-list">
                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <Clock size={17} /> Default Supplier Lead Time
                      </div>
                      <div className="setting-desc">Average days taken by suppliers to fulfill restock orders.</div>
                    </div>
                    <div className="setting-control">
                      <div className="input-with-unit">
                        <input
                          type="number"
                          className="setting-input-num"
                          min="1"
                          max="90"
                          value={settings.defaultLeadTime}
                          onChange={(e) => setSettings((s) => ({ ...s, defaultLeadTime: e.target.value }))}
                        />
                        <span className="unit-tag">Days</span>
                      </div>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <ShieldCheck size={17} /> Safety Stock Buffer Days
                      </div>
                      <div className="setting-desc">Extra buffer days added to absorb unexpected demand spikes.</div>
                    </div>
                    <div className="setting-control">
                      <div className="input-with-unit">
                        <input
                          type="number"
                          className="setting-input-num"
                          min="1"
                          max="60"
                          value={settings.safetyStockBuffer}
                          onChange={(e) => setSettings((s) => ({ ...s, safetyStockBuffer: e.target.value }))}
                        />
                        <span className="unit-tag">Days</span>
                      </div>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <WarningOctagon size={17} /> Critical Level Alert Threshold
                      </div>
                      <div className="setting-desc">
                        Triggers Critical Warning when stock falls below this % of Safety Stock.
                      </div>
                    </div>
                    <div className="setting-control">
                      <div className="input-with-unit">
                        <input
                          type="number"
                          className="setting-input-num"
                          min="5"
                          max="50"
                          value={settings.criticalLevelPercent}
                          onChange={(e) => setSettings((s) => ({ ...s, criticalLevelPercent: e.target.value }))}
                        />
                        <span className="unit-tag">%</span>
                      </div>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <Lightning size={17} /> Automatic Reorder Calculations
                      </div>
                      <div className="setting-desc">Automatically calculate recommended purchase order quantities.</div>
                    </div>
                    <div className="setting-control">
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={Boolean(settings.autoReorderToggle)}
                          onChange={(e) => setSettings((s) => ({ ...s, autoReorderToggle: e.target.checked }))}
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: BUSINESS PROFILE */}
            {activeTab === 'tab-business' && (
              <div className="settings-panel active">
                <div className="panel-header">
                  <h2>
                    <Storefront size={20} /> Business Profile &amp; Store Info
                  </h2>
                  <p>Configure store branding, currency symbol, and contact details for reports.</p>
                </div>

                <div className="setting-rows-list">
                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <Storefront size={17} /> Store / Business Name
                      </div>
                      <div className="setting-desc">Appears on invoices, reports, and exported ledgers.</div>
                    </div>
                    <div className="setting-control">
                      <input
                        type="text"
                        className="setting-input-text"
                        value={settings.storeName}
                        onChange={(e) => setSettings((s) => ({ ...s, storeName: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <CurrencyInr size={17} /> System Currency Symbol
                      </div>
                      <div className="setting-desc">Currency symbol displayed across financial KPI metrics.</div>
                    </div>
                    <div className="setting-control">
                      <select
                        className="setting-select-box"
                        value={settings.currencySymbol}
                        onChange={(e) => setSettings((s) => ({ ...s, currencySymbol: e.target.value }))}
                      >
                        <option value="₹">₹ (INR - Indian Rupee)</option>
                        <option value="$">$ (USD - US Dollar)</option>
                        <option value="€">€ (EUR - Euro)</option>
                        <option value="£">£ (GBP - British Pound)</option>
                      </select>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <SunDim size={17} /> Appearance Theme
                      </div>
                      <div className="setting-desc">Choose between Sleek Dark mode or Clean Light mode.</div>
                    </div>
                    <div className="setting-control">
                      <select
                        className="setting-select-box"
                        value={settings.theme}
                        onChange={(e) => handleThemeChange(e.target.value)}
                      >
                        <option value="dark">🌙 Dark Theme (Default)</option>
                        <option value="light">☀️ Light Theme</option>
                      </select>
                    </div>
                  </div>

                  <div className="setting-row">
                    <div className="setting-info">
                      <div className="setting-title">
                        <Percent size={17} /> Default GST / Tax Rate
                      </div>
                      <div className="setting-desc">Standard tax rate applied to sales transactions.</div>
                    </div>
                    <div className="setting-control">
                      <div className="input-with-unit">
                        <input
                          type="number"
                          className="setting-input-num"
                          min="0"
                          max="30"
                          value={settings.taxRate}
                          onChange={(e) => setSettings((s) => ({ ...s, taxRate: e.target.value }))}
                        />
                        <span className="unit-tag">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: DATA & BACKUP */}
            {activeTab === 'tab-data' && (
              <div className="settings-panel active">
                <div className="panel-header">
                  <h2>
                    <Database size={20} /> System Data &amp; Backup Tools
                  </h2>
                  <p>Export complete system database to JSON, or restore from a backup file.</p>
                </div>

                <div className="data-actions-grid">
                  <div className="data-card">
                    <div className="data-card-icon cyan">
                      <DownloadSimple size={24} />
                    </div>
                    <h3>Export Database JSON</h3>
                    <p>Download full products and sales transaction history as a JSON backup file.</p>
                    <button type="button" className="btn-data-action cyan" onClick={handleExportJson}>
                      <DownloadSimple size={16} /> Export Backup JSON
                    </button>
                  </div>

                  <div className="data-card">
                    <div className="data-card-icon purple">
                      <UploadSimple size={24} />
                    </div>
                    <h3>Restore Database JSON</h3>
                    <p>Upload and restore system preferences from a JSON backup file.</p>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".json"
                      style={{ display: 'none' }}
                      onChange={handleImportJson}
                    />
                    <button
                      type="button"
                      className="btn-data-action purple"
                      onClick={() => importInputRef.current?.click()}
                    >
                      <UploadSimple size={16} /> Import Backup JSON
                    </button>
                  </div>

                  <div className="data-card">
                    <div className="data-card-icon red">
                      <Trash size={24} />
                    </div>
                    <h3>Reset Preferences</h3>
                    <p>Clear session settings cache and restore default system configuration.</p>
                    <button type="button" className="btn-data-action red" onClick={handleResetCache}>
                      <ArrowsCounterClockwise size={16} /> Reset Cache Data
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="toast-container">
          {toasts.map((t) => (
            <div key={t.id} className="toast-msg" style={t.isError ? { borderColor: '#f87171' } : undefined}>
              {t.isError ? (
                <Warning size={20} style={{ color: '#f87171', flexShrink: 0 }} />
              ) : (
                <CheckCircle size={20} style={{ color: '#34d399', flexShrink: 0 }} />
              )}
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}
