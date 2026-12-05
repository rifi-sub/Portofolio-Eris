import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Edit2, Trash2, Image as ImageIcon, X, Save } from 'lucide-react';
import { portfolioApi } from '../../services/portfolioApi';
import { adminApi, getMediaUrl } from '../services/adminApi';
import { MediaPickerModal } from '../components/MediaPickerModal';
import type { Project } from '../../types';

export const AdminProjects: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProject, setEditingProject] = useState<Partial<Project> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaTargetField, setMediaTargetField] = useState<'cover' | 'gallery' | 'sheet'>('cover');
  const [targetSheetIndex, setTargetSheetIndex] = useState<number | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');

  // Gestión de categorías eliminadas (persistente en backend y localStorage)
  const [deletedCategories, setDeletedCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('portfolio_deleted_categories');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modal de confirmación para eliminar categoría
  const [deleteCategoryModal, setDeleteCategoryModal] = useState<{
    isOpen: boolean;
    category: string;
    affectedCount: number;
    reassignTo: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    category: '',
    affectedCount: 0,
    reassignTo: '',
    isDeleting: false
  });

  const presetCategories = ['Editorial', 'Personajes', 'Entornos', 'Retratos', 'Mascotas', 'Personal'];

  const allCategories = useMemo(() => {
    const set = new Set<string>();
    presetCategories.forEach((cat) => {
      if (!deletedCategories.includes(cat)) {
        set.add(cat);
      }
    });
    projects.forEach((p) => {
      if (p.category && p.category.trim() && !deletedCategories.includes(p.category.trim())) {
        set.add(p.category.trim());
      }
    });
    if (editingProject?.category && editingProject.category.trim() && !isCustomCategory && !deletedCategories.includes(editingProject.category.trim())) {
      set.add(editingProject.category.trim());
    }
    return Array.from(set);
  }, [projects, editingProject?.category, isCustomCategory, deletedCategories]);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await portfolioApi.getProjects();
      setProjects(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
    adminApi.getContentSection('portfolio_gallery_categories').then((data) => {
      if (data && data.metadata) {
        try {
          const meta = typeof data.metadata === 'string' ? JSON.parse(data.metadata) : data.metadata;
          if (Array.isArray(meta.deletedCategories)) {
            setDeletedCategories(meta.deletedCategories);
            localStorage.setItem('portfolio_deleted_categories', JSON.stringify(meta.deletedCategories));
          }
        } catch (e) {
          // ignore parsing error
        }
      }
    });
  }, []);

  const handleOpenNew = () => {
    setEditingProject({
      title: '',
      slug: '',
      category: 'Editorial',
      subtitle: '',
      coverImage: '/portfolio-hero.png',
      client: '',
      year: new Date().getFullYear().toString(),
      role: 'Ilustradora',
      description: '',
      conceptText: '',
      resultSummary: '',
      featured: false,
      active: true,
      order: projects.length + 1,
      tags: [],
      gallery: [],
      software: ['Procreate', 'Photoshop']
    });
    setIsCustomCategory(false);
    setCustomCategoryInput('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (proj: Project) => {
    setEditingProject({ ...proj });
    setIsCustomCategory(false);
    setCustomCategoryInput('');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Seguro que deseas eliminar esta obra de arte?')) return;
    try {
      await adminApi.deleteProject(id);
      fetchProjects();
    } catch (e) {
      alert('Error al borrar la obra');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject?.title) return alert('El título es obligatorio');

    // Auto-generar slug limpio sin tildes ni caracteres raros
    const cleanSlug = (editingProject.slug || editingProject.title)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const order = typeof editingProject.order === 'number'
      ? editingProject.order
      : parseInt(String(editingProject.order || '1'), 10) || 1;

    const category = (editingProject.category || 'Editorial').trim();

    // Si la categoría estaba en la lista de eliminadas, restaurarla
    if (deletedCategories.includes(category)) {
      const updated = deletedCategories.filter((c) => c !== category);
      setDeletedCategories(updated);
      localStorage.setItem('portfolio_deleted_categories', JSON.stringify(updated));
      adminApi.saveContentSection('portfolio_gallery_categories', {
        metadata: { deletedCategories: updated }
      }).catch(() => {});
    }

    try {
      const payload = { ...editingProject, slug: cleanSlug, order, category };
      if (editingProject.id) {
        await adminApi.updateProject(editingProject.id, payload);
      } else {
        await adminApi.createProject(payload);
      }
      setIsModalOpen(false);
      fetchProjects();
    } catch (e: any) {
      alert('Error al guardar la obra: ' + (e.message || 'Error desconocido'));
      console.error('Error al guardar la obra:', e);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await adminApi.duplicateProject(id);
      fetchProjects();
    } catch (e) {
      alert('Error al duplicar la obra');
    }
  };

  const handleToggleVisibility = async (id: string, currentActive: boolean) => {
    try {
      await adminApi.toggleProjectVisibility(id, !currentActive);
      fetchProjects();
    } catch (e) {
      alert('Error al cambiar visibilidad');
    }
  };

  const handlePromptDeleteCategory = (categoryToDelete: string) => {
    if (!categoryToDelete) return;
    const affected = projects.filter(
      (p) => (p.category || 'Editorial').trim().toLowerCase() === categoryToDelete.trim().toLowerCase()
    );
    const otherCategories = allCategories.filter(
      (c) => c.toLowerCase() !== categoryToDelete.toLowerCase()
    );
    const fallbackTarget = otherCategories[0] || 'Editorial';

    setDeleteCategoryModal({
      isOpen: true,
      category: categoryToDelete,
      affectedCount: affected.length,
      reassignTo: fallbackTarget,
      isDeleting: false
    });
  };

  const handleConfirmDeleteCategory = async () => {
    const { category, affectedCount, reassignTo } = deleteCategoryModal;
    if (!category) return;

    setDeleteCategoryModal((prev) => ({ ...prev, isDeleting: true }));

    try {
      // 1. Si hay obras usando esta categoría, reasignarlas
      if (affectedCount > 0) {
        const affected = projects.filter(
          (p) => (p.category || 'Editorial').trim().toLowerCase() === category.trim().toLowerCase()
        );
        for (const proj of affected) {
          await adminApi.updateProject(proj.id, {
            ...proj,
            category: reassignTo
          });
        }
      }

      // 2. Registrar en la lista de categorías eliminadas
      const updatedDeleted = Array.from(new Set([...deletedCategories, category]));
      setDeletedCategories(updatedDeleted);
      localStorage.setItem('portfolio_deleted_categories', JSON.stringify(updatedDeleted));

      try {
        await adminApi.saveContentSection('portfolio_gallery_categories', {
          metadata: { deletedCategories: updatedDeleted }
        });
      } catch (e) {
        // ignore offline / sync warning
      }

      // 3. Si la obra actual en edición tenía esta categoría, actualizarla
      if (editingProject?.category?.toLowerCase() === category.toLowerCase()) {
        setEditingProject({
          ...editingProject,
          category: reassignTo
        });
      }

      // 4. Recargar obras para reflejar cambios
      await fetchProjects();

      setDeleteCategoryModal({
        isOpen: false,
        category: '',
        affectedCount: 0,
        reassignTo: '',
        isDeleting: false
      });
    } catch (err: any) {
      alert('Error al eliminar categoría: ' + (err.message || 'Error desconocido'));
      setDeleteCategoryModal((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', fontSize: 'clamp(1.35rem, 4vw, 2rem)' }}>
            Gestión de Obras & Trabajos de Arte
          </h1>
          <p style={{ color: '#A3998D', margin: '0.5rem 0 0', fontSize: '0.95rem' }}>
            Añade, modifica, duplica u oculta proyectos del portfolio público.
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
          <span>Añadir Obra</span>
        </button>
      </div>

      {/* Projects Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#A3998D' }}>Cargando obras...</div>
      ) : projects.length === 0 ? (
        <div style={{ backgroundColor: '#12100E', padding: '3rem', borderRadius: '10px', textAlign: 'center', color: '#A3998D' }}>
          No hay obras creadas todavía. ¡Haz clic en "Añadir Obra" para comenzar!
        </div>
      ) : (
        <div className="im-table-scroll" style={{ backgroundColor: '#12100E', border: '1px solid rgba(197,160,89,0.25)', borderRadius: '10px' }}>
          <table style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(197,160,89,0.2)', backgroundColor: 'rgba(197,160,89,0.05)', color: '#C5A059' }}>
                <th style={{ padding: '1rem', width: '30px' }}></th>
                <th style={{ padding: '1rem' }}>Portada</th>
                <th style={{ padding: '1rem' }}>Título / URL</th>
                <th style={{ padding: '1rem' }}>Categoría</th>
                <th style={{ padding: '1rem' }}>Cliente / Año</th>
                <th style={{ padding: '1rem' }}>Estado</th>
                <th style={{ padding: '1rem', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p: any, index: number) => (
                <tr
                  key={p.id}
                  draggable
                  onDragStart={() => setDraggedIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async () => {
                    if (draggedIndex === null || draggedIndex === index) return;
                    const next = [...projects];
                    const [item] = next.splice(draggedIndex, 1);
                    next.splice(index, 0, item);
                    setProjects(next);
                    setDraggedIndex(null);
                    await adminApi.reorderProjects(next.map((project, order) => ({ id: project.id, order: order + 1 })));
                  }}
                  style={{ borderBottom: '1px solid rgba(197,160,89,0.1)', cursor: 'grab' }}
                >
                  <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center', color: '#C5A059' }}>
                    <span title="Arrastrar para reordenar" style={{ cursor: 'grab', fontSize: '1.1rem' }}>☷</span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ width: '50px', height: '50px', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#000' }}>
                      <img
                        src={getMediaUrl(p.coverImage)}
                        alt={p.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                    </div>
                  </td>
                  <td style={{ padding: '1rem', fontWeight: 600, color: '#F3D89D' }}>
                    {p.title}
                    <div style={{ fontSize: '0.75rem', color: '#A3998D', fontWeight: 400 }}>/{p.slug}</div>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#C5A059', backgroundColor: 'rgba(197,160,89,0.1)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid rgba(197,160,89,0.3)' }}>
                      {p.category || 'Editorial'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', color: '#E5D6C5' }}>
                    {p.client || '—'} {p.year ? `(${p.year})` : ''}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', color: p.active !== false ? '#10B981' : '#EF4444', backgroundColor: 'rgba(255,255,255,0.03)', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
                      {p.active !== false ? 'Publicado' : 'Oculto'}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <button
                        title="Cambiar visibilidad"
                        onClick={() => handleToggleVisibility(p.id, p.active !== false)}
                        style={{ background: 'none', border: '1px solid rgba(197,160,89,0.3)', color: p.active !== false ? '#10B981' : '#8E9BAE', padding: '0.4rem 0.6rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                      >
                        {p.active !== false ? 'Ocultar' : 'Mostrar'}
                      </button>
                      <button
                        title="Duplicar Obra"
                        onClick={() => handleDuplicate(p.id)}
                        style={{ background: 'none', border: '1px solid rgba(197,160,89,0.3)', color: '#F3D89D', padding: '0.4rem 0.6rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                      >
                        Duplicar
                      </button>
                      <button
                        onClick={() => handleOpenEdit(p)}
                        style={{ background: 'none', border: '1px solid rgba(197,160,89,0.3)', color: '#F3D89D', padding: '0.4rem 0.6rem', borderRadius: '4px', cursor: 'pointer' }}
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        style={{ background: 'none', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', padding: '0.4rem 0.6rem', borderRadius: '4px', cursor: 'pointer' }}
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

      {/* CRUD Modal */}
      {isModalOpen && editingProject && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#12100E', border: '1px solid rgba(197,160,89,0.4)', borderRadius: '12px', width: '100%', maxWidth: '750px', maxHeight: '92dvh', overflowY: 'auto', padding: 'clamp(1rem, 3.5vw, 2rem)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(197,160,89,0.2)', paddingBottom: '1rem' }}>
              <h2 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', fontSize: '1.4rem' }}>
                {editingProject.id ? 'Editar Obra de Arte' : 'Nueva Obra de Arte'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: '#A3998D', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="im-resp-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>TÍTULO DE LA OBRA *</label>
                  <input
                    type="text"
                    required
                    value={editingProject.title || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>SLUG (URL)</label>
                  <input
                    type="text"
                    value={editingProject.slug || ''}
                    placeholder="la-flor-y-la-niebla"
                    onChange={(e) => setEditingProject({ ...editingProject, slug: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div className="im-resp-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600 }}>
                      CATEGORÍA DE LA GALERÍA
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (isCustomCategory) {
                          setIsCustomCategory(false);
                          setEditingProject({ ...editingProject, category: allCategories[0] || 'Editorial' });
                        } else {
                          setIsCustomCategory(true);
                          setCustomCategoryInput('');
                        }
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#D4AF65',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        padding: 0,
                        textDecoration: 'underline'
                      }}
                    >
                      {isCustomCategory ? '← Elegir existente' : '+ Nueva categoría'}
                    </button>
                  </div>

                  {isCustomCategory ? (
                    <input
                      type="text"
                      required
                      placeholder="Escribe la categoría (ej: Portadas, Concept Art...)"
                      value={customCategoryInput}
                      onChange={(e) => {
                        setCustomCategoryInput(e.target.value);
                        setEditingProject({ ...editingProject, category: e.target.value });
                      }}
                      autoFocus
                      style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.5)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                    />
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <select
                        value={editingProject.category || allCategories[0] || 'Editorial'}
                        onChange={(e) => {
                          if (e.target.value === '__NEW__') {
                            setIsCustomCategory(true);
                            setCustomCategoryInput('');
                          } else {
                            setEditingProject({ ...editingProject, category: e.target.value });
                          }
                        }}
                        style={{ flex: 1, padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                      >
                        {allCategories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                        <option value="__NEW__" style={{ color: '#D4AF65', fontWeight: 600 }}>
                          + Añadir nueva categoría...
                        </option>
                      </select>
                      {editingProject.category && (
                        <button
                          type="button"
                          onClick={() => handlePromptDeleteCategory(editingProject.category || allCategories[0])}
                          title={`Eliminar categoría "${editingProject.category || allCategories[0]}"`}
                          style={{
                            padding: '0.75rem',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.35)',
                            borderRadius: '6px',
                            color: '#ef4444',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s ease',
                            flexShrink: 0
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.22)';
                            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.7)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.35)';
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>ORDEN EN PORTFOLIO</label>
                  <input
                    type="number"
                    value={editingProject.order || 1}
                    onChange={(e) => setEditingProject({ ...editingProject, order: parseInt(e.target.value, 10) || 1 })}
                    style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>SUBTÍTULO / RESUMEN CORTO</label>
                <input
                  type="text"
                  value={editingProject.subtitle || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, subtitle: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div className="im-resp-3col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>CLIENTE</label>
                  <input
                    type="text"
                    value={editingProject.client || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, client: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>AÑO</label>
                  <input
                    type="text"
                    value={editingProject.year || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, year: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>ROL</label>
                  <input
                    type="text"
                    value={editingProject.role || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, role: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Cover Image Selector */}
              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>IMAGEN DE PORTADA</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <input
                    type="text"
                    value={editingProject.coverImage || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, coverImage: e.target.value })}
                    style={{ flex: '1 1 200px', minWidth: 0, padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  <button
                    type="button"
                    onClick={() => { setMediaTargetField('cover'); setShowMediaPicker(true); }}
                    style={{ padding: '0.75rem 1rem', backgroundColor: 'rgba(197,160,89,0.2)', border: '1px solid #C5A059', color: '#F3D89D', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <ImageIcon size={16} /> Elegir
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  NOMBRE DEL PROYECTO / JUEGO / LIBRO (Metadata Editorial)
                </label>
                <input
                  type="text"
                  placeholder="Ej: Unannounced Fantasy RPG, Novela Gráfica..."
                  value={editingProject.projectName || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, projectName: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>DESCRIPCIÓN DETALLADA / INTRODUCCIÓN EDITORIAL</label>
                <textarea
                  rows={4}
                  value={editingProject.description || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '6px', color: '#fff', outline: 'none', boxSizing: 'border-box', resize: 'vertical' }}
                />
              </div>

              {/* LÁMINAS HORIZONTALES DEL ARTBOOK (Editorial Sheets) */}
              <div style={{ backgroundColor: '#181512', padding: '1.25rem', borderRadius: '8px', border: '1px solid rgba(197,160,89,0.25)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <h4 style={{ margin: 0, color: '#F3D89D', fontSize: '0.95rem', fontFamily: 'var(--font-serif, serif)' }}>
                      Láminas Horizontales del Proyecto (Artbook Digital)
                    </h4>
                    <p style={{ margin: '0.2rem 0 0 0', color: '#A3998D', fontSize: '0.75rem' }}>
                      Cada lámina se mostrará de gran formato una debajo de otra en scroll vertical.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const curSheets = Array.isArray(editingProject.sheets) ? [...editingProject.sheets] : [];
                      const nextNum = String(curSheets.length + 1).padStart(2, '0');
                      curSheets.push({
                        id: `sheet-${Date.now()}`,
                        number: nextNum,
                        title: `LÁMINA ${nextNum}`,
                        subtitle: '',
                        imageUrl: ''
                      });
                      setEditingProject({ ...editingProject, sheets: curSheets });
                    }}
                    style={{ padding: '0.45rem 0.85rem', backgroundColor: '#C5A059', color: '#090807', border: 'none', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <Plus size={14} /> Añadir Lámina
                  </button>
                </div>

                {(!editingProject.sheets || editingProject.sheets.length === 0) ? (
                  <div style={{ textAlign: 'center', padding: '1.5rem', color: '#A3998D', fontSize: '0.8rem', border: '1px dashed rgba(197,160,89,0.2)', borderRadius: '6px' }}>
                    No hay láminas añadidas aún. Si dejas esto vacío se utilizarán las imágenes de portada o galería.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {editingProject.sheets.map((sheet, sIdx) => (
                      <div key={sheet.id || sIdx} style={{ backgroundColor: '#0f0e0c', padding: '0.85rem 1rem', borderRadius: '6px', border: '1px solid rgba(197,160,89,0.2)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                          <span style={{ color: '#F3D89D', fontWeight: 600, fontSize: '0.85rem' }}>
                            Lámina #{sIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const curSheets = [...(editingProject.sheets || [])];
                              curSheets.splice(sIdx, 1);
                              setEditingProject({ ...editingProject, sheets: curSheets });
                            }}
                            style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
                          >
                            <Trash2 size={13} /> Eliminar lámina
                          </button>
                        </div>

                        <div className="im-resp-sheet-row" style={{ display: 'grid', gridTemplateColumns: '70px 1.2fr 1.5fr', gap: '0.65rem', marginBottom: '0.65rem' }}>
                          <div>
                            <label style={{ display: 'block', color: '#A3998D', fontSize: '0.7rem', marginBottom: '0.2rem' }}>Nº</label>
                            <input
                              type="text"
                              placeholder="01"
                              value={sheet.number || ''}
                              onChange={(e) => {
                                const curSheets = [...(editingProject.sheets || [])];
                                curSheets[sIdx] = { ...curSheets[sIdx], number: e.target.value };
                                setEditingProject({ ...editingProject, sheets: curSheets });
                              }}
                              style={{ width: '100%', padding: '0.5rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '4px', color: '#fff', fontSize: '0.8rem', boxSizing: 'border-box' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', color: '#A3998D', fontSize: '0.7rem', marginBottom: '0.2rem' }}>TÍTULO CABECERA</label>
                            <input
                              type="text"
                              placeholder="CHARACTER LINEUP"
                              value={sheet.title || ''}
                              onChange={(e) => {
                                const curSheets = [...(editingProject.sheets || [])];
                                curSheets[sIdx] = { ...curSheets[sIdx], title: e.target.value };
                                setEditingProject({ ...editingProject, sheets: curSheets });
                              }}
                              style={{ width: '100%', padding: '0.5rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '4px', color: '#fff', fontSize: '0.8rem', boxSizing: 'border-box' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', color: '#A3998D', fontSize: '0.7rem', marginBottom: '0.2rem' }}>SUBTÍTULO / DETALLE</label>
                            <input
                              type="text"
                              placeholder="Main Cast · Final Designs & Poses"
                              value={sheet.subtitle || ''}
                              onChange={(e) => {
                                const curSheets = [...(editingProject.sheets || [])];
                                curSheets[sIdx] = { ...curSheets[sIdx], subtitle: e.target.value };
                                setEditingProject({ ...editingProject, sheets: curSheets });
                              }}
                              style={{ width: '100%', padding: '0.5rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '4px', color: '#fff', fontSize: '0.8rem', boxSizing: 'border-box' }}
                            />
                          </div>
                        </div>

                        <div>
                          <label style={{ display: 'block', color: '#A3998D', fontSize: '0.7rem', marginBottom: '0.2rem' }}>IMAGEN DE LA LÁMINA</label>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <input
                              type="text"
                              placeholder="/projects/project-01/sheet-01.png"
                              value={sheet.imageUrl || ''}
                              onChange={(e) => {
                                const curSheets = [...(editingProject.sheets || [])];
                                curSheets[sIdx] = { ...curSheets[sIdx], imageUrl: e.target.value };
                                setEditingProject({ ...editingProject, sheets: curSheets });
                              }}
                              style={{ flex: '1 1 180px', minWidth: 0, padding: '0.5rem', backgroundColor: '#090807', border: '1px solid rgba(197,160,89,0.3)', borderRadius: '4px', color: '#fff', fontSize: '0.8rem', boxSizing: 'border-box' }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setTargetSheetIndex(sIdx);
                                setMediaTargetField('sheet');
                                setShowMediaPicker(true);
                              }}
                              style={{ padding: '0.5rem 0.85rem', backgroundColor: '#1E1B18', border: '1px solid rgba(197,160,89,0.3)', color: '#F3D89D', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                            >
                              <ImageIcon size={14} /> Elegir
                            </button>
                          </div>
                          {sheet.imageUrl && (
                            <div style={{ marginTop: '0.5rem', height: '60px', width: 'auto', display: 'inline-block', borderRadius: '4px', overflow: 'hidden', border: '1px solid rgba(197,160,89,0.2)' }}>
                              <img src={getMediaUrl(sheet.imageUrl)} alt="Lámina preview" style={{ height: '100%', objectFit: 'contain' }} />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="featuredCheck"
                  checked={editingProject.featured || false}
                  onChange={(e) => setEditingProject({ ...editingProject, featured: e.target.checked })}
                />
                <label htmlFor="featuredCheck" style={{ color: '#F3D89D', fontSize: '0.9rem', cursor: 'pointer' }}>
                  Destacar esta obra en la landing y portada
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: '0.75rem 1.5rem', backgroundColor: 'transparent', border: '1px solid rgba(197,160,89,0.3)', color: '#A3998D', borderRadius: '6px', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.75rem 1.75rem', backgroundColor: '#C5A059', border: 'none', color: '#090807', borderRadius: '6px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Save size={18} /> Guardar Obra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        onSelectUrl={(url) => {
          if (mediaTargetField === 'cover' && editingProject) {
            setEditingProject({ ...editingProject, coverImage: url });
          } else if (mediaTargetField === 'sheet' && editingProject && targetSheetIndex !== null) {
            const curSheets = [...(editingProject.sheets || [])];
            if (curSheets[targetSheetIndex]) {
              curSheets[targetSheetIndex] = { ...curSheets[targetSheetIndex], imageUrl: url };
              setEditingProject({ ...editingProject, sheets: curSheets });
            }
          }
        }}
      />

      {/* Modal de Confirmación para Eliminar Categoría */}
      {deleteCategoryModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 10000,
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
              boxShadow: '0 12px 36px rgba(0,0,0,0.85)',
              borderRadius: '12px',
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
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ef4444',
                  flexShrink: 0
                }}
              >
                <Trash2 size={22} />
              </div>
              <div>
                <h3 style={{ margin: 0, color: '#F3D89D', fontFamily: 'var(--font-serif, serif)', fontSize: '1.3rem' }}>
                  Eliminar Categoría
                </h3>
                <p style={{ margin: '0.2rem 0 0 0', color: '#A3998D', fontSize: '0.85rem' }}>
                  Galería del Portfolio
                </p>
              </div>
            </div>

            <p style={{ color: '#E5D6C5', fontSize: '0.95rem', lineHeight: 1.5, margin: '0 0 1.25rem 0' }}>
              ¿Estás seguro de que deseas eliminar la categoría{' '}
              <strong style={{ color: '#F3D89D', backgroundColor: 'rgba(197,160,89,0.15)', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                «{deleteCategoryModal.category}»
              </strong>
              ? Ya no aparecerá en el desplegable de opciones.
            </p>

            {deleteCategoryModal.affectedCount > 0 ? (
              <div
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1.5rem'
                }}
              >
                <p style={{ margin: '0 0 0.75rem 0', color: '#FBBF24', fontSize: '0.85rem', fontWeight: 600 }}>
                  ⚠️ Hay {deleteCategoryModal.affectedCount} obra{deleteCategoryModal.affectedCount > 1 ? 's' : ''} asignada{deleteCategoryModal.affectedCount > 1 ? 's' : ''} a esta categoría:
                </p>
                <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Reasignar estas obras a:
                </label>
                <select
                  value={deleteCategoryModal.reassignTo}
                  onChange={(e) => setDeleteCategoryModal((prev) => ({ ...prev, reassignTo: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    backgroundColor: '#090807',
                    border: '1px solid rgba(197,160,89,0.4)',
                    borderRadius: '6px',
                    color: '#fff',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                >
                  {allCategories
                    .filter((c) => c.toLowerCase() !== deleteCategoryModal.category.toLowerCase())
                    .map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                </select>
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.5rem',
                  color: '#34D399',
                  fontSize: '0.85rem'
                }}
              >
                ✓ Ninguna obra está usando esta categoría actualmente.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button
                type="button"
                disabled={deleteCategoryModal.isDeleting}
                onClick={() => setDeleteCategoryModal((prev) => ({ ...prev, isOpen: false }))}
                style={{
                  padding: '0.65rem 1.25rem',
                  backgroundColor: '#1E1B18',
                  border: '1px solid rgba(163,153,141,0.3)',
                  borderRadius: '6px',
                  color: '#A3998D',
                  fontSize: '0.9rem',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleteCategoryModal.isDeleting}
                onClick={handleConfirmDeleteCategory}
                style={{
                  padding: '0.65rem 1.25rem',
                  backgroundColor: '#DC2626',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  opacity: deleteCategoryModal.isDeleting ? 0.7 : 1
                }}
              >
                {deleteCategoryModal.isDeleting ? (
                  <span>Eliminando...</span>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Eliminar Categoría</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
