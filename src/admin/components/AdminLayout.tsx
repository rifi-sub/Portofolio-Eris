import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Image,
  Package,
  Wrench,
  FolderKanban,
  LogOut,
  ExternalLink,
  MessageSquare,
  ClipboardList,
  ListTree,
  ShoppingCart,
  Menu,
  X
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAdminAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { label: 'Proyectos Profesionales', path: '/admin/projects', icon: FolderKanban },
    { label: 'Galería Ilustraciones', path: '/admin/illustrations', icon: Image },
    { label: 'Categorías Galería', path: '/admin/gallery-categories', icon: ListTree },
    { label: 'Seguimiento Encargos', path: '/admin/commissions', icon: ClipboardList },
    { label: 'Editor de Páginas', path: '/admin/content', icon: FileText },
    { label: 'Servicios', path: '/admin/services', icon: Wrench },
    { label: 'Tienda (Productos)', path: '/admin/products', icon: Package },
    { label: 'Categorías Tienda', path: '/admin/categories', icon: ListTree },
    { label: 'Pedidos', path: '/admin/orders', icon: ShoppingCart },
    { label: 'Reseñas & Opiniones', path: '/admin/reviews', icon: MessageSquare },
    { label: 'Biblioteca de Medios', path: '/admin/media', icon: Image }
  ];

  return (
    <div className="im-admin-shell">
      {/* Mobile Sticky Top Header (< 960px) */}
      <div className="im-admin-mobile-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={drawerOpen ? 'Cerrar menú' : 'Abrir menú de administración'}
            style={{
              background: 'rgba(197,160,89,0.12)',
              border: '1px solid rgba(197,160,89,0.45)',
              borderRadius: '6px',
              color: '#F3D89D',
              padding: '0.45rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {drawerOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div
            style={{
              width: '32px',
              height: '32px',
              border: '1px solid rgba(197,160,89,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(197,160,89,0.1)',
              color: '#F3D89D',
              fontFamily: 'var(--font-serif, serif)',
              fontWeight: 700,
              fontSize: '0.85rem',
              flexShrink: 0
            }}
          >
            IM
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.85rem', color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', letterSpacing: '0.08em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              ADMIN PANEL
            </div>
            <div style={{ fontSize: '10px', color: '#A3998D', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.email || 'admin'}
            </div>
          </div>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.45rem 0.65rem',
            borderRadius: '6px',
            backgroundColor: 'rgba(197,160,89,0.12)',
            color: '#F3D89D',
            textDecoration: 'none',
            fontSize: '0.75rem',
            border: '1px solid rgba(197,160,89,0.3)',
            whiteSpace: 'nowrap',
            flexShrink: 0
          }}
        >
          <span>Web</span>
          <ExternalLink size={13} />
        </a>
      </div>

      {/* Dark Backdrop when drawer is open on mobile */}
      {drawerOpen && (
        <div
          className="im-admin-backdrop"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR / MOBILE DRAWER */}
      <aside className={`im-admin-sidebar ${drawerOpen ? 'open' : ''}`}>
        <div>
          {/* Logo Brand Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              marginBottom: '2rem',
              paddingBottom: '1rem',
              borderBottom: '1px solid rgba(197,160,89,0.2)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  border: '1px solid rgba(197,160,89,0.6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(197,160,89,0.1)',
                  color: '#F3D89D',
                  fontFamily: 'var(--font-serif, serif)',
                  fontWeight: 700,
                  flexShrink: 0
                }}
              >
                IM
              </div>
              <div style={{ minWidth: 0 }}>
                <h1 style={{ margin: 0, fontSize: '0.95rem', color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', letterSpacing: '0.1em' }}>
                  ADMIN PANEL
                </h1>
                <span style={{ fontSize: '10px', color: '#9A7B42', letterSpacing: '0.15em' }}>ILUSTRÍSIMA MAESTRA</span>
              </div>
            </div>

            <button
              type="button"
              className="im-admin-drawer-close"
              onClick={() => setDrawerOpen(false)}
              aria-label="Cerrar barra lateral"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    transition: 'all 0.2s',
                    backgroundColor: isActive ? 'rgba(197,160,89,0.15)' : 'transparent',
                    color: isActive ? '#F3D89D' : '#A3998D',
                    borderLeft: isActive ? '3px solid #C5A059' : '3px solid transparent'
                  }}
                >
                  <Icon size={18} color={isActive ? '#F3D89D' : '#A3998D'} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '1rem', marginTop: '1.5rem', borderTop: '1px solid rgba(197,160,89,0.2)' }}>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.65rem 0.85rem',
              borderRadius: '6px',
              backgroundColor: 'rgba(255,255,255,0.03)',
              color: '#C5A059',
              textDecoration: 'none',
              fontSize: '0.8rem',
              border: '1px solid rgba(197,160,89,0.2)'
            }}
          >
            <span>Ver Web Pública</span>
            <ExternalLink size={14} />
          </a>

          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 0.85rem',
              borderRadius: '6px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#f87171',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              cursor: 'pointer',
              fontSize: '0.8rem',
              fontWeight: 500
            }}
          >
            <LogOut size={16} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="im-admin-main">
        {/* Top bar info (Desktop) */}
        <header
          className="im-admin-desktop-topbar"
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            marginBottom: '2rem',
            paddingBottom: '1rem',
            borderBottom: '1px solid rgba(197,160,89,0.15)'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#A3998D' }}>
            Conectado como <strong style={{ color: '#F3D89D' }}>{user?.email || 'admin'}</strong>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
};
