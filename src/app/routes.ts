import { createElement } from "react";
import { createBrowserRouter } from "react-router";
import { RootLayout } from "./layouts/RootLayout";
import { HomePage } from "./pages/HomePage";
import { CollectionsPage } from "./pages/CollectionsPage";
import { ServicesPage } from "./pages/ServicesPage";
import { PortfolioPage } from "./pages/PortfolioPage";
import { AboutPage } from "./pages/AboutPage";
import { ContactPage } from "./pages/ContactPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { CarpetCalculatorPage } from "./pages/CarpetCalculatorPage";
import { CategoryDetailPage, ProductDetailPage } from "./pages/PublicCatalogPages";

function VisualizerLoading() {
  return createElement(
    "main",
    { className: "viz-page viz-route-loading", "aria-busy": true },
    "Opening the room studio…",
  );
}

const loadVisualizerPage = async () => {
  const { VisualizerPage } = await import("./pages/VisualizerPage");
  return { Component: VisualizerPage };
};
const loadAdminAuth = async () => {
  const { AdminAuthProvider } = await import('../admin/AuthContext');
  return { Component: AdminAuthProvider };
};
const loadAdminLogin = async () => {
  const { AdminLoginPage } = await import('../admin/AdminLoginPage');
  return { Component: AdminLoginPage };
};
const loadAdminLayout = async () => {
  const { AdminLayout } = await import('../admin/AdminLayout');
  return { Component: AdminLayout };
};
const loadAdminDashboard = async () => {
  const { AdminDashboardPage } = await import('../admin/AdminLayout');
  return { Component: AdminDashboardPage };
};
const loadAdminProducts = async () => {
  const { ProductsPage } = await import('../admin/ProductsPage');
  return { Component: ProductsPage };
};
const loadAdminCategories = async () => {
  const { CategoriesPage } = await import('../admin/CategoriesPage');
  return { Component: CategoriesPage };
};
const loadAdminMedia = async () => {
  const { MediaPage } = await import('../admin/MediaPage');
  return { Component: MediaPage };
};
const loadAdminBanners = async () => {
  const { BannersPage } = await import('../admin/BannersPage');
  return { Component: BannersPage };
};
const loadAdminEnhancer = async () => {
  const { ImageEnhancerPage } = await import('../admin/ImageEnhancerPage');
  return { Component: ImageEnhancerPage };
};
const loadAdminSettings = async () => {
  const { SettingsPage } = await import('../admin/SettingsPage');
  return { Component: SettingsPage };
};
const loadAdminSeo = async () => {
  const { SeoPage } = await import('../admin/SeoPage');
  return { Component: SeoPage };
};

export const router = createBrowserRouter([
  {
    path: "/admin",
    lazy: loadAdminAuth,
    children: [
      { path: "login", lazy: loadAdminLogin },
      {
        lazy: loadAdminLayout,
        children: [
          { index: true, lazy: loadAdminDashboard },
          { path: "products", lazy: loadAdminProducts },
          { path: "categories", lazy: loadAdminCategories },
          { path: "media", lazy: loadAdminMedia },
          { path: "banners", lazy: loadAdminBanners },
          { path: "image-enhancer", lazy: loadAdminEnhancer },
          { path: "settings", lazy: loadAdminSettings },
          { path: "seo", lazy: loadAdminSeo },
        ],
      },
    ],
  },
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: HomePage },
      { path: "collections", Component: CollectionsPage },
      { path: "collections/:categorySlug", Component: CategoryDetailPage },
      { path: "products/:slug", Component: ProductDetailPage },
      { path: "services", Component: ServicesPage },
      { path: "portfolio", Component: PortfolioPage },
      { path: "about", Component: AboutPage },
      { path: "contact", Component: ContactPage },
      { path: "visualize", lazy: loadVisualizerPage, HydrateFallback: VisualizerLoading },
      { path: "visualizer", lazy: loadVisualizerPage, HydrateFallback: VisualizerLoading },
      { path: "carpet-calculator", Component: CarpetCalculatorPage },
      { path: "*", Component: NotFoundPage },
    ],
  },
]);
