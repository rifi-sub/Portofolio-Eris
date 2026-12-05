import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Save, X, ArrowUp, ArrowDown } from 'lucide-react';
import { adminApi } from '../services/adminApi';
import type { GalleryCategory } from '../../types';

export const AdminGalleryCategories: React.FC = () => {
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCategory, setEditingCategory] = useState<Partial<GalleryCategory> | null>(null);

  // Modal to confirm category deletion and optionally reassign illustrations
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    category: GalleryCategory | null;
    reassignTo: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    category: null,
    reassignTo: '',
    isDeleting: false
  });

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getGalleryCategories();
      const list = Array.isArray(data) ? data : [];
      list.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
      setCategories(list);
    } catch (e) {
      console.error('Error al cargar categorías de galería:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name) return;

    try {
      if (editingCategory.id) {
        await adminApi.updateGalleryCategory(editingCategory.id, editingCategory);
      } else {
        await adminApi.createGalleryCategory({
          ...editingCategory,
          order: categories.length
        });
      }
      setEditingCategory(null);
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Error al guardar categoría');
    }
  };

  const handleOpenDelete = (cat: GalleryCategory) => {
    const otherCats = categories.filter((c) => c.id !== cat.id);
    setDeleteModal({
      isOpen: true,
      category: cat,
      reassignTo: otherCats.length > 0 ? otherCats[0].id : '',
      isDeleting: false
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal.category) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      await adminApi.deleteGalleryCategory(deleteModal.category.id, deleteModal.reassignTo);
      setDeleteModal({ isOpen: false, category: null, reassignTo: '', isDeleting: false });
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Error al eliminar categoría');
      setDeleteModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  const moveCategory = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);

    const reordered = next.map((cat, idx) => ({ ...cat, order: idx }));
    setCategories(reordered);

    try {
      await adminApi.reorderGalleryCategories(reordered.map((c) => ({ id: c.id, order: c.order })));
    } catch (err) {
      console.error('Error al reordenar categorías:', err);
      fetchCategories();
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: '#F3D89D', margin: 0, fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(1.35rem, 4vw, 2rem)' }}>
            Categorías de la Galería
          </h1>
          <p style={{ color: '#A3998D', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
            Crea, edita, reordena y elimina las secciones de ilustraciones del portfolio.
          </p>
        </div>

        <button
          onClick={() => setEditingCategory({ name: '', slug: '', active: true })}
          style={{
            padding: '0.75rem 1.25rem',
            backgroundColor: '#C5A059',
            border: 'none',
            borderRadius: '6px',
            color: '#090807',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Plus size={18} /> Nueva Categoría
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#A3998D' }}>
          Cargando categorías de galería...
        </div>
      ) : categories.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', backgroundColor: '#141210', border: '1px dashed rgba(197,160,89,0.3)', borderRadius: '8px' }}>
          <p style={{ color: '#E5D6C5', margin: '0 0 1rem 0' }}>No hay categorías de galería creadas.</p>
          <button
            onClick={() => setEditingCategory({ name: '', slug: '', active: true })}
            style={{ padding: '0.65rem 1.25rem', backgroundColor: '#C5A059', color: '#000', border: 'none', borderRadius: '4px', fontWeight: 600, cursor: 'pointer' }}
          >
            Crear la primera categoría
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {categories.map((cat, idx) => (
            <div
              key={cat.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                padding: '1rem 1.25rem',
                backgroundColor: '#141210',
                border: '1px solid rgba(197,160,89,0.25)',
                borderRadius: '8px',
                transition: 'all 0.2s ease'
              }}
            >
              {/* Left Order & Title */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <button
                    onClick={() => moveCategory(idx, 'up')}
                    disabled={idx === 0}
                    style={{ background: 'none', border: 'none', color: idx === 0 ? '#444' : '#C5A059', cursor: idx === 0 ? 'default' : 'pointer', padding: 0 }}
                    title="Subir posición"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    onClick={() => moveCategory(idx, 'down')}
                    disabled={idx === categories.length - 1}
                    style={{ background: 'none', border: 'none', color: idx === categories.length - 1 ? '#444' : '#C5A059', cursor: idx === categories.length - 1 ? 'default' : 'pointer', padding: 0 }}
                    title="Bajar posición"
                  >
                    <ArrowDown size={15} />
                  </button>
                </div>

                <div>
                  <h3 style={{ margin: 0, color: '#F3D89D', fontSize: '1.05rem', fontFamily: 'var(--font-serif, serif)' }}>
                    {cat.name}
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: '#A3998D' }}>
                    slug: <code>{cat.slug}</code>
                    {cat._count?.illustrations !== undefined && ` · ${cat._count.illustrations} ilustraciones`}
                  </span>
                </div>
              </div>

              {/* Right Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.8rem', color: cat.active ? '#34D399' : '#F87171', backgroundColor: 'rgba(255,255,255,0.04)', padding: '0.2rem 0.6rem', borderRadius: '4px' }}>
                  {cat.active ? 'Visible' : 'Oculta'}
                </span>

                <button
                  onClick={() => setEditingCategory({ ...cat })}
                  style={{
                    backgroundColor: 'rgba(197,160,89,0.15)',
                    border: '1px solid rgba(197,160,89,0.3)',
                    color: '#F3D89D',
                    padding: '0.45rem',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                  title="Editar categoría"
                >
                  <Edit2 size={16} />
                </button>

                <button
                  onClick={() => handleOpenDelete(cat)}
                  style={{
                    backgroundColor: 'rgba(239,68,68,0.15)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    color: '#f87171',
                    padding: '0.45rem',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                  title="Eliminar categoría"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / Create Modal */}
      {editingCategory && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            style={{
              backgroundColor: '#141210',
              border: '1px solid rgba(197,160,89,0.4)',
              borderRadius: '10px',
              width: '100%',
              maxWidth: '480px',
              maxHeight: '92dvh',
              overflowY: 'auto',
              padding: 'clamp(1rem, 3.5vw, 2rem)',
              boxSizing: 'border-box'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)' }}>
                {editingCategory.id ? 'Editar Categoría' : 'Nueva Categoría'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                style={{ background: 'none', border: 'none', color: '#A3998D', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Nombre de la Categoría *
                </label>
                <input
                  required
                  type="text"
                  placeholder="Ej: Character Design, Editorial, Sketches..."
                  value={editingCategory.name || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    backgroundColor: '#090807',
                    border: '1px solid rgba(197,160,89,0.3)',
                    borderRadius: '6px',
                    color: '#ffffff',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Slug (Identificador URL)
                </label>
                <input
                  type="text"
                  placeholder="Se genera automáticamente si se deja vacío"
                  value={editingCategory.slug || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, slug: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    backgroundColor: '#090807',
                    border: '1px solid rgba(197,160,89,0.3)',
                    borderRadius: '6px',
                    color: '#ffffff',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <input
                  type="checkbox"
                  id="catActiveCheck"
                  checked={editingCategory.active !== false}
                  onChange={(e) => setEditingCategory({ ...editingCategory, active: e.target.checked })}
                  style={{ accentColor: '#C5A059', width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="catActiveCheck" style={{ color: '#E5D6C5', fontSize: '0.9rem', cursor: 'pointer' }}>
                  Visible en el menú de la galería
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  style={{
                    padding: '0.75rem 1.25rem',
                    backgroundColor: '#1E1B18',
                    border: '1px solid rgba(163,153,141,0.3)',
                    borderRadius: '6px',
                    color: '#A3998D',
                    cursor: 'pointer'
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: '#C5A059',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#090807',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <Save size={16} /> Guardar Categoría
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && deleteModal.category && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            style={{
              backgroundColor: '#141210',
              border: '1px solid rgba(239, 68, 68, 0.45)',
              borderRadius: '10px',
              width: '100%',
              maxWidth: '480px',
              maxHeight: '92dvh',
              overflowY: 'auto',
              padding: 'clamp(1rem, 3.5vw, 2rem)',
              boxSizing: 'border-box'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ef4444'
                }}
              >
                <Trash2 size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', fontSize: '1.25rem' }}>
                  Eliminar Categoría
                </h3>
                <span style={{ fontSize: '0.85rem', color: '#A3998D' }}>Galería de Ilustraciones</span>
              </div>
            </div>

            <p style={{ color: '#E5D6C5', fontSize: '0.95rem', lineHeight: 1.5, margin: '0 0 1.25rem 0' }}>
              ¿Estás seguro de que deseas eliminar la categoría{' '}
              <strong style={{ color: '#F3D89D', backgroundColor: 'rgba(197,160,89,0.15)', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                «{deleteModal.category.name}»
              </strong>
              ?
            </p>

            {categories.filter((c) => c.id !== deleteModal.category?.id).length > 0 && (
              <div
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1.5rem'
                }}
              >
                <label style={{ display: 'block', color: '#FBBF24', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                  Reasignar las ilustraciones de esta categoría a:
                </label>
                <select
                  value={deleteModal.reassignTo}
                  onChange={(e) => setDeleteModal((prev) => ({ ...prev, reassignTo: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    backgroundColor: '#090807',
                    border: '1px solid rgba(197,160,89,0.4)',
                    borderRadius: '6px',
                    color: '#ffffff',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">-- Sin categoría asignada --</option>
                  {categories
                    .filter((c) => c.id !== deleteModal.category?.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button
                type="button"
                disabled={deleteModal.isDeleting}
                onClick={() => setDeleteModal({ isOpen: false, category: null, reassignTo: '', isDeleting: false })}
                style={{
                  padding: '0.65rem 1.25rem',
                  backgroundColor: '#1E1B18',
                  border: '1px solid rgba(163,153,141,0.3)',
                  borderRadius: '6px',
                  color: '#A3998D',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleteModal.isDeleting}
                onClick={handleConfirmDelete}
                style={{
                  padding: '0.65rem 1.25rem',
                  backgroundColor: '#DC2626',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  opacity: deleteModal.isDeleting ? 0.7 : 1
                }}
              >
                {deleteModal.isDeleting ? 'Eliminando...' : 'Eliminar Categoría'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
