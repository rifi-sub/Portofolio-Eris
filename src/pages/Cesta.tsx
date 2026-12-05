import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../shop/CartContext';
import { getMediaUrl } from '../services/portfolioApi';

export const Cesta: React.FC = () => {
  const { items, total, updateQuantity, removeItem } = useCart();
  const [form, setForm] = React.useState({ customerName: '', customerEmail: '', customerPhone: '', address: '' });
  const [sent, setSent] = React.useState<string | null>(null);

  const submit = async () => {
    const base =
      import.meta.env.VITE_API_URL ||
      (window.location.hostname === 'localhost'
        ? 'http://localhost:5000/api/portfolio'
        : 'https://alilyback.duckdns.org/eris/api/portfolio');
    const response = await fetch(`${base}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        items: items.map((item) => ({ productId: item.product.id, quantity: item.quantity }))
      })
    });
    const data = await response.json();
    if (!response.ok) return alert(data.error || 'No se pudo crear el pedido');
    setSent(`Pedido ${data.orderNumber} recibido. Te contactaremos para confirmar el pago y el envío.`);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '0.75rem 0.9rem',
    border: '1px solid rgba(197, 160, 89, 0.35)',
    background: '#faf8f5',
    fontSize: '13px',
    color: '#1a1510',
    boxSizing: 'border-box',
    outline: 'none'
  };

  return (
    <div className="page-container">
      <div className="section-wrapper">
        <span className="section-subtitle">TU SELECCIÓN</span>
        <h1 className="page-title">CESTA</h1>
        {sent ? (
          <div className="im-card-pad-lg" style={{ background: '#fff', border: '1px solid rgba(197,160,89,0.3)', padding: '3rem', textAlign: 'center' }}>
            <h2 style={{ marginBottom: '1.25rem', fontFamily: 'var(--font-serif)' }}>{sent}</h2>
            <Link to="/tienda" className="btn-gold-primary">
              VOLVER A LA TIENDA
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="im-card-pad-lg" style={{ background: '#fff', border: '1px solid rgba(197,160,89,0.3)', padding: '3rem', textAlign: 'center' }}>
            <p style={{ marginBottom: '1.25rem' }}>Tu cesta está vacía.</p>
            <Link to="/tienda" className="btn-gold-primary">
              EXPLORAR TIENDA
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {items.map((item) => (
              <div
                key={item.product.id}
                style={{
                  background: '#fff',
                  border: '1px solid rgba(197,160,89,0.25)',
                  padding: '1rem',
                  display: 'flex',
                  gap: '1rem',
                  alignItems: 'center',
                  flexWrap: 'wrap'
                }}
              >
                <img
                  src={getMediaUrl(item.product.coverImage)}
                  alt={item.product.title}
                  style={{ width: 76, height: 76, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                  <strong style={{ display: 'block', wordBreak: 'break-word' }}>{item.product.title}</strong>
                  <div style={{ color: '#5c5247', marginTop: '0.2rem' }}>{item.product.price.toFixed(2)} €</div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    aria-label={`Cantidad de ${item.product.title}`}
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.product.id, Number(e.target.value))}
                    style={{ width: 70, padding: '.5rem', border: '1px solid rgba(197,160,89,0.35)', boxSizing: 'border-box' }}
                  />
                  <button onClick={() => removeItem(item.product.id)} className="btn-gold-outline" style={{ padding: '0.6rem 1rem' }}>
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
            <div className="im-card-pad" style={{ background: '#fff', border: '1px solid rgba(197,160,89,0.25)', padding: '1.5rem' }}>
              <strong style={{ fontSize: '1.15rem', fontFamily: 'var(--font-cinzel)' }}>Total: {total.toFixed(2)} €</strong>
              <div style={{ display: 'grid', gap: '.75rem', marginTop: '1rem', maxWidth: 500 }}>
                <input style={inputStyle} placeholder="Nombre completo" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
                <input style={inputStyle} type="email" placeholder="Email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} />
                <input style={inputStyle} placeholder="Teléfono" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
                <input style={inputStyle} placeholder="Dirección de envío" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                <button className="btn-gold-primary" onClick={submit} style={{ width: '100%' }}>
                  ENVIAR PEDIDO
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
