import React, { useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';

export const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const update = async (id: string, status: string) => {
    try {
      await adminApi.updateOrderStatus(id, { status });
      load();
    } catch (e: any) {
      alert(e.message || 'Error al actualizar pedido');
    }
  };

  return (
    <div>
      <h1 style={{ color: '#F3D89D', margin: 0, fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(1.35rem, 4vw, 2rem)' }}>Pedidos de tienda</h1>
      <p style={{ color: '#A3998D', margin: '0.5rem 0 2rem' }}>Gestiona pedidos recibidos desde la cesta.</p>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#A3998D' }}>Cargando pedidos...</div>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#A3998D', background: '#12100E', border: '1px solid rgba(197,160,89,0.2)', borderRadius: '8px' }}>
          No hay pedidos registrados en este momento.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {orders.map(order => (
            <article key={order.id} style={{ background: '#12100E', border: '1px solid rgba(197,160,89,.25)', padding: 'clamp(1rem, 3vw, 1.25rem)', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <strong style={{ color: '#F3D89D', wordBreak: 'break-all' }}>{order.orderNumber}</strong>
                <span style={{ color: '#C5A059', fontWeight: 600 }}>{order.totalAmount?.toFixed?.(2) ?? order.totalAmount} €</span>
              </div>
              <p style={{ color: '#E5D6C5', margin: '.5rem 0 .4rem', wordBreak: 'break-word' }}>{order.customerName} · {order.customerEmail}</p>
              <ul style={{ color: '#A3998D', fontSize: 13, margin: '0 0 1rem', paddingLeft: '1.2rem' }}>
                {(order.items || []).map((item: any) => (
                  <li key={item.id}>{item.quantity} × {item.title}</li>
                ))}
              </ul>
              <select
                value={order.status}
                onChange={event => update(order.id, event.target.value)}
                style={{ width: '100%', maxWidth: '260px', padding: '.55rem', background: '#090807', color: '#fff', border: '1px solid rgba(197,160,89,.4)', borderRadius: '4px' }}
              >
                <option value="PENDING">Pendiente</option>
                <option value="PROCESSING">En preparación</option>
                <option value="SHIPPED">Enviado</option>
                <option value="COMPLETED">Completado</option>
                <option value="CANCELLED">Cancelado</option>
              </select>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
