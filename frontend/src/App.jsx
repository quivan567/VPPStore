import { lazy, useEffect, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import CustomerLayout from './layouts/CustomerLayout'
import ProtectedRoute, { GuestRoute } from './routes/ProtectedRoute'
import { ROLES } from './utils/constants'
import { trackEvent } from './utils/tracking'
import RouteContent from './routes/RouteContent'

import HomePage from './pages/customer/HomePage'

const AdminLayout = lazy(() => import('./layouts/AdminLayout'))
const ProductListPage = lazy(() => import('./pages/customer/ProductListPage'))
const ProductDetailPage = lazy(() => import('./pages/customer/ProductDetailPage'))
const CartPage = lazy(() => import('./pages/customer/CartPage'))
const CheckoutPage = lazy(() => import('./pages/customer/CheckoutPage'))
const PaymentResultPage = lazy(() => import('./pages/customer/PaymentResultPage'))
const OrderSuccessPage = lazy(() => import('./pages/customer/OrderSuccessPage'))
const AccountLayout = lazy(() => import('./pages/customer/account/AccountLayout'))
const ProfilePage = lazy(() => import('./pages/customer/account/ProfilePage'))
const OrdersPage = lazy(() => import('./pages/customer/account/OrdersPage'))
const OrderDetailPage = lazy(() => import('./pages/customer/account/OrderDetailPage'))
const NotificationsPage = lazy(() => import('./pages/customer/account/NotificationsPage'))

const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'))

const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'))
const AdminPromotionsPage = lazy(() => import('./pages/admin/PromotionsPage'))
const AdminProductsPage = lazy(() => import('./pages/admin/ProductsPage'))
const AdminProductDetailPage = lazy(() => import('./pages/admin/ProductDetailPage'))
const AdminProductFormPage = lazy(() => import('./pages/admin/ProductFormPage'))
const AdminCategoriesPage = lazy(() => import('./pages/admin/CategoriesPage'))
const AdminClassificationsPage = lazy(() => import('./pages/admin/ClassificationsPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/UsersPage'))
const AdminUserDetailPage = lazy(() => import('./pages/admin/UserDetailPage'))
const AdminOrdersPage = lazy(() => import('./pages/admin/OrdersPage'))
const AdminOrderDetailPage = lazy(() => import('./pages/admin/OrderDetailPage'))
const AdminTrackingPage = lazy(() => import('./pages/admin/TrackingPage'))
const AdminCouponsPage = lazy(() => import('./pages/admin/CouponsPage'))

const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function RouteEffects() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  useEffect(() => {
    trackEvent('page_view', { path: pathname })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <RouteEffects />
      <RouteContent>
        <Routes>
          {/* ---------- Khu vuc khach hang (Guest + Customer + Admin deu truy cap duoc) ---------- */}
          <Route element={<CustomerLayout />}>
            <Route index element={<HomePage />} />
            <Route path="products" element={<ProductListPage />} />
            <Route path="products/:id" element={<ProductDetailPage />} />
            <Route path="cart" element={<CartPage />} />
            {/* VNPay chuyen ve (cong khai: phien dang nhap co the da het han khi khach thanh toan lau) */}
            <Route path="payment/vnpay-return" element={<PaymentResultPage />} />

            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route element={<GuestRoute />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Can dang nhap (Customer hoac Admin) */}
            <Route element={<ProtectedRoute />}>
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="order-success/:id" element={<OrderSuccessPage />} />
              <Route path="account" element={<AccountLayout />}>
                <Route index element={<ProfilePage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="orders/:id" element={<OrderDetailPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>
            </Route>
          </Route>

          {/* ---------- Khu vuc quan tri: CHI ADMIN ---------- */}
          <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="products/new" element={<AdminProductFormPage />} />
              <Route path="products/:id" element={<AdminProductDetailPage />} />
              <Route path="products/:id/edit" element={<AdminProductFormPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="categories/classifications" element={<AdminClassificationsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="orders/:id" element={<AdminOrderDetailPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="users/:id" element={<AdminUserDetailPage />} />
              <Route path="tracking" element={<AdminTrackingPage />} />
              <Route path="promotions" element={<AdminPromotionsPage />} />
              <Route path="coupons" element={<AdminCouponsPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </RouteContent>
    </>
  )
}
