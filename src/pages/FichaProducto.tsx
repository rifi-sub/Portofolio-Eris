import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { portfolioApi } from '../services/portfolioApi';
import type { Product } from '../types';
import { ShoppingBag } from 'lucide-react';
import { ProductGallery } from '../components/shop/ProductGallery';
import { ProductReviews } from '../components/shop/ProductReviews';
import { useCart } from '../shop/CartContext';
import { parseProductDetails } from '../utils/productDetails';

export const FichaProducto: React.FC = () => {
  const { productoSlug } = useParams<{ productoSlug: string }>();
  const [producto, setProducto] = useState<Product | null>(null);
  const { addItem } = useCart();

  useEffect(() => {
    if (productoSlug) {
      portfolioApi.getProductBySlug(productoSlug).then((data) => {
        if (data) setProducto(data);
      });
    }
  }, [productoSlug]);

  if (!producto) {
    return <div className="page-container"><div style={{ padding: '4rem', textAlign: 'center', color: '#5c5247' }}>Cargando producto...</div></div>;
  }

  const { config: detailsConfig } = parseProductDetails(producto.details, producto.isDigital);

  return (
    <div className="page-container">
      <div className="section-wrapper">
        {/* Back Link */}
        <Link to="/tienda" className="link-gold" style={{ marginBottom: '2rem', display: 'inline-flex' }}>
          <span>← VOLVER A LA TIENDA</span>
        </Link>

        {/* Product Details Grid */}
        <div className="im-resp-2col-wide" style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 'clamp(1.5rem, 4vw, 3.5rem)', alignItems: 'start' }}>
          {/* Product Image Gallery */}
          <ProductGallery title={producto.title} coverImage={producto.coverImage} media={producto.media} />

          {/* Product Information */}
          <div style={{ minWidth: 0 }}>
            <span className="section-subtitle">{producto.category}</span>
            <h1 className="page-title" style={{ fontSize: 'clamp(1.65rem, 6vw, 2.75rem)', marginBottom: '1rem' }}>
              {producto.title}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
              <span style={{ fontFamily: 'var(--font-cinzel)', fontSize: '2rem', color: '#1a1510', fontWeight: 600 }}>
                {producto.price.toFixed(2)} €
              </span>
              <span className="badge-gold">
                {(producto.stock ?? 1) > 0 ? 'EN STOCK / LISTO PARA ENVÍO' : 'AGOTADO'}
              </span>
            </div>

            <div className="star-ornament" style={{ margin: '1.25rem 0' }}>
              <span className="star-symbol">✦</span>
            </div>

            <p style={{ fontSize: '12px', color: '#5c5247', lineHeight: 1.8, marginBottom: '2rem' }}>
              {producto.description}
            </p>

            {/* Specifications */}
            {detailsConfig.items.length > 0 && (
              <div style={{ background: '#ffffff', border: '1px solid rgba(197, 160, 89, 0.25)', padding: '1.25rem', marginBottom: '2rem' }}>
                <h4 style={{ fontFamily: 'var(--font-cinzel)', fontSize: '11px', letterSpacing: '0.2em', color: '#C5A059', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                  {detailsConfig.title || 'DETALLES DE LA OBRA'}
                </h4>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '11px', color: '#5c5247', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {detailsConfig.items.map((item, idx) => (
                    <li key={idx}>
                      •{' '}
                      {item.label && item.value ? (
                        <>
                          <strong>{item.label}:</strong> {item.value}
                        </>
                      ) : item.label ? (
                        <strong>{item.label}</strong>
                      ) : (
                        item.value
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Purchase CTA */}
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
               <button className="btn-gold-primary" style={{ flex: '1 1 200px' }} onClick={() => { addItem(producto); alert('Producto añadido a la cesta'); }}>
                <ShoppingBag size={16} />
                <span>AÑADIR A LA CESTA</span>
              </button>
              <Link to="/contacto" className="btn-gold-outline" style={{ flex: '1 1 180px' }}>
                <span>CONSULTAR ENCARGO</span>
              </Link>
            </div>
          </div>
        </div>
        <ProductReviews reviews={producto.reviews} average={producto.averageRating} count={producto.reviewCount} />
      </div>
    </div>
  );
};
