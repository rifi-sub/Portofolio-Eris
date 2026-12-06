import type { Service, Project, Product, ProductCategory, ProductReview, WorkflowStep, FAQItem, GalleryCategory, Illustration } from '../types';
import { mockServices, mockProjects, mockProducts, mockWorkflowSteps, mockFAQs, mockGalleryCategories, mockIllustrations } from '../data/mockData';

export const getApiBase = () => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return 'https://alilyback.duckdns.org/eris/api/portfolio';
  }
  return 'http://localhost:5000/api/portfolio';
};

export const API_BASE = getApiBase();

export const getMediaUrl = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) return url;

  // Local frontend static assets
  if (
    url.startsWith('/assets/') ||
    url.startsWith('/def/') ||
    url.startsWith('/projects/') ||
    url.startsWith('/gallery/') ||
    url.startsWith('/botanical-') ||
    url.startsWith('/header_') ||
    url.startsWith('/divider_') ||
    url === '/portfolio-hero.png' ||
    url.startsWith('/srv-') ||
    url.startsWith('/proc-') ||
    url.startsWith('/bg-hero') ||
    url === '/favicon.svg' ||
    url === '/icons.svg'
  ) {
    return url;
  }

  const base = getApiBase().replace(/\/api\/portfolio\/?$/, '');

  if (url.startsWith('/api/') || url.startsWith('api/')) {
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${base}${cleanUrl}`;
  }

  if (url.startsWith('/uploads/') || url.startsWith('uploads/')) {
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${base}/api${cleanUrl}`;
  }

  if (url.startsWith('/')) {
    return `${base}${url}`;
  }

  return `${base}/api/portfolio/media/file/${url}`;
};

// Helper genérico para peticiones con fallback
async function fetchWithFallback<T>(url: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data) && data.length === 0) return fallback;
    return data as T;
  } catch (err) {
    console.warn(`[portfolioApi] Error cargando desde API (${url}), usando fallback datos locales:`, err);
    return fallback;
  }
}

export interface ContentSection {
  id: string;
  page: string;
  sectionKey: string;
  title?: string;
  subtitle?: string;
  content?: string;
  images?: string;
  metadata?: string;
}

// Transformadores para desempaquetar JSON strings de Prisma si aplica
function parseProject(p: any): Project {
  let sheets = p.sheets;
  if (typeof sheets === 'string') {
    try {
      sheets = JSON.parse(sheets || '[]');
    } catch {
      sheets = [];
    }
  }
  const gallery = typeof p.gallery === 'string' ? JSON.parse(p.gallery || '[]') : (p.gallery || []);
  if ((!sheets || sheets.length === 0) && Array.isArray(gallery) && gallery.length > 0) {
    sheets = gallery.map((img: string, idx: number) => ({
      id: `sheet-${idx + 1}`,
      number: String(idx + 1).padStart(2, '0'),
      title: `LÁMINA ${String(idx + 1).padStart(2, '0')}`,
      subtitle: p.title,
      imageUrl: img
    }));
  }

  return {
    ...p,
    sheets,
    serviceIds: typeof p.serviceIds === 'string' ? JSON.parse(p.serviceIds || '[]') : (p.serviceIds || []),
    software: typeof p.software === 'string' ? JSON.parse(p.software || '[]') : (p.software || []),
    gallery,
    tags: typeof p.tags === 'string' ? JSON.parse(p.tags || '[]') : (p.tags || []),
    testimonial: p.testimonialAuthor ? {
      author: p.testimonialAuthor,
      role: p.testimonialRole || '',
      company: p.testimonialCompany || '',
      text: p.testimonialText || ''
    } : p.testimonial
  };
}

function parseService(s: any): Service {
  return {
    ...s,
    deliverables: typeof s.deliverables === 'string' ? JSON.parse(s.deliverables || '[]') : (s.deliverables || [])
  };
}

function parseProduct(p: any): Product {
  let details = p.details;
  if (typeof details === 'string') {
    const trimmed = details.trim();
    if (trimmed) {
      try {
        details = JSON.parse(trimmed);
      } catch {
        details = p.details;
      }
    } else {
      details = null;
    }
  }
  return {
    ...p,
    details,
    images: typeof p.images === 'string' ? JSON.parse(p.images || '[]') : (p.images || []),
    tags: typeof p.tags === 'string' ? JSON.parse(p.tags || '[]') : (p.tags || []),
    media: (p.media || []).map((m: any) => ({ ...m, type: String(m.type).toUpperCase() === 'VIDEO' ? 'VIDEO' : 'IMAGE' })),
    reviews: p.reviews || [],
    productCategory: p.productCategory || undefined
  };
}

