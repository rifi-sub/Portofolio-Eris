import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { useCart } from '../../shop/CartContext';
import './Header.css';

export const Header: React.FC = () => {
  const location = useLocation();
  const { totalItems } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // On Home page, Home.tsx renders its own standalone overlay navbar
  if (location.pathname === '/') return null;

  const isActive = (path: string) => {
    if (path === '/proyectos' && (location.pathname === '/proyectos' || location.pathname.startsWith('/proyectos/'))) return true;
    if (path === '/portfolio' && (location.pathname === '/portfolio' || location.pathname === '/galeria')) return true;
    if (path === '/servicios' && (location.pathname === '/servicios' || location.pathname.startsWith('/servicios/'))) return true;
    if (path === '/tienda' && (location.pathname === '/tienda' || location.pathname.startsWith('/tienda/'))) return true;
    if (path === '/sobre-mi' && location.pathname === '/sobre-mi') return true;
    if (path === '/contacto' && location.pathname === '/contacto') return true;
    return location.pathname === path;
  };

  const navLinks = [
    { label: 'Projects', path: '/proyectos' },
    { label: 'Gallery', path: '/portfolio' },
    { label: 'Servicios', path: '/servicios' },
    { label: 'Tienda', path: '/tienda' },
    { label: 'About', path: '/sobre-mi' },
    { label: 'Contact', path: '/contacto' },
  ];

  return (
    <header className="im-header">
      {/* Brand Logo & Name */}
      <Link to="/" className="im-logo-link">
        <img src="/botanical-logo.png" alt="Logo" className="im-logo-icon" />
        <span className="im-logo-text">ILUSTRÍSIMA MAESTRA</span>
      </Link>

      {/* Desktop Navigation Links */}
      <nav className="im-desktop-nav">
        {navLinks.map((link, idx) => (
          <React.Fragment key={link.path}>
            <Link
              to={link.path}
              className={`im-nav-item ${isActive(link.path) ? 'active' : ''}`}
            >
              {link.label}
            </Link>
            {idx < navLinks.length - 1 && (
              <span className="im-nav-separator">/</span>
            )}
          </React.Fragment>
        ))}
      </nav>

      {/* Header Actions */}
      <div className="im-header-actions">
        <Link to="/cesta" aria-label="Cesta" className="im-cart-btn">
          <ShoppingBag size={20} />
          {totalItems > 0 && <span className="im-cart-badge">{totalItems}</span>}
        </Link>

        {/* Mobile Hamburger Toggle */}
        <button
          className="im-mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="im-mobile-drawer">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`im-mobile-nav-link ${isActive(link.path) ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span>{link.label}</span>
              <span>→</span>
            </Link>
          ))}
        </div>
      )}
    </header>
  );
};
