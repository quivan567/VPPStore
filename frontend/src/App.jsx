import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import CustomerLayout from './layouts/CustomerLayout'
import AdminLayout from './layouts/AdminLayout'
import ProtectedRoute, { GuestRoute } from './routes/ProtectedRoute'
import { ROLES } from './utils/constants'
import { trackEvent } from './utils/tracking'

import HomePage from './pages/customer/HomePage'
import ProductListPage from './pages/customer/ProductListPage'
import ProductDetailPage from './pages/customer/ProductDetailPage'
import CartPage from './pages/customer/CartPage'
import CheckoutPage from './pages/customer/CheckoutPage'
import PaymentResultPage from './pages/customer/PaymentResultPage'
import OrderSuccessPage from './pages/customer/OrderSuccessPage'
import AccountLayout from './pages/customer/account/AccountLayout'
import ProfilePage from './pages/customer/account/ProfilePage'
import OrdersPage from './pages/customer/account/OrdersPage'
import OrderDetailPage from './pages/customer/account/OrderDetailPage'

import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'

import DashboardPage from './pages/admin/DashboardPage'
import AdminProductsPage from './pages/admin/ProductsPage'
import AdminProductDetailPage from './pages/admin/ProductDetailPage'
import AdminProductFormPage from './pages/admin/ProductFormPage'
import AdminCategoriesPage from './pages/admin/CategoriesPage'
import AdminUsersPage from './pages/admin/UsersPage'
import AdminUserDetailPage from './pages/admin/UserDetailPage'
import AdminOrdersPage from './pages/admin/OrdersPage'
import AdminOrderDetailPage from './pages/admin/OrderDetailPage'
import AdminTrackingPage from './pages/admin/TrackingPage'
import AdminCouponsPage from './pages/admin/CouponsPage'

import NotFoundPage from './pages/NotFoundPage'

function RouteEffects() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
    trackEvent('page_view', { path: pathname })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <RouteEffects />
      <Routes>
        {/* ---------- Khu vuc khach hang (Guest + Customer + Admin deu truy cap duoc) ---------- */}
        <Route element={<CustomerLayout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductListPage />} />
          <Route path="products/:id" element={<ProductDetailPage />} />
          <Route path="cart" element={<CartPage />} />
          {/* VNPay chuyen ve (cong khai: phien dang nhap co the da het han khi khach thanh toan lau) */}
          <Route path="payment/vnpay-return" element={<PaymentResultPage />} />

          {/* Can dang nhap (Customer hoac Admin) */}
          <Route element={<ProtectedRoute />}>
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="order-success/:id" element={<OrderSuccessPage />} />
            <Route path="account" element={<AccountLayout />}>
              <Route index element={<ProfilePage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
            </Route>
          </Route>
        </Route>

        {/* ---------- Dang nhap / Dang ky (chi cho khach chua dang nhap) ---------- */}
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route element={<GuestRoute />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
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
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="users/:id" element={<AdminUserDetailPage />} />
            <Route path="tracking" element={<AdminTrackingPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}
