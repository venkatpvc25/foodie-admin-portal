import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormMessage } from '../components/FormMessage';
import { LoadingButton } from '../components/LoadingButton';
import { PageHeader } from '../components/PageHeader';
import { SideDrawer } from '../components/SideDrawer';
import { StatusBadge } from '../components/StatusBadge';
import type { AdminOrder, OrderStatus, PaymentStatus } from '../models/order';
import { adminRepository } from '../repos/adminRepository';

const orderStatuses: Array<OrderStatus | ''> = ['', 'PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
const paymentStatuses: Array<PaymentStatus | ''> = ['', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'];
type ActionMessage = { text: string; tone: 'success' | 'warning' | 'danger' };

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [status, setStatus] = useState<OrderStatus | ''>((searchParams.get('status') as OrderStatus | null) ?? '');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | ''>((searchParams.get('paymentStatus') as PaymentStatus | null) ?? '');
  const [restaurantId, setRestaurantId] = useState(searchParams.get('restaurantId') ?? '');
  const [customerId, setCustomerId] = useState(searchParams.get('customerId') ?? '');
  const [deliveryPartnerId, setDeliveryPartnerId] = useState(searchParams.get('deliveryPartnerId') ?? '');
  const [error, setError] = useState('');
  const [formMessage, setFormMessage] = useState<ActionMessage | null>(null);
  const [saving, setSaving] = useState(false);
  const [retryingPayout, setRetryingPayout] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<FormData | null>(null);

  async function loadOrders() {
    setError('');
    try {
      setOrders(await adminRepository.getOrders({ status, paymentStatus, restaurantId, customerId, deliveryPartnerId }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load orders');
    }
  }

  function applyFilters() {
    const nextParams = new URLSearchParams();
    if (status) nextParams.set('status', status);
    if (paymentStatus) nextParams.set('paymentStatus', paymentStatus);
    if (restaurantId) nextParams.set('restaurantId', restaurantId);
    if (customerId) nextParams.set('customerId', customerId);
    if (deliveryPartnerId) nextParams.set('deliveryPartnerId', deliveryPartnerId);
    setSearchParams(nextParams);
    void loadOrders();
  }

  async function openOrder(id: string) {
    setFormMessage(null);
    setSelected(await adminRepository.getOrder(id));
  }

  async function saveOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setPendingUpdate(new FormData(event.currentTarget));
  }

  async function confirmSaveOrder() {
    if (!selected || !pendingUpdate) return;
    setSaving(true);
    setFormMessage(null);
    try {
      const updated = await adminRepository.updateOrder(selected.id, {
        status: String(pendingUpdate.get('status')) as OrderStatus,
        paymentStatus: String(pendingUpdate.get('paymentStatus')) as PaymentStatus,
        deliveryPartnerId: optionalString(pendingUpdate.get('deliveryPartnerId')),
      });
      setSelected(updated);
      setPendingUpdate(null);
      setFormMessage({ text: `Order ${updated.id} updated successfully`, tone: 'success' });
      await loadOrders();
    } catch (saveError) {
      setFormMessage({ text: saveError instanceof Error ? saveError.message : 'Unable to update order', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  async function retryDeliveryPayout() {
    if (!selected || selected.deliveryPayoutStatus !== 'FAILED') return;
    setRetryingPayout(true);
    setFormMessage(null);
    try {
      const updated = await adminRepository.retryDeliveryPayout(selected.id);
      setSelected(updated);
      setFormMessage({ text: 'Delivery payout retry started', tone: 'success' });
      await loadOrders();
    } catch (retryError) {
      setFormMessage({
        text: retryError instanceof Error ? retryError.message : 'Unable to retry delivery payout',
        tone: 'danger',
      });
    } finally {
      setRetryingPayout(false);
    }
  }

  useEffect(() => {
    void loadOrders();
  }, []);

  return (
    <>
      <PageHeader eyebrow="Management" title="Orders" />
      <FormMessage message={formMessage?.text ?? ''} tone={formMessage?.tone} floating />
      <section className="panel">
        <form className="filter-bar order-filters" onSubmit={(event) => { event.preventDefault(); applyFilters(); }}>
          <select value={status} onChange={(event) => setStatus(event.target.value as OrderStatus | '')}>
            {orderStatuses.map((item) => <option key={item || 'all'} value={item}>{item || 'All order statuses'}</option>)}
          </select>
          <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value as PaymentStatus | '')}>
            {paymentStatuses.map((item) => <option key={item || 'all'} value={item}>{item || 'All payment statuses'}</option>)}
          </select>
          <input placeholder="Restaurant ID" value={restaurantId} onChange={(event) => setRestaurantId(event.target.value)} />
          <input placeholder="Customer ID" value={customerId} onChange={(event) => setCustomerId(event.target.value)} />
          <input placeholder="Delivery partner ID" value={deliveryPartnerId} onChange={(event) => setDeliveryPartnerId(event.target.value)} />
          <button type="submit">Filter</button>
        </form>
        <FormMessage message={error} tone="danger" />
        <div className="data-table">
          <div className="data-row data-head order-grid">
            <span>Order</span>
            <span>Customer</span>
            <span>Restaurant</span>
            <span>Status</span>
            <span>Payment</span>
          </div>
          {orders.map((order) => (
            <button type="button" className="data-row order-grid row-button" key={order.id} onClick={() => void openOrder(order.id)}>
              <strong>{order.id}</strong>
              <span>{order.customerName ?? order.customerId ?? '-'}</span>
              <span>{order.restaurantName ?? order.restaurantId ?? '-'}</span>
              <StatusBadge>{order.status}</StatusBadge>
              <span>{order.paymentStatus}</span>
            </button>
          ))}
        </div>
      </section>
      {selected && (
        <SideDrawer eyebrow="Edit order" title={selected.id} onClose={() => setSelected(null)}>
          <dl className="details-list drawer-details">
            <dt>Customer</dt>
            <dd>{selected.customerName ?? selected.customerId ?? '-'}</dd>
            <dt>Restaurant</dt>
            <dd>{selected.restaurantName ?? selected.restaurantId ?? '-'}</dd>
            <dt>Delivery partner</dt>
            <dd>{selected.deliveryPartnerName ?? selected.deliveryPartnerId ?? '-'}</dd>
            <dt>Order status</dt>
            <dd><StatusBadge>{selected.status}</StatusBadge></dd>
            <dt>Payment status</dt>
            <dd><StatusBadge>{selected.paymentStatus}</StatusBadge></dd>
            <dt>Total</dt>
            <dd>{formatCurrency(selected.totalAmount ?? selected.grossAmount)}</dd>
            <dt>Razorpay order</dt>
            <dd>{selected.razorpayOrderId ?? '-'}</dd>
            <dt>Razorpay payment</dt>
            <dd>{selected.razorpayPaymentId ?? '-'}</dd>
            <dt>Restaurant transfer</dt>
            <dd>{selected.restaurantTransferId ?? '-'}</dd>
            <dt>Admin transfer</dt>
            <dd>{selected.adminTransferId ?? '-'}</dd>
            <dt>Delivery transfer</dt>
            <dd>{selected.deliveryPartnerRazorpayTransferId ?? selected.deliveryTransferId ?? '-'}</dd>
            <dt>Delivery payout amount</dt>
            <dd>{formatCurrency(selected.deliveryPartnerPayoutAmount ?? undefined)}</dd>
            <dt>Delivery payout</dt>
            <dd>
              <span className="status-stack">
                <StatusBadge tone={selected.deliveryPayoutStatus === 'FAILED' ? 'danger' : 'default'}>
                  {selected.deliveryPayoutStatus ?? '-'}
                </StatusBadge>
                {selected.deliveryPayoutStatus === 'FAILED' && (
                  <LoadingButton
                    type="button"
                    className="secondary-button compact-button"
                    isLoading={retryingPayout}
                    loadingLabel="Retrying..."
                    onClick={() => void retryDeliveryPayout()}
                  >
                    Retry payout
                  </LoadingButton>
                )}
              </span>
            </dd>
            <dt>Refund</dt>
            <dd>
              <span className="status-stack">
                <StatusBadge tone={selected.refundSupported ? 'default' : 'danger'}>
                  {selected.refundStatus ?? (selected.refundSupported ? 'Supported' : 'NOT_SUPPORTED')}
                </StatusBadge>
                <button type="button" className="secondary-button compact-button" disabled={!selected.refundSupported || !selected.refundEligible}>
                  Refund
                </button>
              </span>
            </dd>
          </dl>
          {selected.paymentTimeline && selected.paymentTimeline.length > 0 && (
            <section className="drawer-section">
              <h2>Payment timeline</h2>
              <div className="timeline-list">
                {selected.paymentTimeline.map((event, index) => (
                  <article className="timeline-item" key={`${event.status}-${index}`}>
                    <StatusBadge>{event.status}</StatusBadge>
                    <span>{event.message ?? '-'}</span>
                    <small>{formatDate(event.createdAt)}</small>
                  </article>
                ))}
              </div>
            </section>
          )}
          <form className="form-grid two-column" onSubmit={saveOrder}>
            <label>Status<select name="status" defaultValue={selected.status}>{orderStatuses.filter(Boolean).map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label>Payment status<select name="paymentStatus" defaultValue={selected.paymentStatus}>{paymentStatuses.filter(Boolean).map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label>Delivery partner ID<input name="deliveryPartnerId" defaultValue={selected.deliveryPartnerId ?? ''} /></label>
            <LoadingButton type="submit" isLoading={saving} loadingLabel="Saving...">
              Save order
            </LoadingButton>
          </form>
        </SideDrawer>
      )}
      {pendingUpdate && selected && (
        <ConfirmDialog
          title="Update order?"
          message="This can affect customer, restaurant, delivery, and payment workflows."
          confirmLabel="Update order"
          busy={saving}
          onCancel={() => setPendingUpdate(null)}
          onConfirm={() => void confirmSaveOrder()}
        />
      )}
    </>
  );
}

function optionalString(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text || undefined;
}

function formatCurrency(value?: number) {
  if (typeof value !== 'number') return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
