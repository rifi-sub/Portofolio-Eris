import React, { useEffect, useState, useMemo } from 'react';
import { Eye } from 'lucide-react';
import { portfolioApi, getMediaUrl } from '../services/portfolioApi';
import { ArtworkLightbox } from '../components/ui/ArtworkLightbox';
import type { GalleryCategory, Illustration, Project } from '../types';
import './Portfolio.css';

export const Portfolio: React.FC = () => {
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [illustrations, setIllustrations] = useState<Illustration[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [activeLightboxArtwork, setActiveLightboxArtwork] = useState<Project | null>(null);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      portfolioApi.getGalleryCategories(),
      portfolioApi.getIllustrations()
    ]).then(([catsData, illsData]) => {
      if (!isMounted) return;

      const activeCats = catsData.filter((c) => c.active !== false);
      activeCats.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

      const activeIlls = illsData.filter((i) => i.active !== false);
      activeIlls.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

      setCategories(activeCats);
      setIllustrations(activeIlls);

      // Check if there is a 'character-design' category and select it by default,
      // or default to 'all' / first category if preferred.
      const charDesign = activeCats.find((c) => c.slug === 'character-design');
      if (charDesign) {
        setSelectedCategorySlug('character-design');
      } else {
        setSelectedCategorySlug('all');
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Selected Category Object
  const selectedCategory = useMemo(() => {
    if (selectedCategorySlug === 'all') return null;
    return categories.find((c) => c.slug === selectedCategorySlug) || null;
  }, [categories, selectedCategorySlug]);

  // Selected Category Display Title
  const activeTitle = useMemo(() => {
    if (selectedCategorySlug === 'all') return 'All Illustrations';
    return selectedCategory ? selectedCategory.name : 'Illustration Gallery';
  }, [selectedCategorySlug, selectedCategory]);

  // Filtered Illustrations
  const filteredIllustrations = useMemo(() => {
    if (selectedCategorySlug === 'all') return illustrations;
    return illustrations.filter((ill) => {
      if (ill.categoryId && selectedCategory && ill.categoryId === selectedCategory.id) {
        return true;
      }
      if (ill.categoryName && selectedCategory && ill.categoryName.toLowerCase() === selectedCategory.name.toLowerCase()) {
        return true;
      }
      if (ill.category?.slug === selectedCategorySlug) {
        return true;
      }
      return false;
    });
  }, [illustrations, selectedCategorySlug, selectedCategory]);

  // Transform filtered illustrations into Project interface for the existing ArtworkLightbox modal
  const lightboxArtworks: Project[] = useMemo(() => {
    return filteredIllustrations.map((ill) => ({
      id: ill.id,
      slug: ill.slug,
      title: ill.title,
      subtitle: ill.subtitle,
      coverImage: ill.imageUrl,
      category: ill.categoryName || ill.category?.name || 'Ilustración',
      serviceIds: [],
      description: ill.description
    }));
  }, [filteredIllustrations]);

  return (
    <div className="gallery-page-container">
      {/* Centered Editorial Header Ornament & Title (Mockup Page 3) */}
      <div className="gallery-editorial-header">
        <div className="gallery-title-wrapper">
          <span className="gallery-title-arrow">↠</span>
          <h1 className="gallery-main-title">
            ILLUSTRATION GALLERY
          </h1>
          <span className="gallery-title-arrow">↞</span>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="gallery-layout-grid">
        {/* Left Column: Vertical Menu with Categories */}
        <aside className="gallery-sidebar-categories">
          <h2 className="categories-section-title">
            CATEGORIES
          </h2>

          <div className="categories-menu-list">
            {/* All Illustrations Category («Todas») */}
            <button
              onClick={() => setSelectedCategorySlug('all')}
              className={`category-menu-btn ${selectedCategorySlug === 'all' ? 'active' : ''}`}
            >
              <span>All Illustrations</span>
              <span className="category-count-badge">({illustrations.length})</span>
            </button>

            {/* Dynamic Categories */}
            {categories.map((cat) => {
              const count = illustrations.filter((i) => {
                if (i.categoryId === cat.id) return true;
                if (i.categoryName && i.categoryName.toLowerCase() === cat.name.toLowerCase()) return true;
                if (i.category?.slug === cat.slug) return true;
                return false;
              }).length;

              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategorySlug(cat.slug)}
                  className={`category-menu-btn ${selectedCategorySlug === cat.slug ? 'active' : ''}`}
                >
                  <span>{cat.name}</span>
                  {count > 0 && <span className="category-count-badge">({count})</span>}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Column: Mosaic with Illustrations */}
        <main className="gallery-main-content">
          <h2 className="category-heading-title">
            {activeTitle}
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '5rem', color: '#7a7367', fontSize: '11px', letterSpacing: '0.2em' }}>
              CARGANDO ILUSTRACIONES...
            </div>
          ) : filteredIllustrations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem', color: '#7a7367', fontSize: '12px' }}>
              No hay ilustraciones disponibles en esta categoría por el momento.
            </div>
          ) : (
            <>
              {/* Mosaic Grid (4 Columns Desktop matching Mockup) */}
              <div className="gallery-mosaic-grid">
                {filteredIllustrations.map((ill) => {
                  const artworkItem: Project = {
                    id: ill.id,
                    slug: ill.slug,
                    title: ill.title,
                    subtitle: ill.subtitle,
                    coverImage: ill.imageUrl,
                    category: ill.categoryName || ill.category?.name || 'Ilustración',
                    serviceIds: [],
                    description: ill.description
                  };

                  return (
                    <div
                      key={ill.id}
                      className="gallery-artwork-card"
                      onClick={() => setActiveLightboxArtwork(artworkItem)}
                    >
                      <div className="artwork-image-frame">
                        <img
                          src={getMediaUrl(ill.imageUrl)}
                          alt={ill.title}
                          loading="lazy"
                          className="artwork-img"
                        />
                        <div className="artwork-hover-overlay">
                          <span className="artwork-view-tag">
                            <Eye size={13} />
                            <span>Ver Detalle</span>
                          </span>
                        </div>
                      </div>

                      {/* Caption Title Below Image */}
                      <span className="artwork-caption-title">
                        {ill.title}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Works Count Footer (Mockup Page 3: "12 works") */}
              <div className="gallery-bottom-counter">
                {filteredIllustrations.length} {filteredIllustrations.length === 1 ? 'work' : 'works'}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Lightbox Modal for Full Artwork Inspection */}
      <ArtworkLightbox
        artwork={activeLightboxArtwork}
        artworks={lightboxArtworks}
        onClose={() => setActiveLightboxArtwork(null)}
        onSelectArtwork={(art) => setActiveLightboxArtwork(art)}
      />
    </div>
  );
};
