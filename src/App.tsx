import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { AdminRoute } from './components/AdminRoute';
import { AuditLogsPage } from './screens/AuditLogsPage';
import { DashboardPage } from './screens/DashboardPage';
import { LoginPage } from './screens/LoginPage';
import { OrdersPage } from './screens/OrdersPage';
import { RestaurantsPage } from './screens/RestaurantsPage';
import { CouponsPage } from './screens/CouponsPage';
import { UnauthorizedPage } from './screens/UnauthorizedPage';
import { UsersPage } from './screens/UsersPage';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route
        path="/"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="restaurants" element={<RestaurantsPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="coupons" element={<CouponsPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="admin/users" element={<UsersPage />} />
        <Route path="admin/restaurants" element={<RestaurantsPage />} />
        <Route path="admin/orders" element={<OrdersPage />} />
        <Route path="admin/coupons" element={<CouponsPage />} />
        <Route path="admin/audit-logs" element={<AuditLogsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
