import { Navigate, Route, Routes } from 'react-router-dom';
import { ScrollToTop } from './shared/components/ScrollToTop';
import { OwnerProtectedRoute } from './shared/routes/OwnerProtectedRoute';
import { PlatformProtectedRoute } from './platform/routes/PlatformProtectedRoute';
import { OwnerLayout } from './shared/layouts/OwnerLayout';
import OwnerLoginPage from './owner/auth/pages/LoginPage';
import OwnerForgotPasswordPage from './owner/auth/pages/ForgotPasswordPage';
import OwnerResetPasswordPage from './owner/auth/pages/ResetPasswordPage';
import OwnerDashboardPage from './owner/dashboard/pages/DashboardPage';
import ProductsPage from './owner/products/pages/ProductsPage';
import ProductFormPage from './owner/products/pages/ProductFormPage';
import OrdersPage from './owner/orders/pages/OrdersPage';
import OrderDetailPage from './owner/orders/pages/OrderDetailPage';
import StorePage from './owner/store/pages/StorePage';
import StoreLayout from './store/layouts/StoreLayout';
import StoreFrontPage from './store/pages/StoreFrontPage';
import ProductDetailPage from './store/pages/ProductDetailPage';
import CartPage from './store/pages/CartPage';
import PaymentResultPage from './store/pages/PaymentResultPage';
import CustomerLoginPage from './store/auth/pages/CustomerLoginPage';
import CustomerRegisterPage from './store/auth/pages/CustomerRegisterPage';
import CustomerForgotPasswordPage from './store/auth/pages/CustomerForgotPasswordPage';
import CustomerResetPasswordPage from './store/auth/pages/CustomerResetPasswordPage';
import PlatformLoginPage from './platform/auth/pages/PlatformLoginPage';
import CreateStorePage from './platform/stores/pages/CreateStorePage';

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
      <Route path="/" element={<Navigate to="/platform/login" replace />} />

      <Route path="/tienda/:slug" element={<StoreLayout />}>
        <Route index element={<StoreFrontPage />} />
        <Route path="producto/:productId" element={<ProductDetailPage />} />
        <Route path="carrito" element={<CartPage />} />
        <Route path="pago/exito" element={<PaymentResultPage variant="success" />} />
        <Route path="pago/pendiente" element={<PaymentResultPage variant="pendiente" />} />
        <Route path="pago/error" element={<PaymentResultPage variant="error" />} />
        <Route path="ingresar" element={<CustomerLoginPage />} />
        <Route path="registro" element={<CustomerRegisterPage />} />
        <Route path="recuperar-clave" element={<CustomerForgotPasswordPage />} />
        <Route path="restablecer-clave/:uid/:token" element={<CustomerResetPasswordPage />} />
      </Route>

      <Route path="/store/:storeId" element={<StoreLayout />}>
        <Route index element={<StoreFrontPage />} />
        <Route path="producto/:productId" element={<ProductDetailPage />} />
        <Route path="carrito" element={<CartPage />} />
        <Route path="pago/exito" element={<PaymentResultPage variant="success" />} />
        <Route path="pago/pendiente" element={<PaymentResultPage variant="pendiente" />} />
        <Route path="pago/error" element={<PaymentResultPage variant="error" />} />
        <Route path="ingresar" element={<CustomerLoginPage />} />
        <Route path="registro" element={<CustomerRegisterPage />} />
        <Route path="recuperar-clave" element={<CustomerForgotPasswordPage />} />
        <Route path="restablecer-clave/:uid/:token" element={<CustomerResetPasswordPage />} />
      </Route>
      <Route path="/store" element={<StoreFrontPage />} />

      <Route path="/platform/login" element={<PlatformLoginPage />} />
      <Route element={<PlatformProtectedRoute />}>
        <Route path="/platform/stores/new" element={<CreateStorePage />} />
      </Route>

      <Route path="/owner/login" element={<OwnerLoginPage />} />
      <Route path="/owner/recuperar-clave" element={<OwnerForgotPasswordPage />} />
      <Route path="/owner/restablecer-clave/:uid/:token" element={<OwnerResetPasswordPage />} />

      <Route element={<OwnerProtectedRoute />}>
        <Route element={<OwnerLayout />}>
          <Route path="/owner" element={<OwnerDashboardPage />} />
          <Route path="/owner/products" element={<ProductsPage />} />
          <Route path="/owner/products/new" element={<ProductFormPage />} />
          <Route path="/owner/products/:id/edit" element={<ProductFormPage />} />
          <Route path="/owner/store" element={<StorePage />} />
          <Route path="/owner/orders" element={<OrdersPage />} />
          <Route path="/owner/orders/:id" element={<OrderDetailPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
