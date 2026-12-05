import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Film,
  Eye,
  Star,
  RefreshCw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Play,
  X,
  AlertCircle,
  Loader2,
  FolderOpen
} from 'lucide-react';
import type { ProductMedia } from '../../types';
import { adminApi, getMediaUrl } from '../services/adminApi';
import { MediaPickerModal } from './MediaPickerModal';

export const ACCEPTED_PRODUCT_MEDIA =
  'image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v';

export interface StagedProductMedia {
  tempId: string;
  url: string;
  file?: File;
  type: 'IMAGE' | 'VIDEO';
  altText: string;
  isCover: boolean;
  source: 'upload' | 'library';
}

interface DisplayMediaItem {
  key: string;
  id?: string;
  tempId?: string;
  url: string;
  type: 'IMAGE' | 'VIDEO';
  altText: string;
  isCover: boolean;
  order: number;
  source?: 'upload' | 'library';
}

interface ProductMediaManagerProps {
  productId?: string;
  coverImage?: string;
  media?: ProductMedia[];
  stagedMedia: StagedProductMedia[];
  onStagedMediaChange: React.Dispatch<React.SetStateAction<StagedProductMedia[]>>;
  onMediaUpdated: (nextMedia: ProductMedia[], nextCoverUrl?: string) => void;
  onCoverImageChange: (url: string) => void;
}

const isVideoFile = (file: File): boolean =>
  file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name);

const isVideoUrl = (url: string): boolean =>
  /\.(mp4|webm|mov|m4v|mkv)(\?.*)?$/i.test(url);

const getLabelFromUrl = (url: string, fallback: string): string => {
  if (!url) return fallback;
  if (url.startsWith('blob:')) return fallback;
  try {
    const clean = url.split('?')[0];
    const parts = clean.split('/');
    return decodeURIComponent(parts[parts.length - 1] || fallback);
  } catch {
    return fallback;
  }
};

