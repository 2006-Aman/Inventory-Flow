import { Link } from 'react-router-dom';
import { Code, Cube } from '@phosphor-icons/react';
import MainLayout from '../components/MainLayout.jsx';

export default function ComingSoonPage({ title, owner = 'Person 2', sourceFile }) {
  return (
    <MainLayout title={title}>
      <div className="handoff-card">
        <div className="handoff-badge">
          <Code size={16} />
          <span>{owner} Module</span>
        </div>
        <h2>{title}</h2>
        <p>
          This route is wired into the shared React router and layout shell.
          {sourceFile ? ` Ready to port from CE-1/${sourceFile}.` : ''}
        </p>
        <div className="handoff-actions">
          <Link to="/inventory" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            <Cube size={16} /> Open Inventory
          </Link>
          <Link to="/add-product" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
            Add Product
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}
