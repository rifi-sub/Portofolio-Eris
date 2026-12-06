import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, Image as ImageIcon, ArrowUp, ArrowDown, RotateCcw, Sparkles, Layers } from 'lucide-react';
import { adminApi, getMediaUrl } from '../services/adminApi';
import { MediaPickerModal } from '../components/MediaPickerModal';
import { ProductMediaManager, type StagedProductMedia } from '../components/ProductMediaManager';
import {
  DEFAULT_PRODUCT_DETAILS_TITLE,
  PRODUCT_DETAILS_TEMPLATES,
  getDefaultProductDetails,
  parseProductDetails,
  type ProductDetailsConfig
} from '../../utils/productDetails';
import type { Product, ProductMedia } from '../../types';

export const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bulkApplying, setBulkApplying] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [stagedMedia, setStagedMedia] = useState<StagedProductMedia[]>([]);
  const [detailsConfig, setDetailsConfig] = useState<ProductDetailsConfig>(getDefaultProductDetails(false));
  const [detailsDirty, setDetailsDirty] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const revokeStagedBlobs = (items: StagedProductMedia[]) => {
    items.forEach((item) => {
      if (item.source === 'upload' && item.url.startsWith('blob:')) {
        URL.revokeObjectURL(item.url);
      }
    });
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getProducts();
      setProducts(
        data.map((product: any) => ({
          ...product,
          images: typeof product.images === 'string' ? JSON.parse(product.images || '[]') : (product.images || []),
          tags: typeof product.tags === 'string' ? JSON.parse(product.tags || '[]') : (product.tags || [])
        }))
      );
      setCategories(await adminApi.getCategories());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleCloseModal = () => {
    revokeStagedBlobs(stagedMedia);
    setStagedMedia([]);
    setIsModalOpen(false);
  };

  const handleOpenNew = () => {
    revokeStagedBlobs(stagedMedia);
    setStagedMedia([]);
    setDetailsConfig(getDefaultProductDetails(false));
    setDetailsDirty(false);
    setEditingProduct({
      title: '',
      slug: '',
      price: 25,
      category: 'physical-print',
      isDigital: false,
      description: '',
      coverImage: '/portfolio-hero.png',
      stock: 10,
      dimensions: 'A3 (29.7 x 42 cm)',
      featured: true,
      media: []
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    revokeStagedBlobs(stagedMedia);
    setStagedMedia([]);
    const parsedDetails = parseProductDetails(p.details, p.isDigital);
    setDetailsConfig(parsedDetails.config);
    setDetailsDirty(parsedDetails.isCustom);
    setEditingProduct({ ...p });
    setIsModalOpen(true);
  };

  const buildSanitizedDetails = (): ProductDetailsConfig => ({
    title: detailsConfig.title.trim() || DEFAULT_PRODUCT_DETAILS_TITLE,
    items: detailsConfig.items
      .map((it) => ({ label: it.label.trim(), value: it.value.trim() }))
      .filter((it) => it.label || it.value)
  });

  const handleDetailTitleChange = (title: string) => {
    setDetailsDirty(true);
    setDetailsConfig((prev) => ({ ...prev, title }));
  };

  const handleDetailItemChange = (idx: number, field: 'label' | 'value', val: string) => {
    setDetailsDirty(true);
    setDetailsConfig((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    }));
  };

  const handleAddDetailItem = () => {
    setDetailsDirty(true);
    setDetailsConfig((prev) => ({
      ...prev,
      items: [...prev.items, { label: '', value: '' }]
    }));
  };

  const handleRemoveDetailItem = (idx: number) => {
    setDetailsDirty(true);
    setDetailsConfig((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx)
    }));
  };

  const handleMoveDetailItem = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= detailsConfig.items.length) return;
    setDetailsDirty(true);
    setDetailsConfig((prev) => {
      const next = [...prev.items];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, items: next };
    });
  };

  const handleApplyDetailsTemplate = (key: keyof typeof PRODUCT_DETAILS_TEMPLATES) => {
    const tpl = PRODUCT_DETAILS_TEMPLATES[key];
    setDetailsDirty(true);
    setDetailsConfig({
      title: tpl.config.title,
      items: tpl.config.items.map((item) => ({ ...item }))
    });
  };

  const handleResetDetailsDefault = () => {
    setDetailsDirty(false);
    setDetailsConfig(getDefaultProductDetails(Boolean(editingProduct?.isDigital)));
  };

  const handleBulkApplyCategoryDetails = async () => {
    if (!editingProduct?.categoryId || bulkApplying) return;
    const catName =
      categories.find((c) => c.id === editingProduct.categoryId)?.name || 'esta categoría';
    if (
      !window.confirm(
        `¿Aplicar estos detalles ("${detailsConfig.title.trim() || DEFAULT_PRODUCT_DETAILS_TITLE}") a TODOS los productos de la categoría "${catName}"?`
      )
    ) {
      return;
    }

    setBulkApplying(true);
    try {
      const payloadDetails = detailsDirty ? buildSanitizedDetails() : null;
      const res = await adminApi.bulkUpdateProductDetails({
        categoryId: editingProduct.categoryId,
        details: payloadDetails
      });
      await fetchProducts();
      alert(`Detalles actualizados en ${res.updatedCount ?? 0} producto(s) de "${catName}".`);
    } catch (e: any) {
      alert(e?.message || 'Error al aplicar los detalles a la categoría');
    } finally {
      setBulkApplying(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    try {
      await adminApi.deleteProduct(id);
      fetchProducts();
    } catch (e: any) {
      alert(e?.message || 'Error al borrar producto');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!editingProduct?.title) return alert('El título es obligatorio');

    const slug =
      editingProduct.slug ||
      editingProduct.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const sanitizedDetails = detailsDirty ? buildSanitizedDetails() : null;

    setSaving(true);
    try {
      if (editingProduct.id) {
        const payload = { ...editingProduct, slug, details: sanitizedDetails };
        await adminApi.updateProduct(editingProduct.id, payload);
      } else {
        const initialCover =
          editingProduct.coverImage && !editingProduct.coverImage.startsWith('blob:')
            ? editingProduct.coverImage
            : '/portfolio-hero.png';

        const payload = { ...editingProduct, slug, coverImage: initialCover, details: sanitizedDetails };
        const createdProduct = await adminApi.createProduct(payload);
        const createdId: string | undefined = createdProduct?.id;

        if (createdId && stagedMedia.length > 0) {
          const uploadEntries = stagedMedia.filter((m) => m.source === 'upload' && m.file);
          const libraryEntries = stagedMedia.filter((m) => m.source === 'library');

          let uploadedRecords: any[] = [];
          if (uploadEntries.length > 0) {
            const res = await adminApi.uploadProductMedia(
              createdId,
              uploadEntries.map((item) => item.file!)
            );
            uploadedRecords = Array.isArray(res) ? res : [res];
          }

          let libraryRecords: any[] = [];
          if (libraryEntries.length > 0) {
            const res = await adminApi.addMediaFromLibrary(
              createdId,
              libraryEntries.map((item) => item.url)
            );
            libraryRecords = Array.isArray(res) ? res : [res];
          }

          // Reassemble newly created backend records in exact staged order
          let uploadIdx = 0;
          let libraryIdx = 0;
          const orderedRecords: Array<{ staged: StagedProductMedia; record: any }> = [];

          for (const staged of stagedMedia) {
            if (staged.source === 'upload' && staged.file) {
              const rec = uploadedRecords[uploadIdx++];
              if (rec) orderedRecords.push({ staged, record: rec });
            } else if (staged.source === 'library') {
              const rec = libraryRecords[libraryIdx++];
              if (rec) orderedRecords.push({ staged, record: rec });
            }
          }

          if (orderedRecords.length > 1) {
            const reorderItems = orderedRecords
              .filter((entry) => Boolean(entry.record?.id))
              .map((entry, idx) => ({ id: entry.record.id, order: idx }));
            if (reorderItems.length > 1) {
              await adminApi.reorderProductMedia(createdId, reorderItems);
            }
          }

          const explicitCover = orderedRecords.find(
            (entry) => entry.staged.isCover && entry.staged.type === 'IMAGE'
          );
          const fallbackCover =
            editingProduct.coverImage?.startsWith('blob:')
              ? orderedRecords.find((entry) => entry.staged.type === 'IMAGE')
              : undefined;
          const targetCover = explicitCover || fallbackCover;

          if (targetCover?.record?.id) {
            await adminApi.updateProductMedia(createdId, targetCover.record.id, { isCover: true });
          }
        }

        revokeStagedBlobs(stagedMedia);
        setStagedMedia([]);
      }

      setIsModalOpen(false);
      await fetchProducts();
    } catch (e: any) {
      alert(e.message || 'Error al guardar producto');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await adminApi.duplicateProduct(id);
      fetchProducts();
    } catch (e: any) {
      alert(e?.message || 'Error al duplicar el producto');
    }
  };

  const handleToggleVisibility = async (id: string, currentActive: boolean) => {
    try {
      await adminApi.toggleProductVisibility(id, !currentActive);
      fetchProducts();
    } catch (e: any) {
      alert(e?.message || 'Error al cambiar visibilidad');
    }
  };

  const handleCoverFieldChange = (newUrl: string) => {
    setEditingProduct((prev) => (prev ? { ...prev, coverImage: newUrl } : null));
    if (!editingProduct?.id) {
      setStagedMedia((prev) =>
        prev.map((m) => ({
          ...m,
          isCover: m.type === 'IMAGE' && m.url === newUrl
        }))
      );
    }
  };

  const handleMediaUpdated = (nextMedia: ProductMedia[], nextCoverUrl?: string) => {
    const productId = editingProduct?.id;
    setEditingProduct((prev) =>
      prev
        ? {
            ...prev,
            media: nextMedia,
            ...(nextCoverUrl !== undefined ? { coverImage: nextCoverUrl } : {})
          }
        : null
    );
    if (productId) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? {
                ...p,
                media: nextMedia,
                ...(nextCoverUrl !== undefined ? { coverImage: nextCoverUrl } : {})
              }
            : p
        )
      );
    }
  };

  return (
    <div>
      <div className="im-admin-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(1.35rem, 4vw, 2rem)' }}>
            Gestión de Productos (Tienda)
          </h1>
          <p style={{ color: '#A3998D', margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
            Administra láminas Fine Art, libros, duplicar u ocultar productos.
          </p>
        </div>
        <button
          onClick={handleOpenNew}
          style={{
            padding: '0.75rem 1.25rem',
            backgroundColor: '#C5A059',
            color: '#090807',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Plus size={18} />
          <span>Añadir Producto</span>
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#A3998D' }}>Cargando productos...</div>
      ) : (
        <div className="im-table-scroll" style={{ backgroundColor: '#12100E', border: '1px solid rgba(197,160,89,0.25)', borderRadius: '10px' }}>
          <table style={{ width: '100%', minWidth: '640px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(197,160,89,0.2)', backgroundColor: 'rgba(197,160,89,0.05)', color: '#C5A059' }}>
                <th style={{ padding: '1rem' }}>Imagen</th>
                <th style={{ padding: '1rem' }}>Producto</th>
                <th style={{ padding: '1rem' }}>Precio</th>
                <th style={{ padding: '1rem' }}>Estado / Stock</th>
                <th style={{ padding: '1rem', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p: any, productIndex) => (
                <tr
                  key={p.id}
                  draggable
                  onDragStart={() => setDraggedIndex(productIndex)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async () => {
                    if (draggedIndex === null || draggedIndex === productIndex) return;
                    const next = [...products];
                    const [item] = next.splice(draggedIndex, 1);
                    next.splice(productIndex, 0, item);
                    setProducts(next);
                    setDraggedIndex(null);
                    await adminApi.reorderProducts(next.map((product, order) => ({ id: product.id, order })));
                  }}
                  style={{ borderBottom: '1px solid rgba(197,160,89,0.1)', cursor: 'grab' }}
                >
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ width: '45px', height: '45px', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#000' }}>
                      <img
                        src={getMediaUrl(p.coverImage)}
                        alt={p.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  </td>
                  <td style={{ padding: '1rem', fontWeight: 600, color: '#F3D89D' }}>
                    {p.title}
                    <small style={{ display: 'block', color: '#A3998D', fontWeight: 400 }}>
                      {p.productCategory?.name || p.category} · {(p.media || []).length} archivo(s)
                    </small>
                  </td>
                  <td style={{ padding: '1rem', color: '#E5D6C5', fontWeight: 700 }}>{p.price} €</td>
                  <td style={{ padding: '1rem', color: '#A3998D' }}>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        color: p.active !== false ? '#10B981' : '#EF4444',
                        backgroundColor: 'rgba(255,255,255,0.03)',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px'
                      }}
                    >
                      {p.active !== false ? 'Activo' : 'Oculto'}
                    </span>
                    <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem' }}>
                      {p.isDigital ? '(Digital)' : `(Stock: ${p.stock ?? 0})`}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <button
                        title="Cambiar visibilidad"
                        onClick={() => handleToggleVisibility(p.id, p.active !== false)}
                        style={{
                          background: 'none',
                          border: '1px solid rgba(197,160,89,0.3)',
                          color: p.active !== false ? '#10B981' : '#8E9BAE',
                          padding: '0.4rem 0.6rem',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
                        }}
                      >
                        {p.active !== false ? 'Ocultar' : 'Mostrar'}
                      </button>
                      <button
                        title="Duplicar Producto"
                        onClick={() => handleDuplicate(p.id)}
                        style={{
                          background: 'none',
                          border: '1px solid rgba(197,160,89,0.3)',
                          color: '#F3D89D',
                          padding: '0.4rem 0.6rem',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
                        }}
                      >
                        Duplicar
                      </button>
                      <button
                        onClick={() => handleOpenEdit(p)}
                        style={{
                          background: 'none',
                          border: '1px solid rgba(197,160,89,0.3)',
                          color: '#F3D89D',
                          padding: '0.4rem 0.6rem',
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        style={{
                          background: 'none',
                          border: '1px solid rgba(239,68,68,0.3)',
                          color: '#f87171',
                          padding: '0.4rem 0.6rem',
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Crear / Editar Producto */}
      {isModalOpen && editingProduct && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            className="im-admin-modal-card"
            style={{
              backgroundColor: '#12100E',
              border: '1px solid rgba(197,160,89,0.4)',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '760px',
              maxHeight: '92dvh',
              overflowY: 'auto',
              padding: '1.5rem',
              boxSizing: 'border-box'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.25rem',
                borderBottom: '1px solid rgba(197,160,89,0.2)',
                paddingBottom: '0.9rem'
              }}
            >
              <h2 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', fontSize: '1.35rem' }}>
                {editingProduct.id ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Cerrar modal"
                style={{ background: 'none', border: 'none', color: '#A3998D', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  CATEGORÍA
                </label>
                <select
                  value={editingProduct.categoryId || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value || undefined })}
                  style={{
                    width: '100%',
                    padding: '.75rem',
                    background: '#090807',
                    color: '#fff',
                    border: '1px solid rgba(197,160,89,.3)',
                    borderRadius: '6px'
                  }}
                >
                  <option value="">Sin categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  TÍTULO DEL PRODUCTO *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.title || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, title: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    backgroundColor: '#090807',
                    border: '1px solid rgba(197,160,89,0.3)',
                    borderRadius: '6px',
                    color: '#fff',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Full Multimedia Gallery Manager (Create & Edit modes) */}
              <ProductMediaManager
                productId={editingProduct.id}
                coverImage={editingProduct.coverImage}
                media={editingProduct.media}
                stagedMedia={stagedMedia}
                onStagedMediaChange={setStagedMedia}
                onMediaUpdated={handleMediaUpdated}
                onCoverImageChange={handleCoverFieldChange}
              />

              <div className="im-resp-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    PRECIO (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProduct.price ?? 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      backgroundColor: '#090807',
                      border: '1px solid rgba(197,160,89,0.3)',
                      borderRadius: '6px',
                      color: '#fff',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                    STOCK DISPONIBLE
                  </label>
                  <input
                    type="number"
                    value={editingProduct.stock ?? 0}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: parseInt(e.target.value, 10) || 0 })}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      backgroundColor: '#090807',
                      border: '1px solid rgba(197,160,89,0.3)',
                      borderRadius: '6px',
                      color: '#fff',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  color: '#E5D6C5',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isDigital)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEditingProduct({ ...editingProduct, isDigital: checked });
                    if (!detailsDirty) {
                      setDetailsConfig(getDefaultProductDetails(checked));
                    }
                  }}
                />
                <span>Es producto digital (descarga / envío sin tubo físico)</span>
              </label>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  IMAGEN DE PORTADA (URL MANUAL / SINCRONIZADA)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  {editingProduct.coverImage && (
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        border: '1px solid rgba(197,160,89,0.4)',
                        backgroundColor: '#000',
                        flexShrink: 0
                      }}
                    >
                      <img
                        src={getMediaUrl(editingProduct.coverImage)}
                        alt="Portada"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    value={editingProduct.coverImage || ''}
                    onChange={(e) => handleCoverFieldChange(e.target.value)}
                    style={{
                      flex: '1 1 200px',
                      minWidth: 0,
                      padding: '0.75rem',
                      backgroundColor: '#090807',
                      border: '1px solid rgba(197,160,89,0.3)',
                      borderRadius: '6px',
                      color: '#fff',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCoverPicker(true)}
                    style={{
                      padding: '0.75rem 1rem',
                      backgroundColor: 'rgba(197,160,89,0.2)',
                      border: '1px solid #C5A059',
                      color: '#F3D89D',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <ImageIcon size={16} /> Cambiar / Elegir
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  DESCRIPCIÓN
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    backgroundColor: '#090807',
                    border: '1px solid rgba(197,160,89,0.3)',
                    borderRadius: '6px',
                    color: '#fff',
                    outline: 'none',
                    boxSizing: 'border-box',
                    resize: 'vertical'
                  }}
                />
              </div>

              {/* Bloque editable: DETALLES DE LA OBRA */}
              <div
                style={{
                  backgroundColor: '#0E0C0A',
                  border: '1px solid rgba(197,160,89,0.3)',
                  borderRadius: '10px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.06em' }}>
                      DETALLES DE LA OBRA (BLOQUE EN FICHA DEL PRODUCTO)
                    </label>
                    <p style={{ margin: '0.25rem 0 0', color: '#A3998D', fontSize: '0.75rem', lineHeight: 1.4 }}>
                      Personaliza las especificaciones visibles en la ficha del producto (Formato, Edición, Envío, Medidas, etc.). Si vacías todas las líneas, el bloque se ocultará.
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '999px',
                      border: `1px solid ${detailsDirty ? 'rgba(197,160,89,0.5)' : 'rgba(163,153,141,0.3)'}`,
                      color: detailsDirty ? '#F3D89D' : '#A3998D',
                      backgroundColor: detailsDirty ? 'rgba(197,160,89,0.12)' : 'rgba(255,255,255,0.03)'
                    }}
                  >
                    {detailsDirty ? 'Personalizado' : 'Por defecto'}
                  </span>
                </div>

                {/* Plantillas rápidas */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                  {(Object.keys(PRODUCT_DETAILS_TEMPLATES) as Array<keyof typeof PRODUCT_DETAILS_TEMPLATES>).map((tplKey) => (
                    <button
                      key={tplKey}
                      type="button"
                      onClick={() => handleApplyDetailsTemplate(tplKey)}
                      style={{
                        padding: '0.35rem 0.65rem',
                        borderRadius: '6px',
                        border: '1px solid rgba(197,160,89,0.35)',
                        backgroundColor: 'rgba(197,160,89,0.1)',
                        color: '#F3D89D',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem'
                      }}
                    >
                      <Sparkles size={12} />
                      <span>{PRODUCT_DETAILS_TEMPLATES[tplKey].buttonLabel}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleResetDetailsDefault}
                    style={{
                      padding: '0.35rem 0.65rem',
                      borderRadius: '6px',
                      border: '1px solid rgba(163,153,141,0.3)',
                      backgroundColor: 'transparent',
                      color: '#A3998D',
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem'
                    }}
                  >
                    <RotateCcw size={12} />
                    <span>Restaurar por defecto</span>
                  </button>
                </div>

                {/* Título del bloque */}
                <div>
                  <label style={{ display: 'block', color: '#A3998D', fontSize: '0.72rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                    TÍTULO DEL BLOQUE
                  </label>
                  <input
                    type="text"
                    value={detailsConfig.title}
                    onChange={(e) => handleDetailTitleChange(e.target.value)}
                    placeholder={DEFAULT_PRODUCT_DETAILS_TITLE}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.75rem',
                      backgroundColor: '#090807',
                      border: '1px solid rgba(197,160,89,0.3)',
                      borderRadius: '6px',
                      color: '#fff',
                      fontSize: '0.8rem',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Líneas editables */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {detailsConfig.items.length === 0 ? (
                    <div style={{ fontSize: '0.75rem', color: '#A3998D', padding: '0.5rem 0.65rem', backgroundColor: '#090807', borderRadius: '6px', border: '1px dashed rgba(197,160,89,0.25)' }}>
                      Sin líneas: el bloque «DETALLES DE LA OBRA» quedará oculto en la ficha pública.
                    </div>
                  ) : (
                    detailsConfig.items.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => handleDetailItemChange(idx, 'label', e.target.value)}
                          placeholder="Ej: Formato, Medidas, Envío..."
                          style={{
                            flex: '0 1 170px',
                            minWidth: '120px',
                            padding: '0.55rem 0.7rem',
                            backgroundColor: '#090807',
                            border: '1px solid rgba(197,160,89,0.3)',
                            borderRadius: '6px',
                            color: '#F3D89D',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) => handleDetailItemChange(idx, 'value', e.target.value)}
                          placeholder="Ej: Papel algodón 300g, sobre acolchado..."
                          style={{
                            flex: '1 1 240px',
                            minWidth: '160px',
                            padding: '0.55rem 0.7rem',
                            backgroundColor: '#090807',
                            border: '1px solid rgba(197,160,89,0.3)',
                            borderRadius: '6px',
                            color: '#fff',
                            fontSize: '0.78rem',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                        <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveDetailItem(idx, -1)}
                            title="Subir línea"
                            style={{
                              padding: '0.45rem',
                              borderRadius: '6px',
                              border: '1px solid rgba(197,160,89,0.25)',
                              backgroundColor: 'transparent',
                              color: idx === 0 ? '#554E46' : '#E5D6C5',
                              cursor: idx === 0 ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === detailsConfig.items.length - 1}
                            onClick={() => handleMoveDetailItem(idx, 1)}
                            title="Bajar línea"
                            style={{
                              padding: '0.45rem',
                              borderRadius: '6px',
                              border: '1px solid rgba(197,160,89,0.25)',
                              backgroundColor: 'transparent',
                              color: idx === detailsConfig.items.length - 1 ? '#554E46' : '#E5D6C5',
                              cursor: idx === detailsConfig.items.length - 1 ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveDetailItem(idx)}
                            title="Eliminar línea"
                            style={{
                              padding: '0.45rem',
                              borderRadius: '6px',
                              border: '1px solid rgba(239,68,68,0.3)',
                              backgroundColor: 'transparent',
                              color: '#f87171',
                              cursor: 'pointer'
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={handleAddDetailItem}
                    style={{
                      padding: '0.45rem 0.8rem',
                      borderRadius: '6px',
                      border: '1px solid rgba(197,160,89,0.45)',
                      backgroundColor: 'rgba(197,160,89,0.14)',
                      color: '#F3D89D',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <Plus size={14} />
                    <span>Añadir línea de detalle</span>
                  </button>

                  {editingProduct.categoryId && (
                    <button
                      type="button"
                      disabled={bulkApplying}
                      onClick={handleBulkApplyCategoryDetails}
                      style={{
                        padding: '0.45rem 0.8rem',
                        borderRadius: '6px',
                        border: '1px solid rgba(197,160,89,0.45)',
                        backgroundColor: 'rgba(255,255,255,0.04)',
                        color: '#E5D6C5',
                        fontSize: '0.73rem',
                        fontWeight: 600,
                        cursor: bulkApplying ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        opacity: bulkApplying ? 0.6 : 1
                      }}
                    >
                      <Layers size={13} style={{ color: '#C5A059' }} />
                      <span>
                        {bulkApplying
                          ? 'Aplicando...'
                          : `Aplicar estos detalles a toda la categoría ${
                              categories.find((c) => c.id === editingProduct.categoryId)?.name || ''
                            }`}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCloseModal}
                  style={{
                    padding: '0.75rem 1.25rem',
                    backgroundColor: 'transparent',
                    border: '1px solid rgba(197,160,89,0.3)',
                    color: '#A3998D',
                    borderRadius: '6px',
                    cursor: saving ? 'not-allowed' : 'pointer'
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: '#C5A059',
                    border: 'none',
                    color: '#090807',
                    borderRadius: '6px',
                    fontWeight: 700,
                    cursor: saving ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    opacity: saving ? 0.75 : 1
                  }}
                >
                  <Save size={18} /> {saving ? 'Guardando...' : 'Guardar Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={showCoverPicker}
        multiple={false}
        title="Seleccionar Imagen de Portada"
        onClose={() => setShowCoverPicker(false)}
        onSelectUrl={(url) => {
          handleCoverFieldChange(url);
        }}
      />
    </div>
  );
};
