import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { portfolioApi, getMediaUrl } from '../services/portfolioApi';
import { ArtworkLightbox } from '../components/ui/ArtworkLightbox';
import type { Project, ProjectSheet } from '../types';
import './Proyectos.css';

export const Proyectos: React.FC = () => {
  const { proyectoSlug } = useParams<{ proyectoSlug?: string }>();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSheetLightbox, setActiveSheetLightbox] = useState<ProjectSheet | null>(null);

  useEffect(() => {
    let isMounted = true;
    portfolioApi.getProjects().then((data) => {
      if (!isMounted) return;
      const activeProjects = data.filter((p) => p.active !== false);
      activeProjects.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
      setProjects(activeProjects);
      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Find active project by slug, or default to the first project
  const currentProjectIndex = useMemo(() => {
    if (!projects.length) return -1;
    if (!proyectoSlug) return 0;
    const idx = projects.findIndex((p) => p.slug === proyectoSlug);
    return idx >= 0 ? idx : 0;
  }, [projects, proyectoSlug]);

  const currentProject = projects[currentProjectIndex] || null;

  const prevProject = currentProjectIndex > 0 ? projects[currentProjectIndex - 1] : null;
  const nextProject = currentProjectIndex >= 0 && currentProjectIndex < projects.length - 1
    ? projects[currentProjectIndex + 1]
    : null;

  // Extract sheets for current project
  const sheets: ProjectSheet[] = useMemo(() => {
    if (!currentProject) return [];
    if (currentProject.sheets && currentProject.sheets.length > 0) {
      return currentProject.sheets;
    }
    if (currentProject.gallery && currentProject.gallery.length > 0) {
      return currentProject.gallery.map((imgUrl, idx) => ({
        id: `sheet-${idx + 1}`,
        number: String(idx + 1).padStart(2, '0'),
        title: `LÁMINA ${String(idx + 1).padStart(2, '0')}`,
        subtitle: currentProject.title,
        imageUrl: imgUrl
      }));
    }
    if (currentProject.coverImage) {
      return [{
        id: 'sheet-1',
        number: '01',
        title: 'ARTE PRINCIPAL',
        subtitle: currentProject.subtitle || currentProject.title,
        imageUrl: currentProject.coverImage
      }];
    }
    return [];
  }, [currentProject]);

  // Convert sheets to artwork format for the existing ArtworkLightbox modal
  const lightboxArtworks = useMemo(() => {
    return sheets.map((s) => ({
      id: s.id,
      slug: s.id,
      title: `${s.number} / ${s.title}`,
      subtitle: s.subtitle,
      coverImage: s.imageUrl,
      serviceIds: [],
      category: currentProject?.projectName || currentProject?.client || 'Proyecto Editorial'
    } as Project));
  }, [sheets, currentProject]);

  const activeArtworkForLightbox = useMemo(() => {
    if (!activeSheetLightbox) return null;
    return {
      id: activeSheetLightbox.id,
      slug: activeSheetLightbox.id,
      title: `${activeSheetLightbox.number} / ${activeSheetLightbox.title}`,
      subtitle: activeSheetLightbox.subtitle,
      coverImage: activeSheetLightbox.imageUrl,
      serviceIds: [],
      category: currentProject?.projectName || currentProject?.client || 'Proyecto Editorial'
    } as Project;
  }, [activeSheetLightbox, currentProject]);

  if (loading) {
    return (
      <div className="proyectos-page" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div style={{ color: '#63574b', fontSize: '11px', letterSpacing: '0.25em', textTransform: 'uppercase' }}>
          Cargando proyectos profesionales...
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="proyectos-page" style={{ textAlign: 'center', padding: '5rem 2rem' }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', color: '#1a1510' }}>No se encontraron proyectos</h2>
        <Link to="/portfolio" style={{ color: '#2e432c', textDecoration: 'underline' }}>
          Ir a la Galería de Ilustraciones
        </Link>
      </div>
    );
  }

  return (
    <div className="proyectos-page">
      <div className="proyectos-container">

        {/* Top Subtle Switcher Bar (when multiple projects exist) */}
        {projects.length > 1 && (
          <div className="project-switcher-bar">
            <span style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#8c7d6d', fontWeight: 600 }}>
              PROYECTOS PROFESIONALES
            </span>
            <div className="project-pills">
              {projects.map((p, idx) => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/proyectos/${p.slug}`)}
                  className={`project-pill-btn ${p.slug === currentProject.slug ? 'active' : ''}`}
                >
                  {p.title.startsWith('PROJECT') ? p.title : `PROJECT ${String(idx + 1).padStart(2, '0')}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Editorial Header Section (Mockup Page 2) */}
        <section className="project-editorial-header">
          {/* Left Title Block with Vertical Accent Bar */}
          <div className="project-title-block">
            <h1 className="project-main-title">
              {currentProject.title}
            </h1>
            {currentProject.subtitle && (
              <p className="project-subtitle">
                {currentProject.subtitle}
              </p>
            )}
          </div>

          {/* Right Metadata Block */}
          <div className="project-meta-table">
            {currentProject.client && (
              <div className="project-meta-row">
                <span className="project-meta-label">Client:</span>
                <span className="project-meta-value">{currentProject.client}</span>
              </div>
            )}
            {currentProject.role && (
              <div className="project-meta-row">
                <span className="project-meta-label">Role:</span>
                <div className="project-meta-value">
                  {currentProject.role}
                </div>
              </div>
            )}
            {(currentProject.projectName || currentProject.conceptText) && (
              <div className="project-meta-row">
                <span className="project-meta-label">Project:</span>
                <span className="project-meta-value">
                  {currentProject.projectName || currentProject.conceptText}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Editorial Description Paragraph */}
        {currentProject.description && (
          <div className="project-description-box">
            <p className="project-description-text">
              {currentProject.description}
            </p>
          </div>
        )}

        {/* Horizontal Editorial Sheets (Láminas) */}
        <section className="project-sheets-list">
          {sheets.map((sheet, index) => (
            <div key={sheet.id || index} className="project-sheet-card">
              {/* Sheet Header Bar */}
              <div className="project-sheet-header-bar">
                <span className="project-sheet-number-title">
                  {sheet.number ? `${sheet.number} / ` : ''}{sheet.title || `LÁMINA ${String(index + 1).padStart(2, '0')}`}
                </span>
                {sheet.subtitle && (
                  <>
                    <span className="project-sheet-divider">|</span>
                    <span className="project-sheet-subtitle">{sheet.subtitle}</span>
                  </>
                )}
              </div>

              {/* Sheet Image Plate */}
              <div
                className="project-sheet-image-wrapper"
                onClick={() => setActiveSheetLightbox(sheet)}
                title="Haz clic para ampliar la lámina en alta resolución"
              >
                <img
                  src={getMediaUrl(sheet.imageUrl)}
                  alt={sheet.title || `Lámina ${index + 1}`}
                  loading="lazy"
                  className="project-sheet-img"
                />
              </div>
            </div>
          ))}
        </section>

        {/* Bottom Botanical Divider & Navigation (Mockup Top Page 3) */}
        <section className="project-bottom-nav">
          <div className="project-botanical-divider">
            <div className="botanical-line" />
            <img src="/botanical-leaf.png" alt="Botanical leaf ornament" className="botanical-center-icon" />
            <div className="botanical-line" />
          </div>

          <div className="project-next-prev-controls">
            {prevProject ? (
              <Link to={`/proyectos/${prevProject.slug}`} className="project-nav-link" style={{ textAlign: 'left' }}>
                <span className="project-nav-label">← PREVIOUS PROJECT</span>
                <span className="project-nav-target-title">{prevProject.title}</span>
              </Link>
            ) : (
              <Link to="/portfolio" className="project-all-link">
                ← IR A LA GALERÍA
              </Link>
            )}

            {nextProject ? (
              <Link to={`/proyectos/${nextProject.slug}`} className="project-nav-link" style={{ textAlign: 'right', marginLeft: 'auto' }}>
                <span className="project-nav-label">NEXT PROJECT →</span>
                <span className="project-nav-target-title">{nextProject.title}</span>
              </Link>
            ) : (
              <Link to="/portfolio" className="project-all-link" style={{ marginLeft: 'auto' }}>
                EXPLORAR GALERÍA →
              </Link>
            )}
          </div>
        </section>

      </div>

      {/* Lightbox Modal for Full Plate Inspection */}
      <ArtworkLightbox
        artwork={activeArtworkForLightbox}
        artworks={lightboxArtworks}
        onClose={() => setActiveSheetLightbox(null)}
        onSelectArtwork={(art) => {
          const match = sheets.find((s) => s.id === art.id);
          if (match) setActiveSheetLightbox(match);
        }}
      />
    </div>
  );
};