export interface Review {
  id: string;
  author: string;
  role?: string;
  company?: string;
  rating: number;
  text: string;
  avatarUrl?: string;
  photos?: string;
  order?: number;
  active?: boolean;
}

export const portfolioApi = {
  // --- PÚBLICO ---
  getProjects: async (): Promise<Project[]> => {
    const raw = await fetchWithFallback<any[]>(`${API_BASE}/projects`, mockProjects);
    return raw.map(parseProject);
  },

  getProjectBySlug: async (slug: string): Promise<Project | undefined> => {
    try {
      const res = await fetch(`${API_BASE}/projects/${slug}`);
      if (res.ok) {
        const raw = await res.json();
        return parseProject(raw);
      }
    } catch (e) {
      // ignore
    }
    return mockProjects.find(p => p.slug === slug);
  },

  getGalleryCategories: async (): Promise<GalleryCategory[]> => {
    return fetchWithFallback<GalleryCategory[]>(`${API_BASE}/gallery-categories`, mockGalleryCategories);
  },

  getIllustrations: async (categorySlug?: string): Promise<Illustration[]> => {
    const url = categorySlug && categorySlug !== 'all' && categorySlug !== 'todas'
      ? `${API_BASE}/illustrations?category=${encodeURIComponent(categorySlug)}`
      : `${API_BASE}/illustrations`;
    const fallbackFiltered = categorySlug && categorySlug !== 'all' && categorySlug !== 'todas'
      ? mockIllustrations.filter(i => (i.categoryName?.toLowerCase() === categorySlug.toLowerCase() || i.category?.slug === categorySlug))
      : mockIllustrations;
    return fetchWithFallback<Illustration[]>(url, fallbackFiltered);
  },

  getServices: async (): Promise<Service[]> => {
    const raw = await fetchWithFallback<any[]>(`${API_BASE}/services`, mockServices);
    return raw.map(parseService);
  },

  getServiceBySlug: async (slug: string): Promise<Service | undefined> => {
    try {
      const res = await fetch(`${API_BASE}/services/${slug}`);
      if (res.ok) {
        const raw = await res.json();
        return parseService(raw);
      }
    } catch (e) {
      // ignore
    }
    return mockServices.find(s => s.slug === slug);
  },

  getProducts: async (): Promise<Product[]> => {
    const raw = await fetchWithFallback<any[]>(`${API_BASE}/products`, mockProducts);
    return raw.map(parseProduct);
  },

  getCategories: async (): Promise<ProductCategory[]> => {
    return fetchWithFallback<ProductCategory[]>(`${API_BASE}/categories`, []);
  },

  getProductBySlug: async (slug: string): Promise<Product | undefined> => {
    try {
      const res = await fetch(`${API_BASE}/products/${slug}`);
      if (res.ok) {
        const raw = await res.json();
        return parseProduct(raw);
      }
    } catch (e) {
      // ignore
    }
    return mockProducts.find(p => p.slug === slug);
  },

  getWorkflowSteps: async (): Promise<WorkflowStep[]> => {
    return fetchWithFallback<WorkflowStep[]>(`${API_BASE}/workflow`, mockWorkflowSteps);
  },

  getFAQs: async (): Promise<FAQItem[]> => {
    return fetchWithFallback<FAQItem[]>(`${API_BASE}/faqs`, mockFAQs);
  },

  getReviews: async (): Promise<Review[]> => {
    return fetchWithFallback<Review[]>(`${API_BASE}/reviews`, []);
  },

  getProductReviews: async (productId: string): Promise<ProductReview[]> => {
    try {
      const res = await fetch(`${API_BASE}/products/${productId}/reviews`);
      if (res.ok) return res.json();
    } catch (e) {
      // ignore
    }
    return [];
  },

  sendCommissionRequest: async (data: any) => {
    try {
      const res = await fetch(`${API_BASE}/commissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Error al enviar la solicitud');
      return res.json();
    } catch (err) {
      console.warn('[portfolioApi] Fallback de envío de encargo:', err);
      return { success: true, localOnly: true };
    }
  },

  getContentSection: async (sectionKey: string, defaultSection?: Partial<ContentSection>): Promise<Partial<ContentSection>> => {
    try {
      const res = await fetch(`${API_BASE}/content/${sectionKey}`);
      if (res.ok) return await res.json();
    } catch (e) {
      // ignore
    }
    return defaultSection || {};
  }
};
