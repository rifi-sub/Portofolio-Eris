import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Save, Trash2, X } from 'lucide-react';
import { adminApi } from '../services/adminApi';

export const AdminCategories: React.FC = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = (editing.name || '').trim();
    if (!trimmedName) return;
    const payload = {
      name: trimmedName,
      slug: (editing.slug || '').trim(),
      description: editing.description ?? null,
      active: editing.active !== false,
      order: Number(editing.order) || 0
    };
    try {
      if (editing.id) await adminApi.updateCategory(editing.id, payload);
      else await adminApi.createCategory(payload);
      setEditing(null);
      load();
    } catch (e: any) {
      alert(e.message || 'Error al guardar categoría');
    }
  };

  const remove = async (id: string) => {
    if (confirm('¿Eliminar esta categoría?')) {
      try {
        await adminApi.deleteCategory(id);
        load();
      } catch (error: any) {
        alert(error.message);
      }
    }
  };

  const reorder = async (from: number, to: number) => {
    const next = [...categories];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setCategories(next);
    await adminApi.reorderCategories(next.map((category, order) => ({ id: category.id, order })));
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: '#F3D89D', margin: 0, fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(1.35rem, 4vw, 2rem)' }}>Categorías de tienda</h1>
          <p style={{ color: '#A3998D' }}>Organiza y publica las secciones del catálogo.</p>
        </div>
        <button
          onClick={() => setEditing({ name: '', slug: '', active: true, order: categories.length })}
          style={{ padding: '.7rem 1rem', background: '#C5A059', border: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, color: '#0A0D14', borderRadius: '4px' }}
        >
          <Plus size={16} /> Nueva categoría
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#A3998D' }}>Cargando categorías...</div>
      ) : categories.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#A3998D', background: '#12100E', border: '1px solid rgba(197,160,89,0.2)', borderRadius: '8px' }}>
          No hay categorías creadas aún. Pulsa en "Nueva categoría" para crear una.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '.6rem' }}>
          {categories.map((category, index) => (
            <div
              key={category.id}
              draggable
              onDragStart={event => event.dataTransfer.setData('text/plain', String(index))}
              onDragOver={event => event.preventDefault()}
              onDrop={event => reorder(Number(event.dataTransfer.getData('text/plain')), index)}
              style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem 1rem', padding: '1rem', background: '#12100E', border: '1px solid rgba(197,160,89,.2)', borderRadius: '6px' }}
            >
              <span style={{ color: '#C5A059', cursor: 'grab' }}>☷</span>
              <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                <strong style={{ color: '#F3D89D' }}>{category.name}</strong>
                <small style={{ display: 'block', color: '#A3998D' }}>{category.slug} · {category._count?.products || 0} productos</small>
              </div>
              <span style={{ color: category.active ? '#4ade80' : '#f87171', fontSize: 12 }}>
                {category.active ? 'Visible' : 'Oculta'}
              </span>
              <button onClick={() => setEditing({ ...category })} style={{ background: 'none', border: 0, color: '#F3D89D', cursor: 'pointer' }}>
                <Edit2 size={15} />
              </button>
              <button onClick={() => remove(category.id)} style={{ background: 'none', border: 0, color: '#f87171', cursor: 'pointer' }}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.8)', display: 'grid', placeItems: 'center', padding: '1rem' }}>
          <form onSubmit={save} style={{ width: '100%', maxWidth: 480, maxHeight: '92dvh', overflowY: 'auto', background: '#12100E', padding: 'clamp(1rem, 3.5vw, 2rem)', border: '1px solid #C5A059', borderRadius: '8px', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ color: '#F3D89D', margin: 0 }}>{editing.id ? 'Editar categoría' : 'Nueva categoría'}</h2>
              <button type="button" onClick={() => setEditing(null)} style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer' }}><X /></button>
            </div>
            <label style={{ color: '#C5A059', display: 'block', marginBottom: '1rem' }}>
              Nombre
              <input required value={editing.name} onChange={event => setEditing({ ...editing, name: event.target.value })} style={{ display: 'block', width: '100%', marginTop: '.4rem', padding: '.7rem', background: '#090807', border: '1px solid rgba(197,160,89,0.3)', color: '#fff', borderRadius: '4px', boxSizing: 'border-box' }} />
            </label>
            <label style={{ color: '#C5A059', display: 'block', marginBottom: '1rem' }}>
              Slug
              <input value={editing.slug || ''} onChange={event => setEditing({ ...editing, slug: event.target.value })} style={{ display: 'block', width: '100%', marginTop: '.4rem', padding: '.7rem', background: '#090807', border: '1px solid rgba(197,160,89,0.3)', color: '#fff', borderRadius: '4px', boxSizing: 'border-box' }} />
            </label>
            <label style={{ color: '#C5A059', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={editing.active !== false} onChange={event => setEditing({ ...editing, active: event.target.checked })} />
              Visible en la tienda
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
              <button type="button" onClick={() => setEditing(null)} style={{ padding: '.7rem 1.2rem', background: 'transparent', border: '1px solid rgba(197,160,89,0.3)', color: '#A3998D', cursor: 'pointer', borderRadius: '4px' }}>Cancelar</button>
              <button type="submit" style={{ display: 'flex', alignItems: 'center', gap: '.4rem', padding: '.7rem 1.2rem', background: '#C5A059', border: 0, color: '#0A0D14', fontWeight: 600, cursor: 'pointer', borderRadius: '4px' }}>
                <Save size={16} /> Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
