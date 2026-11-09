import React from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { Home } from '../pages/Home';
import { Portfolio } from '../pages/Portfolio';
import { Proyectos } from '../pages/Proyectos';
import { Servicios } from '../pages/Servicios';
import { DetalleServicio } from '../pages/DetalleServicio';
import { SolicitarPresupuesto } from '../pages/SolicitarPresupuesto';
import { ProcesoDeTrabajo } from '../pages/ProcesoDeTrabajo';
import { Contrato } from '../pages/Contrato';
import { TiendaHome } from '../pages/TiendaHome';
import { FichaProducto } from '../pages/FichaProducto';
import { SobreMi } from '../pages/SobreMi';
import { Contacto } from '../pages/Contacto';
import { ClientPortalEncargo } from '../pages/ClientPortalEncargo';
import { FAQ } from '../pages/FAQ';
import { Resenas } from '../pages/Resenas';
import { Cesta } from '../pages/Cesta';
import { CartProvider } from '../shop/CartContext';

// Admin imports
import { AdminAuthProvider } from '../admin/context/AdminAuthContext';
import { ProtectedAdminRoute } from '../admin/components/ProtectedAdminRoute';
import { AdminLayout } from '../admin/components/AdminLayout';
import { AdminLogin } from '../admin/pages/AdminLogin';
import { AdminDashboard } from '../admin/pages/AdminDashboard';
import { AdminContentEditor } from '../admin/pages/AdminContentEditor';
import { AdminProjects } from '../admin/pages/AdminProjects';
import { AdminServices } from '../admin/pages/AdminServices';
import { AdminProducts } from '../admin/pages/AdminProducts';
import { AdminMediaLibrary } from '../admin/pages/AdminMediaLibrary';
import { AdminReviews } from '../admin/pages/AdminReviews';
import { AdminCommissions } from '../admin/pages/AdminCommissions';
import { AdminCategories } from '../admin/pages/AdminCategories';
import { AdminGalleryCategories } from '../admin/pages/AdminGalleryCategories';
import { AdminIllustrations } from '../admin/pages/AdminIllustrations';
import { AdminOrders } from '../admin/pages/AdminOrders';

// Wrapper that renders Layout with nested routes via <Outlet>
const WithLayout: React.FC = () => (
  <Layout>
    <Outlet />
  </Layout>
);

// Wrapper for Admin pages with AdminLayout
const WithAdminLayout: React.FC = () => (
  <ProtectedAdminRoute>
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  </ProtectedAdminRoute>
);

export const AppRouter: React.FC = () => {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
        <CartProvider>
        <Routes>
          {/* Home: owns its nav, footer and full scroll height — NO Layout wrapper */}
          <Route path="/" element={<Home />} />

          {/* All public routes share standard Layout */}
          <Route element={<WithLayout />}>
            {/* 1. Proyectos Profesionales (Projects - Artbook Editorial) */}
            <Route path="/proyectos" element={<Proyectos />} />
            <Route path="/proyectos/:proyectoSlug" element={<Proyectos />} />
            <Route path="/projects" element={<Proyectos />} />
            <Route path="/projects/:proyectoSlug" element={<Proyectos />} />

            {/* 2. Galería de Ilustraciones (Illustration Gallery - Mosaico por Categorías) */}
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/galeria" element={<Portfolio />} />
            <Route path="/gallery" element={<Portfolio />} />
            <Route path="/portfolio/:proyectoSlug" element={<Proyectos />} />

            {/* Dedicated Hiring Services */}
            <Route path="/servicios" element={<Servicios />} />
            <Route path="/servicios/presupuesto" element={<SolicitarPresupuesto />} />
            <Route path="/servicios/:servicioSlug" element={<DetalleServicio />} />
            <Route path="/portfolio/presupuesto" element={<SolicitarPresupuesto />} />

            {/* Area Privada de Encargo del Cliente (Sin registro, mediante enlace mágico) */}
            <Route path="/cliente/encargo" element={<ClientPortalEncargo />} />

            <Route path="/proceso-de-trabajo" element={<ProcesoDeTrabajo />} />
            <Route path="/contrato" element={<Contrato />} />

            <Route path="/tienda" element={<TiendaHome />} />
            <Route path="/tienda/:productoSlug" element={<FichaProducto />} />
            <Route path="/cesta" element={<Cesta />} />

            <Route path="/sobre-mi" element={<SobreMi />} />
            <Route path="/contacto" element={<Contacto />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/reseñas" element={<Resenas />} />
          </Route>

          {/* Admin Login (sin layout de admin) */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Admin Protected Routes */}
          <Route element={<WithAdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/projects" element={<AdminProjects />} />
            <Route path="/admin/illustrations" element={<AdminIllustrations />} />
            <Route path="/admin/gallery-categories" element={<AdminGalleryCategories />} />
            <Route path="/admin/content" element={<AdminContentEditor />} />
            <Route path="/admin/services" element={<AdminServices />} />
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/media" element={<AdminMediaLibrary />} />
            <Route path="/admin/reviews" element={<AdminReviews />} />
            <Route path="/admin/commissions" element={<AdminCommissions />} />
          </Route>
        </Routes>
        </CartProvider>
      </BrowserRouter>
    </AdminAuthProvider>
  );
};
