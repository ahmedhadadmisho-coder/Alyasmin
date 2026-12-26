import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RequireAdmin, RequireCustomer } from './components/ui/RouteGuards';
import { ToastContainer } from './components/ui/ToastContainer';
import { StoreProvider } from './context/StoreContext';
import { StoreLayout } from './layouts/StoreLayout';
import { AddressesPage } from './pages/store/AddressesPage';
import { CartPage } from './pages/store/CartPage';
import { CategoriesPage } from './pages/store/CategoriesPage';
import { CheckoutPage } from './pages/store/CheckoutPage';
import { HomePage } from './pages/store/HomePage';
import { InvoicePage } from './pages/store/InvoicePage';
import { LoginPage } from './pages/store/LoginPage';
import { OrderDetailPage } from './pages/store/OrderDetailPage';
import { OrdersPage } from './pages/store/OrdersPage';
import { ProductDetailPage } from './pages/store/ProductDetailPage';
import { ProductsPage } from './pages/store/ProductsPage';
import { RegisterPage } from './pages/store/RegisterPage';

// Lazy-load the entire /admin application bundle so shoppers never download admin code
const AdminLayout = lazy(() => import('./layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })),
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminInventoryPage = lazy(() =>
  import('./pages/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage })),
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })),
);
const AdminDeliveryPage = lazy(() =>
  import('./pages/admin/AdminDeliveryPage').then((m) => ({ default: m.AdminDeliveryPage })),
);
const AdminInvoicesPage = lazy(() =>
  import('./pages/admin/AdminInvoicesPage').then((m) => ({ default: m.AdminInvoicesPage })),
);
const AdminReviewsPage = lazy(() =>
  import('./pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage })),
);
const AdminAuditLogsPage = lazy(() =>
  import('./pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage })),
);

function AdminLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F2F4F2] text-sm font-medium text-brand-900">
      جارٍ تحميل لوحة الإدارة...
    </div>
  );
}

export function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* Customer Storefront Routes */}
          <Route element={<StoreLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/account/addresses"
              element={
                <RequireCustomer>
                  <AddressesPage />
                </RequireCustomer>
              }
            />
            <Route
              path="/checkout"
              element={
                <RequireCustomer>
                  <CheckoutPage />
                </RequireCustomer>
              }
            />
            <Route
              path="/orders"
              element={
                <RequireCustomer>
                  <OrdersPage />
                </RequireCustomer>
              }
            />
            <Route
              path="/orders/:orderNumber"
              element={
                <RequireCustomer>
                  <OrderDetailPage />
                </RequireCustomer>
              }
            />
            <Route
              path="/invoices/:invoiceNumber"
              element={
                <RequireCustomer>
                  <InvoicePage />
                </RequireCustomer>
              }
            />
          </Route>

          {/* Completely Separate Admin Routes (Lazy-Loaded Chunk) */}
          <Route
            path="/admin/login"
            element={
              <Suspense fallback={<AdminLoadingFallback />}>
                <AdminLoginPage />
              </Suspense>
            }
          />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<AdminLoadingFallback />}>
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              </Suspense>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="delivery" element={<AdminDeliveryPage />} />
            <Route path="invoices" element={<AdminInvoicesPage />} />
            <Route path="invoices/:invoiceNumber" element={<InvoicePage adminView />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </StoreProvider>
  );
}
export default App;
