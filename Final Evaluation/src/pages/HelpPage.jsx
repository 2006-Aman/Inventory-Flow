import { useMemo, useState } from 'react';
import {
  CaretDown,
  ChartLine,
  Database,
  EnvelopeSimple,
  Lifebuoy,
  MagnifyingGlass,
  Package,
  Question,
  ShoppingCartSimple
} from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';
import '../styles/help.css';

const QUICK_TAGS = [
  { label: 'ROP Calculation', query: 'rop' },
  { label: 'CSV Export', query: 'csv' },
  { label: 'Offline Mode', query: 'backend' },
  { label: 'Category SKU', query: 'sku' },
  { label: 'Forecast AI', query: 'forecast' }
];

const FAQ_TOPICS = [
  {
    id: 'rop',
    question: 'How is the Reorder Point (ROP) calculated for inventory items?',
    keywords: 'rop reorder point calculation trigger stock alert formula',
    answer: (
      <>
        Reorder Point is calculated using:{' '}
        <code style={{ background: '#162238', color: '#38bdf8', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>
          ROP = (Average Daily Sales × Lead Time Days) + Safety Stock
        </code>
        . When an item&apos;s current stock falls below this threshold, it automatically triggers a Reorder Alert badge.
      </>
    )
  },
  {
    id: 'backend',
    question: 'How does the React app connect to the Express + MongoDB backend?',
    keywords: 'offline server api env backend mongo render cors jwt',
    answer: (
      <>
        The frontend reads <code style={{ background: '#162238', color: '#38bdf8', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>VITE_API_URL</code> from <code style={{ background: '#162238', color: '#38bdf8', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>.env</code> (either the Render deployment or local CE-2 on port 5000) and automatically attaches your JWT Bearer token on protected requests.
      </>
    )
  },
  {
    id: 'sku',
    question: 'How do automatic Category SKU codes work?',
    keywords: 'sku category automatic prefix add product code',
    answer: (
      <>
        On the Add Product page, selecting or typing a Category (e.g. <em>Electronics</em>, <em>Groceries</em>, <em>Frozen Foods</em>) automatically generates a category-prefixed SKU (such as{' '}
        <code style={{ background: '#162238', color: '#38bdf8', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>ELE-1042</code> or{' '}
        <code style={{ background: '#162238', color: '#38bdf8', padding: '3px 10px', borderRadius: 6, fontWeight: 700 }}>GROC-2085</code>).
      </>
    )
  },
  {
    id: 'csv',
    question: 'How do I export my sales and business reports?',
    keywords: 'export csv sales reports download ledger excel',
    answer: (
      <>
        Open either the <strong>Sales History</strong> or <strong>Reports</strong> page and click the &quot;Export CSV&quot; button located at the top right. A downloadable CSV file containing your formatted data will be generated instantly.
      </>
    )
  },
  {
    id: 'forecast',
    question: 'How does the Moving Average Forecast Engine work?',
    keywords: 'forecast moving average 7d 14d demand prediction engine',
    answer: (
      <>
        The forecast engine analyzes your recent 7-day or 14-day sales velocity to calculate average daily sales trends and project expected stock depletion dates, helping you restock before running out.
      </>
    )
  }
];

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState(['rop']);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FAQ_TOPICS;
    return FAQ_TOPICS.filter((item) =>
      `${item.question} ${item.keywords}`.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const toggleFaq = (id) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <MainLayout title="Help & Support">
      <div>
        {/* HERO HELP BANNER */}
        <div className="help-glass-card" style={{ marginBottom: 28, padding: '40px 32px', textAlign: 'center' }}>
          <Lifebuoy size={52} style={{ color: '#38bdf8', marginBottom: 14 }} />
          <h2 style={{ margin: '0 0 8px', fontSize: 28, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
            How can we help you today?
          </h2>
          <p style={{ margin: '0 auto 24px', fontSize: 14.5, color: '#94a3b8', maxWidth: 600, lineHeight: 1.6 }}>
            Search our knowledge base for instant answers on Reorder Point formulas, CSV exports, forecast models, and API configuration.
          </p>

          <div style={{ position: 'relative', maxWidth: 560, margin: '0 auto 18px' }}>
            <MagnifyingGlass
              size={20}
              style={{ position: 'absolute', left: 20, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}
            />
            <input
              type="text"
              className="help-search-input"
              placeholder="Type a keyword (e.g. ROP, CSV, backend, SKU)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag.query}
                type="button"
                className={`tag-pill${searchQuery.toLowerCase().trim() === tag.query ? ' active' : ''}`}
                onClick={() => setSearchQuery((prev) => (prev === tag.query ? '' : tag.query))}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>

        {/* HELP CATEGORIES GRID */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20, marginBottom: 32 }}>
          <div className="help-cat-card" onClick={() => setSearchQuery('sku')}>
            <Package size={36} style={{ color: '#38bdf8', marginBottom: 16, display: 'block' }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 800, color: '#ffffff' }}>Inventory Operations</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#8b949e', lineHeight: 1.55 }}>
              Guides on adding new stock items, editing product details, and setting category SKU prefixes.
            </p>
          </div>

          <div className="help-cat-card" onClick={() => setSearchQuery('csv')}>
            <ShoppingCartSimple size={36} style={{ color: '#34d399', marginBottom: 16, display: 'block' }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 800, color: '#ffffff' }}>Sales &amp; Ledger</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#8b949e', lineHeight: 1.55 }}>
              How to record customer sales, view sales history logs, and generate formatted CSV exports.
            </p>
          </div>

          <div className="help-cat-card" onClick={() => setSearchQuery('forecast')}>
            <ChartLine size={36} style={{ color: '#a855f7', marginBottom: 16, display: 'block' }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 800, color: '#ffffff' }}>Forecast AI Engine</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#8b949e', lineHeight: 1.55 }}>
              Learn about Moving Average 7d/14d math, Reorder Point (ROP) triggers, and safety stock buffers.
            </p>
          </div>

          <div className="help-cat-card" onClick={() => setSearchQuery('backend')}>
            <Database size={36} style={{ color: '#f59e0b', marginBottom: 16, display: 'block' }} />
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 800, color: '#ffffff' }}>Data &amp; Backups</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#8b949e', lineHeight: 1.55 }}>
              Exporting JSON database snapshots, restoring backups, and configuring backend API URLs.
            </p>
          </div>
        </div>

        {/* INTERACTIVE FAQ ACCORDION SECTION */}
        <div className="help-glass-card" style={{ padding: 32, marginBottom: 28 }}>
          <div
            style={{
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              paddingBottom: 18,
              marginBottom: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <h3 style={{ margin: 0, fontSize: 18.5, fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Question size={22} style={{ color: '#38bdf8' }} /> Frequently Asked Questions
            </h3>
            <span
              style={{
                fontSize: 12.5,
                color: '#38bdf8',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                padding: '5px 14px',
                borderRadius: 9999,
                fontWeight: 700
              }}
            >
              {searchQuery.trim() ? `${filteredFaqs.length} Topic${filteredFaqs.length === 1 ? '' : 's'} Found` : 'Showing All Topics'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filteredFaqs.map((faq) => {
              const isOpen = openIds.includes(faq.id);
              return (
                <div key={faq.id} className={`faq-accordion-item${isOpen ? ' active' : ''}`}>
                  <div className="faq-accordion-head" onClick={() => toggleFaq(faq.id)}>
                    <h4>{faq.question}</h4>
                    <CaretDown size={20} className="faq-caret" />
                  </div>
                  <div className="faq-accordion-body">{faq.answer}</div>
                </div>
              );
            })}
            {filteredFaqs.length === 0 && (
              <p style={{ color: '#94a3b8', fontSize: 14, margin: 0 }}>
                No matching help topics found for &quot;{searchQuery}&quot;.
              </p>
            )}
          </div>
        </div>

        {/* CONTACT SUPPORT BOX */}
        <div className="help-support-box">
          <div>
            <h4 style={{ margin: '0 0 6px', fontSize: 16.5, color: '#ffffff', fontWeight: 800 }}>
              Still need assistance?
            </h4>
            <p style={{ margin: 0, fontSize: 13.5, color: '#8b949e' }}>
              Our technical support team is available 24/7 to assist with your inventory setup.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <a
              href="mailto:support@inventoryflow.com"
              className="btn-save"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 10, padding: '11px 26px', fontSize: 14 }}
            >
              <EnvelopeSimple size={18} /> Contact Support
            </a>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
