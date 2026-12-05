import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Save, X, Image as ImageIcon, ArrowUp, ArrowDown } from 'lucide-react';
import { adminApi, getMediaUrl } from '../services/adminApi';
import { MediaPickerModal } from '../components/MediaPickerModal';
import type { GalleryCategory, Illustration } from '../../types';

export const AdminIllustrations: React.FC = () => {
  const [illustrations, setIllustrations] = useState<Illustration[]>([]);
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilterCategory, setSelectedFilterCategory] = useState<string>('all');
  const [editingIllustration, setEditingIllustration] = useState<Partial<Illustration> | null>(null);
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cats, ills] = await Promise.all([
        adminApi.getGalleryCategories(),
        adminApi.getIllustrations()
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      const list = Array.isArray(ills) ? ills : [];
      list.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
      setIllustrations(list);
    } catch (e) {
      console.error('Error al cargar datos:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenNew = () => {
    const defaultCat = categories.length > 0 ? categories[0] : null;
    setEditingIllustration({
      title: '',
      subtitle: '',
      imageUrl: '/gallery/the-spring-elf.png',
      categoryId: defaultCat ? defaultCat.id : undefined,
      categoryName: defaultCat ? defaultCat.name : '',
      active: true,
      order: illustrations.length
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIllustration || !editingIllustration.title || !editingIllustration.imageUrl) {
      alert('El título y la imagen son obligatorios');
      return;
    }

    try {
      if (editingIllustration.id) {
        await adminApi.updateIllustration(editingIllustration.id, editingIllustration);
      } else {
        await adminApi.createIllustration({
          ...editingIllustration,
          order: illustrations.length
        });
      }
      setEditingIllustration(null);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Error al guardar ilustración');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`¿Eliminar la ilustración "${title}"?`)) return;
    try {
      await adminApi.deleteIllustration(id);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Error al eliminar');
    }
  };

  const moveIllustration = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= illustrations.length) return;

    const next = [...illustrations];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);

    const reordered = next.map((item, idx) => ({ ...item, order: idx }));
    setIllustrations(reordered);

    try {
      await adminApi.reorderIllustrations(reordered.map((c) => ({ id: c.id, order: c.order })));
    } catch (err) {
      console.error('Error al reordenar ilustraciones:', err);
      fetchData();
    }
  };

  const filteredIllustrations = selectedFilterCategory === 'all'
    ? illustrations
    : illustrations.filter((i) => i.categoryId === selectedFilterCategory || (i.categoryName && i.categoryName.toLowerCase() === selectedFilterCategory.toLowerCase()));

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ color: '#F3D89D', margin: 0, fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(1.35rem, 4vw, 2rem)' }}>
            Galería de Ilustraciones
          </h1>
          <p style={{ color: '#A3998D', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
            Gestiona las ilustraciones individuales y asígnalas a sus categorías correspondientes.
          </p>
        </div>

        <button
          onClick={handleOpenNew}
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
          <Plus size={18} /> Nueva Ilustración
        </button>
      </div>

      {/* Filter by Category bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.8rem', color: '#A3998D', marginRight: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Filtrar:
        </span>
        <button
          onClick={() => setSelectedFilterCategory('all')}
          style={{
            padding: '0.4rem 0.85rem',
            backgroundColor: selectedFilterCategory === 'all' ? '#C5A059' : '#141210',
            color: selectedFilterCategory === 'all' ? '#090807' : '#E5D6C5',
            border: '1px solid rgba(197,160,89,0.3)',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '0.85rem'
          }}
        >
          Todas ({illustrations.length})
        </button>
        {categories.map((cat) => {
          const count = illustrations.filter((i) => i.categoryId === cat.id || (i.categoryName && i.categoryName.toLowerCase() === cat.name.toLowerCase())).length;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedFilterCategory(cat.id)}
              style={{
                padding: '0.4rem 0.85rem',
                backgroundColor: selectedFilterCategory === cat.id ? '#C5A059' : '#141210',
                color: selectedFilterCategory === cat.id ? '#090807' : '#E5D6C5',
                border: '1px solid rgba(197,160,89,0.3)',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.85rem'
              }}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Grid of Illustrations */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#A3998D' }}>
          Cargando ilustraciones...
        </div>
      ) : filteredIllustrations.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', backgroundColor: '#141210', border: '1px dashed rgba(197,160,89,0.3)', borderRadius: '8px' }}>
          <p style={{ color: '#E5D6C5', margin: '0 0 1rem 0' }}>No hay ilustraciones en este filtro.</p>
          <button
            onClick={handleOpenNew}
            style={{ padding: '0.65rem 1.25rem', backgroundColor: '#C5A059', color: '#000', border: 'none', borderRadius: '4px', fontWeight: 600, cursor: 'pointer' }}
          >
            Añadir la primera obra
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '1.5rem' }}>
          {filteredIllustrations.map((ill, idx) => (
            <div
              key={ill.id}
              style={{
                backgroundColor: '#141210',
                border: '1px solid rgba(197,160,89,0.25)',
                borderRadius: '8px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              {/* Image Preview */}
              <div style={{ width: '100%', aspectRatio: '3 / 2', backgroundColor: '#090807', overflow: 'hidden', position: 'relative' }}>
                <img
                  src={getMediaUrl(ill.imageUrl)}
                  alt={ill.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    fontSize: '10px',
                    fontWeight: 600,
                    padding: '0.2rem 0.5rem',
                    borderRadius: '4px',
                    backgroundColor: ill.active ? 'rgba(52, 211, 153, 0.9)' : 'rgba(239, 68, 68, 0.9)',
                    color: '#000'
                  }}
                >
                  {ill.active ? 'VISIBLE' : 'OCULTA'}
                </span>
              </div>

              {/* Info Body */}
              <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: '11px', color: '#C5A059', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                    {ill.categoryName || ill.category?.name || 'Sin categoría'}
                  </span>
                  <h3 style={{ margin: '0.35rem 0 0 0', color: '#F3D89D', fontSize: '1.1rem', fontFamily: 'var(--font-serif, serif)' }}>
                    {ill.title}
                  </h3>
                </div>

                {/* Actions Footer */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(197,160,89,0.15)' }}>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      onClick={() => moveIllustration(idx, 'up')}
                      disabled={idx === 0}
                      style={{ background: 'none', border: 'none', color: idx === 0 ? '#444' : '#C5A059', cursor: idx === 0 ? 'default' : 'pointer', padding: '0.2rem' }}
                      title="Mover antes"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      onClick={() => moveIllustration(idx, 'down')}
                      disabled={idx === filteredIllustrations.length - 1}
                      style={{ background: 'none', border: 'none', color: idx === filteredIllustrations.length - 1 ? '#444' : '#C5A059', cursor: idx === filteredIllustrations.length - 1 ? 'default' : 'pointer', padding: '0.2rem' }}
                      title="Mover después"
                    >
                      <ArrowDown size={15} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => setEditingIllustration({ ...ill })}
                      style={{ backgroundColor: 'rgba(197,160,89,0.15)', border: '1px solid rgba(197,160,89,0.3)', color: '#F3D89D', padding: '0.4rem', borderRadius: '4px', cursor: 'pointer' }}
                      title="Editar"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(ill.id, ill.title)}
                      style={{ backgroundColor: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', padding: '0.4rem', borderRadius: '4px', cursor: 'pointer' }}
                      title="Eliminar"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {editingIllustration && (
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
              maxWidth: '540px',
              padding: 'clamp(1rem, 3.5vw, 2rem)',
              boxSizing: 'border-box',
              maxHeight: '92dvh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)' }}>
                {editingIllustration.id ? 'Editar Ilustración' : 'Nueva Ilustración'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingIllustration(null)}
                style={{ background: 'none', border: 'none', color: '#A3998D', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Título de la Ilustración *
                </label>
                <input
                  required
                  type="text"
                  placeholder="Ej: The Spring Elf, Wanderer of Arlen..."
                  value={editingIllustration.title || ''}
                  onChange={(e) => setEditingIllustration({ ...editingIllustration, title: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Categoría en la Galería *
                </label>
                <select
                  value={editingIllustration.categoryId || ''}
                  onChange={(e) => {
                    const selectedCat = categories.find((c) => c.id === e.target.value);
                    setEditingIllustration({
                      ...editingIllustration,
                      categoryId: e.target.value,
                      categoryName: selectedCat ? selectedCat.name : ''
                    });
                  }}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                >
                  <option value="">-- Seleccionar categoría --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Image Input & Preview */}
              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Imagen de la Obra *
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <input
                    required
                    type="text"
                    placeholder="/gallery/mi-obra.png o URL"
                    value={editingIllustration.imageUrl || ''}
                    onChange={(e) => setEditingIllustration({ ...editingIllustration, imageUrl: e.target.value })}
                    style={{ flex: '1 1 200px', minWidth: 0, padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMediaPicker(true)}
                    style={{ padding: '0.75rem 1rem', backgroundColor: '#1E1B18', border: '1px solid rgba(197,160,89,0.3)', color: '#F3D89D', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <ImageIcon size={16} /> Biblioteca
                  </button>
                </div>

                {editingIllustration.imageUrl && (
                  <div style={{ width: '120px', aspectRatio: '3 / 2', backgroundColor: '#090807', borderRadius: '4px', overflow: 'hidden', border: '1px solid rgba(197,160,89,0.3)' }}>
                    <img
                      src={getMediaUrl(editingIllustration.imageUrl)}
                      alt="Vista previa"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Descripción (Opcional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Detalles sobre técnica, inspiración, etc."
                  value={editingIllustration.description || ''}
                  onChange={(e) => setEditingIllustration({ ...editingIllustration, description: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <input
                  type="checkbox"
                  id="illActiveCheck"
                  checked={editingIllustration.active !== false}
                  onChange={(e) => setEditingIllustration({ ...editingIllustration, active: e.target.checked })}
                  style={{ accentColor: '#C5A059', width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="illActiveCheck" style={{ color: '#E5D6C5', fontSize: '0.9rem', cursor: 'pointer' }}>
                  Publicar y mostrar en la galería
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingIllustration(null)}
                  style={{ padding: '0.75rem 1.25rem', backgroundColor: '#1E1B18', border: '1px solid rgba(163,153,141,0.3)', borderRadius: '6px', color: '#A3998D', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.75rem 1.5rem', backgroundColor: '#C5A059', border: 'none', borderRadius: '6px', color: '#090807', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Save size={16} /> Guardar Ilustración
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Media Picker Modal */}
      <MediaPickerModal
        isOpen={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        onSelectUrl={(url) => {
          if (editingIllustration) {
            setEditingIllustration({ ...editingIllustration, imageUrl: url });
          }
        }}
      />
    </div>
  );
};
