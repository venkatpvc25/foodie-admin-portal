import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormMessage } from '../components/FormMessage';
import { LoadingButton } from '../components/LoadingButton';
import { PageHeader } from '../components/PageHeader';
import { SideDrawer } from '../components/SideDrawer';
import { StatusBadge } from '../components/StatusBadge';
import type { AdminCoupon, AdminCouponRequest, CouponDiscountType } from '../models/coupon';
import { adminRepository } from '../repos/adminRepository';

type ActionMessage = { text: string; tone: 'success' | 'warning' | 'danger' };
type PendingCouponAction = 'activate' | 'deactivate' | 'delete';

export function CouponsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [active, setActive] = useState(searchParams.get('active') ?? '');
  const [restaurantId, setRestaurantId] = useState(searchParams.get('restaurantId') ?? '');
  const [selected, setSelected] = useState<AdminCoupon | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [formMessage, setFormMessage] = useState<ActionMessage | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingCouponAction | null>(null);

  async function loadCoupons(nextFilters = { active, restaurantId }) {
    setError('');
    try {
      setCoupons(await adminRepository.getCoupons(nextFilters));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load coupons');
    }
  }

  function applyFilters() {
    const nextParams = new URLSearchParams();
    if (active) nextParams.set('active', active);
    if (restaurantId) nextParams.set('restaurantId', restaurantId);
    setSearchParams(nextParams);
  }

  async function openCoupon(id: string) {
    setCreating(false);
    setSelected(await adminRepository.getCoupon(id));
  }

  async function saveCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = couponPayload(form);
    const validationError = validateCouponPayload(payload);
    if (validationError) {
      setFormMessage({ text: validationError, tone: 'danger' });
      return;
    }

    setSaving(true);
    setFormMessage(null);
    try {
      const saved = creating
        ? await adminRepository.createCoupon(payload)
        : await adminRepository.updateCoupon(String(selected?.id), payload);
      setSelected(saved);
      setCreating(false);
      setFormMessage({ text: `${saved.code} ${creating ? 'created' : 'updated'} successfully`, tone: 'success' });
      await loadCoupons();
    } catch (saveError) {
      setFormMessage({ text: saveError instanceof Error ? saveError.message : 'Unable to save coupon', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  async function runCouponAction() {
    if (!selected || !pendingAction) return;
    setSaving(true);
    setFormMessage(null);
    try {
      if (pendingAction === 'delete') {
        await adminRepository.deleteCoupon(selected.id);
        setFormMessage({ text: `${selected.code} deleted`, tone: 'success' });
        setSelected(null);
      } else {
        const updated = pendingAction === 'activate'
          ? await adminRepository.activateCoupon(selected.id)
          : await adminRepository.deactivateCoupon(selected.id);
        setSelected(updated);
        setFormMessage({ text: `${updated.code} ${updated.active ? 'activated' : 'deactivated'}`, tone: 'success' });
      }
      setPendingAction(null);
      await loadCoupons();
    } catch (actionError) {
      setFormMessage({ text: actionError instanceof Error ? actionError.message : 'Unable to update coupon', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const nextActive = searchParams.get('active') ?? '';
    const nextRestaurantId = searchParams.get('restaurantId') ?? '';
    setActive(nextActive);
    setRestaurantId(nextRestaurantId);
    void loadCoupons({ active: nextActive, restaurantId: nextRestaurantId });
  }, [searchParams]);

  return (
    <>
      <PageHeader
        eyebrow="Management"
        title="Coupons"
        actions={<button type="button" onClick={() => { setSelected(null); setCreating(true); }}>Create Coupon</button>}
      />
      <FormMessage message={formMessage?.text ?? ''} tone={formMessage?.tone} floating />
      <section className="panel">
        <form className="filter-bar" onSubmit={(event) => { event.preventDefault(); applyFilters(); }}>
          <select value={active} onChange={(event) => setActive(event.target.value)}>
            <option value="">All coupons</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
          <input placeholder="Restaurant ID" value={restaurantId} onChange={(event) => setRestaurantId(event.target.value)} />
          <button type="submit">Filter</button>
        </form>
        <FormMessage message={error} tone="danger" />
        <div className="data-table">
          <div className="data-row data-head coupon-grid">
            <span>Code</span>
            <span>Scope</span>
            <span>Discount</span>
            <span>Status</span>
          </div>
          {coupons.map((coupon) => (
            <button type="button" className="data-row coupon-grid row-button" key={coupon.id} onClick={() => void openCoupon(coupon.id)}>
              <strong>{coupon.code}</strong>
              <span>{coupon.restaurantName ?? coupon.restaurantId ?? 'Global coupon'}</span>
              <span>{coupon.discountType ?? '-'} {coupon.discountValue ?? '-'}</span>
              <span className="status-stack">
                <StatusBadge tone={coupon.active ? 'default' : 'danger'}>{coupon.active ? 'Active' : 'Inactive'}</StatusBadge>
                {couponState(coupon).map((state) => <StatusBadge key={state} tone={state === 'Expired' ? 'danger' : 'default'}>{state}</StatusBadge>)}
              </span>
            </button>
          ))}
        </div>
      </section>
      {(creating || selected) && (
        <SideDrawer
          eyebrow={creating ? 'Create coupon' : 'Edit coupon'}
          title={creating ? 'New coupon' : selected?.code ?? 'Coupon'}
          onClose={() => { setCreating(false); setSelected(null); }}
        >
          <form className="form-grid two-column" onSubmit={saveCoupon}>
            <label>Code<input name="code" defaultValue={selected?.code ?? ''} required /></label>
            <label>Description<input name="description" defaultValue={selected?.description ?? ''} /></label>
            <label>Discount type<select name="discountType" defaultValue={selected?.discountType ?? 'PERCENTAGE'}>{(['PERCENTAGE', 'FIXED', 'FLAT'] as CouponDiscountType[]).map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label>Discount value<input name="discountValue" type="number" step="0.01" defaultValue={selected?.discountValue ?? 0} required /></label>
            <label>Max discount<input name="maxDiscountAmount" type="number" step="0.01" defaultValue={selected?.maxDiscountAmount ?? ''} /></label>
            <label>Min order<input name="minOrderAmount" type="number" step="0.01" defaultValue={selected?.minOrderAmount ?? ''} /></label>
            <label>Restaurant ID<input name="restaurantId" defaultValue={selected?.restaurantId ?? ''} placeholder="Leave empty for global" /></label>
            <label>Valid from<input name="validFrom" type="datetime-local" defaultValue={toDateTimeLocal(selected?.validFrom)} /></label>
            <label>Valid to<input name="validTo" type="datetime-local" defaultValue={toDateTimeLocal(selected?.validTo ?? selected?.validUntil)} /></label>
            <label>Usage limit<input name="usageLimit" type="number" defaultValue={selected?.usageLimit ?? ''} /></label>
            <label className="checkbox-label"><input name="active" type="checkbox" defaultChecked={selected?.active ?? true} /> Active</label>
            <LoadingButton type="submit" isLoading={saving} loadingLabel="Saving...">{creating ? 'Create coupon' : 'Save coupon'}</LoadingButton>
          </form>
          {selected && (
            <section className="drawer-section">
              <h2>Usage</h2>
              <p className="muted">{selected.usedCount ?? 0} / {selected.usageLimit ?? 'Unlimited'}</p>
              <div className="button-row">
                {selected.active ? (
                  <button type="button" className="secondary-button" onClick={() => setPendingAction('deactivate')}>Deactivate</button>
                ) : (
                  <button type="button" onClick={() => setPendingAction('activate')}>Activate</button>
                )}
                <button type="button" className="danger-button" onClick={() => setPendingAction('delete')}>Delete</button>
              </div>
            </section>
          )}
        </SideDrawer>
      )}
      {pendingAction && selected && (
        <ConfirmDialog
          title={`${pendingAction[0].toUpperCase()}${pendingAction.slice(1)} ${selected.code}?`}
          message="This updates coupon availability for customers."
          confirmLabel={pendingAction === 'delete' ? 'Delete coupon' : pendingAction === 'activate' ? 'Activate coupon' : 'Deactivate coupon'}
          destructive={pendingAction === 'delete'}
          busy={saving}
          onCancel={() => setPendingAction(null)}
          onConfirm={() => void runCouponAction()}
        />
      )}
    </>
  );
}

function couponPayload(form: FormData): AdminCouponRequest {
  return {
    code: String(form.get('code') ?? '').trim(),
    description: optionalString(form.get('description')),
    discountType: String(form.get('discountType') ?? 'PERCENTAGE') as CouponDiscountType,
    discountValue: Number(form.get('discountValue') ?? 0),
    maxDiscountAmount: optionalNumber(form.get('maxDiscountAmount')),
    minOrderAmount: optionalNumber(form.get('minOrderAmount')),
    restaurantId: optionalString(form.get('restaurantId')) ?? null,
    active: form.get('active') === 'on',
    validFrom: optionalString(form.get('validFrom')),
    validTo: optionalString(form.get('validTo')),
    usageLimit: optionalNumber(form.get('usageLimit')),
  };
}

function validateCouponPayload(payload: AdminCouponRequest) {
  if (!payload.code) return 'Coupon code is required';
  if (!payload.discountValue || payload.discountValue <= 0) return 'Discount value must be greater than zero';
  return '';
}

function couponState(coupon: AdminCoupon) {
  const states: string[] = [coupon.restaurantId ? 'Restaurant-specific' : 'Global coupon'];
  const now = Date.now();
  const validFrom = coupon.validFrom ? new Date(coupon.validFrom).getTime() : null;
  const validTo = coupon.validTo || coupon.validUntil ? new Date(String(coupon.validTo ?? coupon.validUntil)).getTime() : null;
  if (validTo && validTo < now) states.push('Expired');
  if (validFrom && validFrom > now) states.push('Starts later');
  states.push(`Usage: ${coupon.usedCount ?? 0} / ${coupon.usageLimit ?? 'Unlimited'}`);
  return states;
}

function optionalString(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text || undefined;
}

function optionalNumber(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text ? Number(text) : undefined;
}

function toDateTimeLocal(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 16);
}