export const ProductMediaManager: React.FC<ProductMediaManagerProps> = ({
  productId,
  coverImage,
  media = [],
  stagedMedia,
  onStagedMediaChange,
  onMediaUpdated,
  onCoverImageChange
}) => {
  const isEditMode = Boolean(productId);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [previewItem, setPreviewItem] = useState<DisplayMediaItem | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<DisplayMediaItem | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<DisplayMediaItem | null>(null);

  const sortedExistingMedia = useMemo(() => {
    return [...media].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [media]);

  const displayItems: DisplayMediaItem[] = useMemo(() => {
    if (isEditMode) {
      const hasExplicitCover = sortedExistingMedia.some((m) => Boolean(m.isCover));
      return sortedExistingMedia.map((m, idx) => ({
        key: m.id || `${m.url}-${idx}`,
        id: m.id,
        url: m.url,
        type: String(m.type).toUpperCase() === 'VIDEO' || isVideoUrl(m.url) ? 'VIDEO' : 'IMAGE',
        altText: m.altText || getLabelFromUrl(m.url, `Archivo ${idx + 1}`),
        isCover: hasExplicitCover ? Boolean(m.isCover) : Boolean(coverImage && m.url === coverImage),
        order: m.order ?? idx
      }));
    }

    return stagedMedia.map((item, idx) => ({
      key: item.tempId,
      tempId: item.tempId,
      url: item.url,
      type: item.type,
      altText: item.altText || getLabelFromUrl(item.url, `Archivo ${idx + 1}`),
      isCover: item.isCover,
      order: idx,
      source: item.source
    }));
  }, [isEditMode, sortedExistingMedia, stagedMedia, coverImage]);

  useEffect(() => {
    if (!previewItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewItem]);

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    setErrorMessage(null);

    if (!isEditMode) {
      const hasCover = stagedMedia.some((item) => item.isCover);
      const shouldAutoCover = !hasCover && (!coverImage || coverImage === '/portfolio-hero.png');
      let assignedCoverUrl: string | null = null;

      const newItems: StagedProductMedia[] = files.map((file, idx) => {
        const type: 'IMAGE' | 'VIDEO' = isVideoFile(file) ? 'VIDEO' : 'IMAGE';
        const url = URL.createObjectURL(file);
        const makeCover = shouldAutoCover && !assignedCoverUrl && type === 'IMAGE';
        if (makeCover) assignedCoverUrl = url;
        return {
          tempId: `staged-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          url,
          file,
          type,
          altText: file.name,
          isCover: makeCover,
          source: 'upload'
        };
      });

      onStagedMediaChange([...stagedMedia, ...newItems]);
      if (assignedCoverUrl) {
        onCoverImageChange(assignedCoverUrl);
      }
      return;
    }

    setBusyMessage(`Subiendo ${files.length} archivo(s)...`);
    try {
      const created = await adminApi.uploadProductMedia(productId!, files);
      const createdArr: ProductMedia[] = Array.isArray(created) ? created : [created];
      const nextMedia = [...sortedExistingMedia, ...createdArr];
      onMediaUpdated(nextMedia);
    } catch (err: any) {
      setErrorMessage(err?.message || 'No se pudieron subir los archivos multimedia.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleAddFromLibrary = async (urls: string[]) => {
    if (!urls.length) return;
    setErrorMessage(null);

    if (!isEditMode) {
      const hasCover = stagedMedia.some((item) => item.isCover);
      const shouldAutoCover = !hasCover && (!coverImage || coverImage === '/portfolio-hero.png');
      let assignedCoverUrl: string | null = null;

      const newItems: StagedProductMedia[] = urls.map((url, idx) => {
        const type: 'IMAGE' | 'VIDEO' = isVideoUrl(url) ? 'VIDEO' : 'IMAGE';
        const makeCover = shouldAutoCover && !assignedCoverUrl && type === 'IMAGE';
        if (makeCover) assignedCoverUrl = url;
        return {
          tempId: `lib-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          url,
          type,
          altText: getLabelFromUrl(url, `Biblioteca ${idx + 1}`),
          isCover: makeCover,
          source: 'library'
        };
      });

      onStagedMediaChange([...stagedMedia, ...newItems]);
      if (assignedCoverUrl) {
        onCoverImageChange(assignedCoverUrl);
      }
      return;
    }

    setBusyMessage(`Añadiendo ${urls.length} elemento(s) desde la biblioteca...`);
    try {
      const created = await adminApi.addMediaFromLibrary(productId!, urls);
      const createdArr: ProductMedia[] = Array.isArray(created) ? created : [created];
      const nextMedia = [...sortedExistingMedia, ...createdArr];
      onMediaUpdated(nextMedia);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al añadir elementos desde la biblioteca.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSetCover = async (item: DisplayMediaItem) => {
    if (item.type === 'VIDEO') return;
    setErrorMessage(null);

    if (!isEditMode) {
      onStagedMediaChange((prev) =>
        prev.map((m) => ({
          ...m,
          isCover: m.tempId === item.tempId
        }))
      );
      onCoverImageChange(item.url);
      return;
    }

    if (!item.id) return;
    setBusyMessage('Actualizando imagen de portada...');
    try {
      const prevCovers = sortedExistingMedia.filter((m) => m.isCover && m.id && m.id !== item.id);
      await adminApi.updateProductMedia(productId!, item.id, { isCover: true });
      if (prevCovers.length > 0) {
        await Promise.all(
          prevCovers.map((pc) => adminApi.updateProductMedia(productId!, pc.id!, { isCover: false }).catch(() => null))
        );
      }
      const nextMedia = sortedExistingMedia.map((m) => ({
        ...m,
        isCover: m.id === item.id
      }));
      onMediaUpdated(nextMedia, item.url);
    } catch (err: any) {
      setErrorMessage(err?.message || 'No se pudo actualizar la portada.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= displayItems.length ||
      toIndex >= displayItems.length
    ) {
      return;
    }
    setErrorMessage(null);

    if (!isEditMode) {
      onStagedMediaChange((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
      return;
    }

    const previous = [...sortedExistingMedia];
    const next = [...sortedExistingMedia];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    const reordered = next.map((m, idx) => ({ ...m, order: idx }));

    onMediaUpdated(reordered);

    const payload = reordered.flatMap((m, idx) => (m.id ? [{ id: m.id, order: idx }] : []));

    if (!payload.length) return;

    try {
      await adminApi.reorderProductMedia(productId!, payload);
    } catch (err: any) {
      onMediaUpdated(previous);
      setErrorMessage(err?.message || 'Error al guardar el nuevo orden de la galería.');
    }
  };

  const handleTriggerReplace = (item: DisplayMediaItem) => {
    setReplaceTarget(item);
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
      replaceInputRef.current.click();
    }
  };

  const handleReplaceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = replaceTarget;
    setReplaceTarget(null);
    e.target.value = '';

    if (!file || !target) return;
    setErrorMessage(null);

    const newType: 'IMAGE' | 'VIDEO' = isVideoFile(file) ? 'VIDEO' : 'IMAGE';

    if (!isEditMode) {
      const nextUrl = URL.createObjectURL(file);
      let nextCoverAfterReplace: string | undefined;

      const nextStaged = stagedMedia.map((m) => {
        if (m.tempId !== target.tempId) return m;
        if (m.source === 'upload' && m.url.startsWith('blob:')) {
          URL.revokeObjectURL(m.url);
        }
        const keepCover = m.isCover && newType === 'IMAGE';
        if (keepCover) nextCoverAfterReplace = nextUrl;
        else if (m.isCover && newType === 'VIDEO') nextCoverAfterReplace = '/portfolio-hero.png';
        return {
          ...m,
          url: nextUrl,
          file,
          type: newType,
          altText: file.name,
          source: 'upload' as const,
          isCover: keepCover
        };
      });

      onStagedMediaChange(nextStaged);
      if (nextCoverAfterReplace !== undefined) {
        onCoverImageChange(nextCoverAfterReplace);
      }
      return;
    }

    if (!target.id) return;
    setBusyMessage(`Sustituyendo "${target.altText}"...`);
    try {
      const replaced = await adminApi.replaceProductMedia(productId!, target.id, file);
      const replacedType: 'IMAGE' | 'VIDEO' =
        String(replaced?.type || newType).toUpperCase() === 'VIDEO' ? 'VIDEO' : 'IMAGE';
      const updatedUrl = replaced?.url || target.url;
      const keepCover = target.isCover && replacedType === 'IMAGE';

      const nextMedia = sortedExistingMedia.map((m) =>
        m.id === target.id
          ? {
              ...m,
              ...replaced,
              id: replaced?.id || m.id,
              url: updatedUrl,
              type: replacedType,
              altText: replaced?.altText || file.name,
              order: m.order ?? target.order,
              isCover: keepCover
            }
          : m
      );

      let nextCoverUrl: string | undefined;
      if (keepCover) {
        await adminApi
          .updateProductMedia(productId!, replaced?.id || target.id, { isCover: true })
          .catch(() => null);
        nextCoverUrl = updatedUrl;
      } else if (target.isCover && replacedType === 'VIDEO') {
        nextCoverUrl = '/portfolio-hero.png';
      }

      onMediaUpdated(nextMedia, nextCoverUrl);
    } catch (err: any) {
      setErrorMessage(err?.message || 'No se pudo sustituir el archivo.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleConfirmDelete = async () => {
    const target = confirmDeleteItem;
    if (!target) return;
    setConfirmDeleteItem(null);
    setErrorMessage(null);

    if (!isEditMode) {
      const deleted = stagedMedia.find((m) => m.tempId === target.tempId);
      if (deleted && deleted.source === 'upload' && deleted.url.startsWith('blob:')) {
        URL.revokeObjectURL(deleted.url);
      }
      let remaining = stagedMedia.filter((m) => m.tempId !== target.tempId);
      let nextCover: string | undefined;

      if (deleted?.isCover || (coverImage && coverImage === deleted?.url)) {
        const fallbackImg = remaining.find((m) => m.type === 'IMAGE');
        if (fallbackImg) {
          nextCover = fallbackImg.url;
          remaining = remaining.map((m) => ({
            ...m,
            isCover: m.tempId === fallbackImg.tempId
          }));
        } else {
          nextCover = '/portfolio-hero.png';
        }
      }

      onStagedMediaChange(remaining);
      if (nextCover !== undefined) {
        onCoverImageChange(nextCover);
      }
      return;
    }

    if (!target.id) return;
    setBusyMessage(`Eliminando "${target.altText}"...`);
    try {
      await adminApi.deleteProductMedia(productId!, target.id);
      let remaining = sortedExistingMedia.filter((m) => m.id !== target.id);
      let nextCoverUrl: string | undefined;

      if (target.isCover || (coverImage && coverImage === target.url)) {
        const fallbackImg = remaining.find(
          (m) => (String(m.type).toUpperCase() !== 'VIDEO' && !isVideoUrl(m.url)) && m.id
        );
        if (fallbackImg?.id) {
          await adminApi.updateProductMedia(productId!, fallbackImg.id, { isCover: true }).catch(() => null);
          remaining = remaining.map((m) => ({ ...m, isCover: m.id === fallbackImg.id }));
          nextCoverUrl = fallbackImg.url;
        } else {
          nextCoverUrl = '/portfolio-hero.png';
        }
      }

      onMediaUpdated(remaining, nextCoverUrl);
    } catch (err: any) {
      setErrorMessage(err?.message || 'No se pudo eliminar el archivo multimedia.');
    } finally {
      setBusyMessage(null);
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#0E0C0A',
        border: '1px solid rgba(197,160,89,0.3)',
        borderRadius: '10px',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.9rem'
      }}
    >
      {/* Header & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <label style={{ display: 'block', color: '#C5A059', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.06em' }}>
            GALERÍA MULTIMEDIA DEL PRODUCTO ({displayItems.length})
          </label>
          <p style={{ margin: '0.25rem 0 0', color: '#A3998D', fontSize: '0.75rem', lineHeight: 1.4 }}>
            {isEditMode
              ? 'Los cambios se aplican al instante sin borrar ni duplicar el producto.'
              : 'Previsualiza, reordena y elige la portada antes de crear el producto.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            disabled={Boolean(busyMessage)}
            onClick={() => {
              if (uploadInputRef.current) {
                uploadInputRef.current.value = '';
                uploadInputRef.current.click();
              }
            }}
            style={{
              padding: '0.55rem 0.9rem',
              backgroundColor: '#C5A059',
              color: '#090807',
              border: 'none',
              borderRadius: '6px',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: busyMessage ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <Upload size={15} />
            <span>Subir Imágenes / Vídeos</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyMessage)}
            onClick={() => setShowMediaPicker(true)}
            style={{
              padding: '0.55rem 0.9rem',
              backgroundColor: 'rgba(197,160,89,0.15)',
              border: '1px solid rgba(197,160,89,0.5)',
              color: '#F3D89D',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '0.8rem',
              cursor: busyMessage ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            <FolderOpen size={15} />
            <span>Elegir de Biblioteca</span>
          </button>
        </div>
      </div>

      {/* Hidden inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        multiple
        accept={ACCEPTED_PRODUCT_MEDIA}
        onChange={(e) => {
          if (e.target.files?.length) handleUploadFiles(e.target.files);
        }}
        style={{ display: 'none' }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept={ACCEPTED_PRODUCT_MEDIA}
        onChange={handleReplaceFileSelected}
        style={{ display: 'none' }}
      />

      {/* Dropzone + Supported formats info note */}
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setIsDraggingFiles(true);
          }
        }}
        onDragLeave={() => setIsDraggingFiles(false)}
        onDrop={(e) => {
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            e.preventDefault();
            setIsDraggingFiles(false);
            handleUploadFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => {
          if (uploadInputRef.current && !busyMessage) {
            uploadInputRef.current.value = '';
            uploadInputRef.current.click();
          }
        }}
        style={{
          border: isDraggingFiles ? '2px dashed #C5A059' : '1px dashed rgba(197,160,89,0.35)',
          backgroundColor: isDraggingFiles ? 'rgba(197,160,89,0.12)' : 'rgba(197,160,89,0.04)',
          borderRadius: '8px',
          padding: '0.75rem 1rem',
          textAlign: 'center',
          cursor: busyMessage ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s ease'
        }}
      >
        <div style={{ fontSize: '0.78rem', color: '#F3D89D', fontWeight: 600 }}>
          Arrastra aquí varios archivos o haz clic para seleccionarlos
        </div>
        <div style={{ fontSize: '0.72rem', color: '#A3998D', marginTop: '0.2rem' }}>
          Formatos admitidos: <strong style={{ color: '#D4AF65' }}>JPG, PNG, WEBP, GIF, SVG, AVIF, MP4, WEBM, MOV</strong> · Arrastra tarjetas o usa ← / → para reordenar.
        </div>
      </div>

      {/* Busy / Error feedback */}
      {busyMessage && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.6rem 0.85rem',
            borderRadius: '6px',
            backgroundColor: 'rgba(197,160,89,0.15)',
            border: '1px solid rgba(197,160,89,0.4)',
            color: '#F3D89D',
            fontSize: '0.8rem'
          }}
        >
          <Loader2 size={15} style={{ animation: 'spinSlow 1s linear infinite' }} />
          <span>{busyMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            padding: '0.6rem 0.85rem',
            borderRadius: '6px',
            backgroundColor: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.4)',
            color: '#fca5a5',
            fontSize: '0.8rem'
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <AlertCircle size={15} />
            {errorMessage}
          </span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', padding: 0 }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Media Cards Grid */}
      {displayItems.length === 0 ? (
        <div
          style={{
            padding: '1.25rem',
            textAlign: 'center',
            color: '#8c8073',
            fontSize: '0.82rem',
            backgroundColor: '#141210',
            borderRadius: '8px',
            border: '1px solid rgba(197,160,89,0.15)'
          }}
        >
          Todavía no hay imágenes ni vídeos en esta galería. Sube archivos o elige desde la biblioteca.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 140px), 1fr))',
            gap: '0.75rem'
          }}
        >
          {displayItems.map((item, idx) => {
            const mediaSrc = getMediaUrl(item.url);
            const isBeingDragged = draggedIndex === idx;
            const isDropTarget = dragOverIndex === idx && draggedIndex !== null && draggedIndex !== idx;

            return (
              <div
                key={item.key}
                draggable
                onDragStart={() => setDraggedIndex(idx)}
                onDragOver={(e) => {
                  if (draggedIndex !== null) {
                    e.preventDefault();
                    setDragOverIndex(idx);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverIndex === idx) setDragOverIndex(null);
                }}
                onDrop={(e) => {
                  if (draggedIndex !== null) {
                    e.preventDefault();
                    e.stopPropagation();
                    const from = draggedIndex;
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                    handleReorder(from, idx);
                  }
                }}
                onDragEnd={() => {
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                style={{
                  backgroundColor: '#161310',
                  border: item.isCover
                    ? '2px solid #C5A059'
                    : isDropTarget
                      ? '2px dashed #F3D89D'
                      : '1px solid rgba(197,160,89,0.28)',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  opacity: isBeingDragged ? 0.55 : 1,
                  transition: 'border-color 0.15s ease, transform 0.15s ease'
                }}
              >
                {/* Thumbnail Area */}
                <div
                  onClick={() => setPreviewItem(item)}
                  title="Haz clic para previsualizar en grande"
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '4 / 3',
                    backgroundColor: '#050504',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {item.type === 'VIDEO' ? (
                    <>
                      <video
                        src={mediaSrc}
                        muted
                        playsInline
                        preload="metadata"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          backgroundColor: 'rgba(12,10,8,0.78)',
                          border: '1px solid rgba(197,160,89,0.8)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#F3D89D'
                        }}
                      >
                        <Play size={16} fill="#F3D89D" />
                      </div>
                    </>
                  ) : (
                    <img
                      src={mediaSrc}
                      alt={item.altText}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}

                  {/* Top-left: Order & Type indicator */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '6px',
                      left: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: 'rgba(9,8,7,0.85)',
                        color: '#E5D6C5',
                        border: '1px solid rgba(197,160,89,0.35)',
                        borderRadius: '4px',
                        padding: '2px 5px',
                        fontSize: '9px',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      <GripVertical size={10} color="#C5A059" />
                      #{idx + 1}
                    </span>
                    <span
                      style={{
                        backgroundColor: item.type === 'VIDEO' ? 'rgba(139,92,246,0.85)' : 'rgba(9,8,7,0.82)',
                        color: '#fff',
                        borderRadius: '4px',
                        padding: '2px 5px',
                        fontSize: '9px',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      {item.type === 'VIDEO' ? <Film size={10} /> : <ImageIcon size={10} />}
                      {item.type}
                    </span>
                  </div>

                  {/* Top-right: Cover Badge */}
                  {item.isCover && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '6px',
                        right: '6px',
                        backgroundColor: '#C5A059',
                        color: '#090807',
                        borderRadius: '4px',
                        padding: '2px 6px',
                        fontSize: '9px',
                        fontWeight: 800,
                        letterSpacing: '0.06em',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.6)'
                      }}
                    >
                      ★ PORTADA
                    </span>
                  )}

                  {/* Bottom-right: Preview button overlay */}
                  <button
                    type="button"
                    aria-label={`Previsualizar ${item.altText}`}
                    title="Previsualizar en grande"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewItem(item);
                    }}
                    style={{
                      position: 'absolute',
                      bottom: '6px',
                      right: '6px',
                      backgroundColor: 'rgba(9,8,7,0.8)',
                      border: '1px solid rgba(197,160,89,0.5)',
                      color: '#F3D89D',
                      borderRadius: '50%',
                      width: '28px',
                      height: '28px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Eye size={14} />
                  </button>
                </div>

                {/* Card Details & Action Controls */}
                <div style={{ padding: '0.55rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', flex: 1 }}>
                  <div
                    title={item.altText}
                    style={{
                      fontSize: '0.73rem',
                      color: '#E5D6C5',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {item.altText}
                  </div>

                  {/* Reorder + Cover row */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem' }}>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        type="button"
                        aria-label="Mover a la izquierda"
                        title="Mover antes"
                        disabled={idx === 0 || Boolean(busyMessage)}
                        onClick={() => handleReorder(idx, idx - 1)}
                        style={{
                          padding: '0.28rem 0.4rem',
                          backgroundColor: '#090807',
                          border: '1px solid rgba(197,160,89,0.3)',
                          borderRadius: '4px',
                          color: idx === 0 ? '#554d44' : '#F3D89D',
                          cursor: idx === 0 || busyMessage ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center'
                        }}
                      >
                        <ChevronLeft size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Mover a la derecha"
                        title="Mover después"
                        disabled={idx === displayItems.length - 1 || Boolean(busyMessage)}
                        onClick={() => handleReorder(idx, idx + 1)}
                        style={{
                          padding: '0.28rem 0.4rem',
                          backgroundColor: '#090807',
                          border: '1px solid rgba(197,160,89,0.3)',
                          borderRadius: '4px',
                          color: idx === displayItems.length - 1 ? '#554d44' : '#F3D89D',
                          cursor: idx === displayItems.length - 1 || busyMessage ? 'not-allowed' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center'
                        }}
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>

                    {item.type === 'IMAGE' ? (
                      <button
                        type="button"
                        disabled={item.isCover || Boolean(busyMessage)}
                        onClick={() => handleSetCover(item)}
                        title={item.isCover ? 'Ya es la imagen de portada' : 'Marcar como portada principal'}
                        style={{
                          flex: 1,
                          padding: '0.28rem 0.45rem',
                          backgroundColor: item.isCover ? 'rgba(197,160,89,0.22)' : 'transparent',
                          border: '1px solid rgba(197,160,89,0.4)',
                          borderRadius: '4px',
                          color: item.isCover ? '#F3D89D' : '#C5A059',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          cursor: item.isCover || busyMessage ? 'default' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.25rem',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <Star size={11} fill={item.isCover ? '#C5A059' : 'none'} />
                        <span>{item.isCover ? 'Portada' : 'Portada'}</span>
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.68rem', color: '#8c8073', fontStyle: 'italic' }}>Vídeo</span>
                    )}
                  </div>

                  {/* Replace & Delete row */}
                  <div style={{ display: 'flex', gap: '0.35rem', marginTop: 'auto' }}>
                    <button
                      type="button"
                      disabled={Boolean(busyMessage)}
                      onClick={() => handleTriggerReplace(item)}
                      title="Sustituir este archivo sin borrar el producto"
                      style={{
                        flex: 1,
                        padding: '0.32rem 0.45rem',
                        backgroundColor: 'rgba(197,160,89,0.1)',
                        border: '1px solid rgba(197,160,89,0.3)',
                        borderRadius: '4px',
                        color: '#E5D6C5',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: busyMessage ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.3rem'
                      }}
                    >
                      <RefreshCw size={11} />
                      <span>Sustituir</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(busyMessage)}
                      onClick={() => setConfirmDeleteItem(item)}
                      title="Eliminar este archivo"
                      aria-label={`Eliminar ${item.altText}`}
                      style={{
                        padding: '0.32rem 0.5rem',
                        backgroundColor: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.35)',
                        borderRadius: '4px',
                        color: '#f87171',
                        cursor: busyMessage ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Library Media Picker Modal */}
      <MediaPickerModal
        isOpen={showMediaPicker}
        multiple={true}
        title="Añadir Multimedia a la Galería del Producto"
        onClose={() => setShowMediaPicker(false)}
        onSelectUrls={handleAddFromLibrary}
      />

      {/* Large Preview Modal */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(6,5,4,0.92)',
            backdropFilter: 'blur(8px)',
            zIndex: 10060,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '900px',
              backgroundColor: '#12100E',
              border: '1px solid rgba(197,160,89,0.45)',
              borderRadius: '12px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '92dvh'
            }}
          >
            <div
              style={{
                padding: '0.85rem 1.15rem',
                borderBottom: '1px solid rgba(197,160,89,0.25)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                <span
                  style={{
                    backgroundColor: previewItem.type === 'VIDEO' ? '#7c3aed' : '#C5A059',
                    color: previewItem.type === 'VIDEO' ? '#fff' : '#090807',
                    padding: '2px 7px',
                    borderRadius: '4px',
                    fontSize: '10px',
                    fontWeight: 700,
                    flexShrink: 0
                  }}
                >
                  {previewItem.type}
                </span>
                {previewItem.isCover && (
                  <span
                    style={{
                      backgroundColor: 'rgba(197,160,89,0.2)',
                      color: '#F3D89D',
                      border: '1px solid #C5A059',
                      padding: '2px 7px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: 700,
                      flexShrink: 0
                    }}
                  >
                    ★ PORTADA
                  </span>
                )}
                <span
                  style={{
                    color: '#F3D89D',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {previewItem.altText}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Cerrar previsualización"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#A3998D',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  flexShrink: 0
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                padding: '1rem',
                backgroundColor: '#050504',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'auto',
                flex: 1
              }}
            >
              {previewItem.type === 'VIDEO' ? (
                <video
                  src={getMediaUrl(previewItem.url)}
                  controls
                  autoPlay
                  style={{ maxWidth: '100%', maxHeight: '72dvh', borderRadius: '6px' }}
                />
              ) : (
                <img
                  src={getMediaUrl(previewItem.url)}
                  alt={previewItem.altText}
                  style={{ maxWidth: '100%', maxHeight: '72dvh', objectFit: 'contain', borderRadius: '6px' }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Explicit Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div
          onClick={() => setConfirmDeleteItem(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(6px)',
            zIndex: 10060,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#141210',
              border: '1px solid rgba(239,68,68,0.45)',
              borderRadius: '12px',
              padding: '1.5rem',
              boxSizing: 'border-box',
              boxShadow: '0 20px 50px rgba(0,0,0,0.85)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(239,68,68,0.15)',
                  border: '1px solid rgba(239,68,68,0.4)',
                  color: '#f87171',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Trash2 size={18} />
              </div>
              <div>
                <h4 style={{ margin: 0, color: '#F3D89D', fontSize: '1.05rem', fontFamily: 'var(--font-serif, serif)' }}>
                  Eliminar archivo de la galería
                </h4>
                <span style={{ fontSize: '0.75rem', color: '#A3998D' }}>Confirmación requerida</span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.65rem',
                backgroundColor: '#090807',
                borderRadius: '8px',
                border: '1px solid rgba(197,160,89,0.2)',
                marginBottom: '1rem'
              }}
            >
              <div style={{ width: '52px', height: '42px', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#000', flexShrink: 0 }}>
                {confirmDeleteItem.type === 'VIDEO' ? (
                  <video src={getMediaUrl(confirmDeleteItem.url)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <img src={getMediaUrl(confirmDeleteItem.url)} alt={confirmDeleteItem.altText} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: '#E5D6C5', fontSize: '0.82rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {confirmDeleteItem.altText}
                </div>
                <div style={{ color: '#A3998D', fontSize: '0.72rem' }}>
                  {confirmDeleteItem.type}{confirmDeleteItem.isCover ? ' · Portada actual' : ''}
                </div>
              </div>
            </div>

            <p style={{ margin: '0 0 1.25rem', color: '#CBD5E1', fontSize: '0.85rem', lineHeight: 1.5 }}>
              ¿Seguro que deseas eliminar este archivo multimedia de la ficha del producto? Esta acción no elimina el producto.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                style={{
                  padding: '0.55rem 1rem',
                  backgroundColor: 'transparent',
                  border: '1px solid rgba(197,160,89,0.35)',
                  borderRadius: '6px',
                  color: '#A3998D',
                  cursor: 'pointer',
                  fontSize: '0.82rem'
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                style={{
                  padding: '0.55rem 1.1rem',
                  backgroundColor: '#DC2626',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <Trash2 size={14} />
                <span>Sí, eliminar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
