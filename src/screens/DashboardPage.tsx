import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FormMessage } from '../components/FormMessage';
import { PageHeader } from '../components/PageHeader';
import type { AdminDashboard } from '../models/dashboard';
import { adminRepository } from '../repos/adminRepository';

const dashboardLabels: Array<[keyof AdminDashboard, string, 'number' | 'currency', string]> = [
  ['userCount', 'Total users', 'number', '/users'],
  ['customerCount', 'Customers', 'number', '/users?role=CUSTOMER'],
  ['restaurantUserCount', 'Restaurant users', 'number', '/users?role=RESTAURANT'],
  ['deliveryPartnerCount', 'Delivery partners', 'number', '/users?role=DELIVERY_PARTNER'],
  ['restaurantCount', 'Restaurants', 'number', '/restaurants'],
  ['orderCount', 'Total orders', 'number', '/orders'],
  ['paidOrderCount', 'Paid orders', 'number', '/orders?paymentStatus=PAID'],
  ['grossOrderValue', 'Gross order value', 'currency', '/orders?paymentStatus=PAID'],
  ['platformCommissionTotal', 'Platform commission', 'currency', '/orders?paymentStatus=PAID'],
  ['restaurantPayoutTotal', 'Restaurant payout total', 'currency', '/orders?paymentStatus=PAID'],
  ['deliveryPayoutTotal', 'Delivery payout total', 'currency', '/orders?paymentStatus=PAID'],
  ['activeCouponCount', 'Active coupons', 'number', '/coupons?active=true'],
];

function formatValue(rawValue: number | undefined, type: 'number' | 'currency') {
  const value = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : 0;

  if (type === 'currency') {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
  }
  return new Intl.NumberFormat('en-IN').format(value);
}

export function DashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      setDashboard(await adminRepository.getDashboard());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Admin dashboard"
        actions={
        <button type="button" onClick={loadDashboard}>
          Refresh
        </button>
        }
      />
      <FormMessage message={error} tone="danger" />
      {loading && <p className="muted">Loading dashboard...</p>}
      {dashboard && (
        <section className="metric-grid" aria-label="Business metrics">
          {dashboardLabels.map(([key, label, type, to]) => (
            <Link className="metric-card metric-link" key={key} to={to} aria-label={`Open ${label}`}>
              <span>{label}</span>
              <strong>{formatValue(dashboard[key], type)}</strong>
            </Link>
          ))}
        </section>
      )}
    </>
  );
}
