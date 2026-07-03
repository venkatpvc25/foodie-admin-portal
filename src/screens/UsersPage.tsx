import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormMessage } from '../components/FormMessage';
import { LoadingButton } from '../components/LoadingButton';
import { PageHeader } from '../components/PageHeader';
import { SideDrawer } from '../components/SideDrawer';
import { StatusBadge } from '../components/StatusBadge';
import type { UserRole } from '../models/auth';
import type { AdminUser, AdminUserCreateRequest } from '../models/user';
import { adminRepository } from '../repos/adminRepository';
import { useAuth } from '../state/auth/AuthContext';

const roles: Array<UserRole | ''> = ['', 'ADMIN', 'CUSTOMER', 'RESTAURANT', 'DELIVERY_PARTNER'];
const blockedOptions = ['', 'true', 'false'] as const;
const missingRazorpayOptions = ['', 'true'] as const;
type BlockedFilter = (typeof blockedOptions)[number];
type MissingRazorpayFilter = (typeof missingRazorpayOptions)[number];
type CreateMode = 'RESTAURANT' | 'DELIVERY_PARTNER';
type ActionMessage = { text: string; tone: 'success' | 'warning' | 'danger' };

export function UsersPage() {
  const { session } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [role, setRole] = useState<UserRole | ''>((searchParams.get('role') as UserRole | null) ?? '');
  const [blocked, setBlocked] = useState<BlockedFilter>((searchParams.get('blocked') as BlockedFilter | null) ?? '');
  const [missingRazorpayAccount, setMissingRazorpayAccount] = useState<MissingRazorpayFilter>(
    (searchParams.get('missingRazorpayAccount') as MissingRazorpayFilter | null) ?? '',
  );
  const [createMode, setCreateMode] = useState<CreateMode | null>(null);
  const [error, setError] = useState('');
  const [formMessage, setFormMessage] = useState<ActionMessage | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingBlockUser, setPendingBlockUser] = useState<AdminUser | null>(null);

  async function loadUsers(nextFilters = { role, search, blocked, missingRazorpayAccount }) {
    setError('');
    try {
      setUsers(await adminRepository.getUsers(nextFilters));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load users');
    }
  }

  function applyFilters() {
    const nextParams = new URLSearchParams();
    if (search) nextParams.set('search', search);
    if (role) nextParams.set('role', role);
    if (blocked) nextParams.set('blocked', blocked);
    if (missingRazorpayAccount) nextParams.set('missingRazorpayAccount', missingRazorpayAccount);
    setSearchParams(nextParams);
  }

  async function openUser(id: string) {
    setFormMessage(null);
    try {
      setSelected(await adminRepository.getUser(id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load user');
    }
  }

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setFormMessage(null);

    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get('name') ?? ''),
      phone: String(form.get('phone') ?? ''),
      email: String(form.get('email') ?? ''),
      role: String(form.get('role') ?? 'CUSTOMER') as UserRole,
      razorpayLinkedAccountId: optionalString(form.get('razorpayLinkedAccountId')),
    };
    const validationError = validateUserPayload(payload);
    if (validationError) {
      setFormMessage({ text: validationError, tone: 'danger' });
      return;
    }

    setSaving(true);
    try {
      const updated = await adminRepository.updateUser(selected.id, payload);
      setSelected(updated);
      setUsers((current) => current.map((user) => (user.id === updated.id ? updated : user)));
      setFormMessage({ text: `${updated.name} saved successfully`, tone: 'success' });
    } catch (saveError) {
      setFormMessage({ text: saveError instanceof Error ? saveError.message : 'Unable to update user', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!createMode) return;
    setFormMessage(null);

    const form = new FormData(event.currentTarget);
    const payload: AdminUserCreateRequest = {
      name: String(form.get('name') ?? ''),
      phone: String(form.get('phone') ?? ''),
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
      razorpayLinkedAccountId: optionalString(form.get('razorpayLinkedAccountId')),
    };
    const validationError = validateUserPayload(payload);
    if (validationError) {
      setFormMessage({ text: validationError, tone: 'danger' });
      return;
    }

    setSaving(true);
    try {
      const created =
        createMode === 'RESTAURANT'
          ? await adminRepository.createRestaurantOwner(payload)
          : await adminRepository.createDeliveryPartner(payload);
      setSelected(created);
      setCreateMode(null);
      setFormMessage({ text: `${created.name} created successfully`, tone: 'success' });
      await loadUsers();
    } catch (createError) {
      setFormMessage({ text: createError instanceof Error ? createError.message : 'Unable to create user', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleBlock() {
    if (!pendingBlockUser) return;
    setFormMessage(null);
    setSaving(true);
    try {
      const updated = pendingBlockUser.blocked
        ? await adminRepository.unblockUser(pendingBlockUser.id)
        : await adminRepository.blockUser(pendingBlockUser.id);
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setSelected((current) => (current?.id === updated.id ? updated : current));
      setFormMessage({ text: `${updated.name} ${updated.blocked ? 'blocked' : 'unblocked'} successfully`, tone: 'success' });
      setPendingBlockUser(null);
    } catch (blockError) {
      setFormMessage({ text: blockError instanceof Error ? blockError.message : 'Unable to update block status', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const nextSearch = searchParams.get('search') ?? '';
    const nextRole = (searchParams.get('role') as UserRole | null) ?? '';
    const nextBlocked = (searchParams.get('blocked') as BlockedFilter | null) ?? '';
    const nextMissingRazorpay = (searchParams.get('missingRazorpayAccount') as MissingRazorpayFilter | null) ?? '';

    setSearch(nextSearch);
    setRole(nextRole);
    setBlocked(blockedOptions.includes(nextBlocked) ? nextBlocked : '');
    setMissingRazorpayAccount(missingRazorpayOptions.includes(nextMissingRazorpay) ? nextMissingRazorpay : '');
    void loadUsers({
      search: nextSearch,
      role: nextRole,
      blocked: blockedOptions.includes(nextBlocked) ? nextBlocked : '',
      missingRazorpayAccount: missingRazorpayOptions.includes(nextMissingRazorpay) ? nextMissingRazorpay : '',
    });
  }, [searchParams]);

  return (
    <>
      <PageHeader
        eyebrow="Management"
        title="Users"
        actions={
          <>
          <button type="button" onClick={() => setCreateMode('RESTAURANT')}>
            Create Restaurant Owner
          </button>
          <button type="button" onClick={() => setCreateMode('DELIVERY_PARTNER')}>
            Create Delivery Partner
          </button>
          </>
        }
      />
      <FormMessage message={formMessage?.text ?? ''} tone={formMessage?.tone} floating />
      <section className="panel">
        <form className="filter-bar" onSubmit={(event) => { event.preventDefault(); applyFilters(); }}>
          <input placeholder="Search users" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select value={role} onChange={(event) => setRole(event.target.value as UserRole | '')}>
            {roles.map((item) => (
              <option key={item || 'all'} value={item}>
                {item || 'All roles'}
              </option>
            ))}
          </select>
          <select value={blocked} onChange={(event) => setBlocked(event.target.value as BlockedFilter)}>
            <option value="">All statuses</option>
            <option value="false">Active only</option>
            <option value="true">Blocked only</option>
          </select>
          <select value={missingRazorpayAccount} onChange={(event) => setMissingRazorpayAccount(event.target.value as MissingRazorpayFilter)}>
            <option value="">All payout states</option>
            <option value="true">Missing account</option>
          </select>
          <button type="submit">Filter</button>
        </form>
        <FormMessage message={error} tone="danger" />
        <div className="data-table">
          <div className="data-row data-head user-grid">
            <span>Name</span>
            <span>Phone</span>
            <span>Email</span>
            <span>Role</span>
            <span>Actions</span>
          </div>
          {users.map((user) => (
            <div className="data-row user-grid" key={user.id}>
              <button type="button" className="text-button" onClick={() => void openUser(user.id)}>
                <strong>{user.name}</strong>
              </button>
              <span>{user.phone}</span>
              <span>{user.email}</span>
              <span className="status-stack">
                <StatusBadge>{user.role}</StatusBadge>
                {user.blocked && <StatusBadge tone="danger">Blocked</StatusBadge>}
                {requiresRazorpay(user.role) && (
                  <StatusBadge tone={isRazorpayReady(user) ? 'default' : 'danger'}>
                    {isRazorpayReady(user) ? 'Razorpay Ready' : 'Missing Account'}
                  </StatusBadge>
                )}
              </span>
              <LoadingButton
                type="button"
                className={user.blocked ? 'secondary-button compact-button' : 'danger-button compact-button'}
                disabled={!user.blocked && user.id === session?.userId}
                isLoading={saving && pendingBlockUser?.id === user.id}
                loadingLabel={user.blocked ? 'Unblocking...' : 'Blocking...'}
                onClick={() => setPendingBlockUser(user)}
              >
                {user.blocked ? 'Unblock' : 'Block'}
              </LoadingButton>
            </div>
          ))}
        </div>
      </section>
      {createMode && (
        <SideDrawer
          eyebrow="Create user"
          title={createMode === 'RESTAURANT' ? 'Restaurant owner' : 'Delivery partner'}
          onClose={() => setCreateMode(null)}
        >
          <form className="form-grid two-column" onSubmit={createUser}>
            <label>Name<input name="name" required /></label>
            <label>Phone<input name="phone" required placeholder="+919999999999" /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Password<input name="password" type="password" minLength={8} required /></label>
            <label>Razorpay account<input name="razorpayLinkedAccountId" placeholder="acc_optional" /></label>
            <LoadingButton type="submit" isLoading={saving} loadingLabel="Creating...">
              Create {createMode === 'RESTAURANT' ? 'owner' : 'partner'}
            </LoadingButton>
          </form>
        </SideDrawer>
      )}
      {selected && (
        <SideDrawer eyebrow="Edit user" title={selected.name} onClose={() => setSelected(null)}>
          <form className="form-grid two-column" onSubmit={saveUser}>
            <label>Name<input name="name" defaultValue={selected.name} /></label>
            <label>Phone<input name="phone" defaultValue={selected.phone} /></label>
            <label>Email<input name="email" defaultValue={selected.email} /></label>
            <label>Role<select name="role" defaultValue={selected.role}>{roles.filter(Boolean).map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label>Razorpay account<input name="razorpayLinkedAccountId" defaultValue={selected.razorpayLinkedAccountId ?? ''} /></label>
            <label>Status<input value={selected.blocked ? 'Blocked' : 'Active'} readOnly /></label>
            <LoadingButton type="submit" isLoading={saving} loadingLabel="Saving...">
              Save user
            </LoadingButton>
          </form>
        </SideDrawer>
      )}
      {pendingBlockUser && (
        <ConfirmDialog
          title={`${pendingBlockUser.blocked ? 'Unblock' : 'Block'} ${pendingBlockUser.name}?`}
          message={
            pendingBlockUser.blocked
              ? 'This user will be able to log in again after unblocking.'
              : 'This user will be unable to log in, refresh tokens, or call protected APIs.'
          }
          confirmLabel={pendingBlockUser.blocked ? 'Unblock user' : 'Block user'}
          destructive={!pendingBlockUser.blocked}
          busy={saving}
          onCancel={() => setPendingBlockUser(null)}
          onConfirm={() => void toggleBlock()}
        />
      )}
    </>
  );
}

function requiresRazorpay(role: UserRole) {
  return role === 'RESTAURANT' || role === 'DELIVERY_PARTNER';
}

function isRazorpayReady(user: AdminUser) {
  return user.razorpayReady || Boolean(user.razorpayLinkedAccountId);
}

function optionalString(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text || undefined;
}

function validateUserPayload(payload: Partial<AdminUserCreateRequest>) {
  if (!payload.name?.trim()) return 'Name is required';
  if (!payload.phone?.trim()) return 'Phone is required';
  if (!/^\+?[1-9]\d{9,14}$/.test(payload.phone.trim())) return 'Enter a valid phone number with country code';
  if (!payload.email?.trim()) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim())) return 'Enter a valid email address';
  if ('password' in payload && (!payload.password || payload.password.length < 8)) {
    return 'Password must be at least 8 characters';
  }
  if (payload.razorpayLinkedAccountId && !payload.razorpayLinkedAccountId.startsWith('acc_')) {
    return 'Razorpay account should start with acc_';
  }
  return '';
}
