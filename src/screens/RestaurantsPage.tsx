import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormMessage } from '../components/FormMessage';
import { LoadingButton } from '../components/LoadingButton';
import { PageHeader } from '../components/PageHeader';
import { SideDrawer } from '../components/SideDrawer';
import { StatusBadge } from '../components/StatusBadge';
import type { AdminMenuItem, AdminRestaurant, AdminRestaurantRequest, BulkMenuItemRequest } from '../models/restaurant';
import { adminRepository } from '../repos/adminRepository';

type ActionMessage = { text: string; tone: 'success' | 'warning' | 'danger' };
type DrawerMode = 'create' | 'edit' | null;
type PendingRestaurantAction = 'approve' | 'suspend' | 'unsuspend';
type BulkMenuDraft = BulkMenuItemRequest & { rowId: string };

export function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [restaurants, setRestaurants] = useState<AdminRestaurant[]>([]);
  const [selected, setSelected] = useState<AdminRestaurant | null>(null);
  const [menuItems, setMenuItems] = useState<AdminMenuItem[]>([]);
  const [editingMenuItem, setEditingMenuItem] = useState<AdminMenuItem | null>(null);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [bulkRows, setBulkRows] = useState<BulkMenuDraft[]>([]);
  const [bulkPasteText, setBulkPasteText] = useState('');
  const [bulkCreatedCount, setBulkCreatedCount] = useState<number | null>(null);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>(null);
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [open, setOpen] = useState(searchParams.get('open') ?? '');
  const [approved, setApproved] = useState(searchParams.get('approved') ?? '');
  const [suspended, setSuspended] = useState(searchParams.get('suspended') ?? '');
  const [missingRazorpayAccount, setMissingRazorpayAccount] = useState(searchParams.get('missingRazorpayAccount') ?? '');
  const [menuAvailable, setMenuAvailable] = useState('');
  const [menuCategoryId, setMenuCategoryId] = useState('');
  const [error, setError] = useState('');
  const [formMessage, setFormMessage] = useState<ActionMessage | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<FormData | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingRestaurantAction | null>(null);

  async function loadRestaurants(nextFilters = { search, open, approved, suspended, missingRazorpayAccount }) {
    setError('');
    try {
      setRestaurants(await adminRepository.getRestaurants(nextFilters));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load restaurants');
    }
  }

  function applyFilters() {
    const nextParams = new URLSearchParams();
    if (search) nextParams.set('search', search);
    if (open) nextParams.set('open', open);
    if (approved) nextParams.set('approved', approved);
    if (suspended) nextParams.set('suspended', suspended);
    if (missingRazorpayAccount) nextParams.set('missingRazorpayAccount', missingRazorpayAccount);
    setSearchParams(nextParams);
  }

  async function openRestaurant(id: string) {
    setFormMessage(null);
    const restaurant = await adminRepository.getRestaurant(id);
    setSelected(restaurant);
    setDrawerMode('edit');
    await loadMenuItems(restaurant.id);
  }

  async function loadMenuItems(restaurantId = selected?.id) {
    if (!restaurantId) return;
    try {
      setMenuItems(await adminRepository.getMenuItems(restaurantId, { available: menuAvailable, categoryId: menuCategoryId }));
    } catch (loadError) {
      setFormMessage({ text: loadError instanceof Error ? loadError.message : 'Unable to load menu', tone: 'danger' });
    }
  }

  function saveRestaurant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPendingUpdate(new FormData(event.currentTarget));
  }

  async function confirmSaveRestaurant() {
    if (!pendingUpdate) return;
    const payload = restaurantPayload(pendingUpdate);
    const validationError = validateRestaurantPayload(payload);
    if (validationError) {
      setFormMessage({ text: validationError, tone: 'danger' });
      setPendingUpdate(null);
      return;
    }

    setSaving(true);
    setFormMessage(null);
    try {
      const saved =
        drawerMode === 'create'
          ? await adminRepository.createRestaurant(payload)
          : await adminRepository.updateRestaurant(String(selected?.id), payload);
      setSelected(saved);
      setDrawerMode('edit');
      setPendingUpdate(null);
      setFormMessage({ text: `${saved.name} ${drawerMode === 'create' ? 'created' : 'updated'} successfully`, tone: 'success' });
      await loadRestaurants();
      await loadMenuItems(saved.id);
    } catch (saveError) {
      setFormMessage({ text: saveError instanceof Error ? saveError.message : 'Unable to save restaurant', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  async function runLifecycleAction() {
    if (!selected || !pendingAction) return;
    setSaving(true);
    setFormMessage(null);
    try {
      const updated =
        pendingAction === 'approve'
          ? await adminRepository.approveRestaurant(selected.id)
          : pendingAction === 'suspend'
            ? await adminRepository.suspendRestaurant(selected.id)
            : await adminRepository.unsuspendRestaurant(selected.id);
      setSelected(updated);
      setRestaurants((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setFormMessage({ text: `${updated.name} ${pendingAction === 'approve' ? 'approved' : pendingAction === 'suspend' ? 'suspended' : 'unsuspended'} successfully`, tone: 'success' });
      setPendingAction(null);
    } catch (actionError) {
      setFormMessage({ text: actionError instanceof Error ? actionError.message : 'Unable to update restaurant status', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleMenuItem(item: AdminMenuItem) {
    if (!selected) return;
    setSaving(true);
    try {
      const updated = item.available
        ? await adminRepository.disableMenuItem(selected.id, item.id)
        : await adminRepository.enableMenuItem(selected.id, item.id);
      setMenuItems((current) => current.map((next) => (next.id === updated.id ? updated : next)));
      setFormMessage({ text: `${updated.name} ${updated.available ? 'enabled' : 'disabled'}`, tone: 'success' });
    } catch (menuError) {
      setFormMessage({ text: menuError instanceof Error ? menuError.message : 'Unable to update menu item', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  async function saveMenuItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !editingMenuItem) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const updated = await adminRepository.updateMenuItem(selected.id, editingMenuItem.id, {
        categoryId: optionalString(form.get('categoryId')),
        name: String(form.get('name') ?? ''),
        description: optionalString(form.get('description')),
        price: Number(form.get('price') ?? 0),
        imageUrl: optionalString(form.get('imageUrl')),
        veg: form.get('veg') === 'on',
        available: form.get('available') === 'on',
        displayOrder: optionalNumber(form.get('displayOrder')),
      });
      setMenuItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setEditingMenuItem(null);
      setFormMessage({ text: `${updated.name} updated`, tone: 'success' });
    } catch (menuError) {
      setFormMessage({ text: menuError instanceof Error ? menuError.message : 'Unable to save menu item', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  function parseBulkText(text = bulkPasteText) {
    const rows = parseCsv(text).map((row, index) => ({
      rowId: `${Date.now()}-${index}`,
      categoryName: optionalStringValue(row.categoryName),
      name: row.name ?? '',
      description: optionalStringValue(row.description),
      price: Number(row.price ?? 0),
      imageUrl: optionalStringValue(row.imageUrl),
      veg: parseBoolean(row.veg),
      available: row.available === '' || row.available === undefined ? true : parseBoolean(row.available),
      displayOrder: row.displayOrder === '' || row.displayOrder === undefined ? 0 : Number(row.displayOrder),
    }));
    setBulkRows(rows);
    setBulkCreatedCount(null);
  }

  async function handleBulkFile(file?: File) {
    if (!file) return;
    const text = await file.text();
    setBulkPasteText(text);
    parseBulkText(text);
  }

  function updateBulkRow(index: number, patch: Partial<BulkMenuDraft>) {
    setBulkRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
  }

  function addBulkRow() {
    setBulkRows((current) => [
      ...current,
      {
        rowId: `${Date.now()}`,
        categoryName: '',
        name: '',
        description: '',
        price: 0,
        imageUrl: '',
        veg: true,
        available: true,
        displayOrder: current.length,
      },
    ]);
  }

  async function submitBulkUpload() {
    if (!selected) return;
    const errors = validateBulkRows(bulkRows);
    if (errors.length > 0) {
      setFormMessage({ text: errors[0], tone: 'danger' });
      return;
    }
    setSaving(true);
    setFormMessage(null);
    try {
      const response = await adminRepository.bulkUploadAdminMenu(selected.id, {
        items: bulkRows.map((row) => ({
          categoryId: row.categoryId || null,
          categoryName: row.categoryName || null,
          name: row.name.trim(),
          description: row.description || null,
          price: Number(row.price),
          imageUrl: row.imageUrl || null,
          veg: Boolean(row.veg),
          available: row.available ?? true,
          displayOrder: row.displayOrder ?? 0,
        })),
      });
      setBulkCreatedCount(response.createdCount);
      setFormMessage({ text: `${response.createdCount} menu items created`, tone: 'success' });
      await loadMenuItems(selected.id);
    } catch (bulkError) {
      setFormMessage({ text: bulkError instanceof Error ? bulkError.message : 'Unable to bulk upload menu', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const nextFilters = {
      search: searchParams.get('search') ?? '',
      open: searchParams.get('open') ?? '',
      approved: searchParams.get('approved') ?? '',
      suspended: searchParams.get('suspended') ?? '',
      missingRazorpayAccount: searchParams.get('missingRazorpayAccount') ?? '',
    };
    setSearch(nextFilters.search);
    setOpen(nextFilters.open);
    setApproved(nextFilters.approved);
    setSuspended(nextFilters.suspended);
    setMissingRazorpayAccount(nextFilters.missingRazorpayAccount);
    void loadRestaurants(nextFilters);
  }, [searchParams]);

  return (
    <>
      <PageHeader
        eyebrow="Management"
        title="Restaurants"
        actions={<button type="button" onClick={() => { setSelected(null); setDrawerMode('create'); }}>Create Restaurant</button>}
      />
      <FormMessage message={formMessage?.text ?? ''} tone={formMessage?.tone} floating />
      <section className="panel">
        <form className="filter-bar restaurant-filters" onSubmit={(event) => { event.preventDefault(); applyFilters(); }}>
          <input placeholder="Search restaurants" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select value={open} onChange={(event) => setOpen(event.target.value)}>
            <option value="">All open states</option>
            <option value="true">Open</option>
            <option value="false">Closed</option>
          </select>
          <select value={approved} onChange={(event) => setApproved(event.target.value)}>
            <option value="">All approvals</option>
            <option value="true">Approved</option>
            <option value="false">Pending approval</option>
          </select>
          <select value={suspended} onChange={(event) => setSuspended(event.target.value)}>
            <option value="">All suspension states</option>
            <option value="true">Suspended</option>
            <option value="false">Not suspended</option>
          </select>
          <select value={missingRazorpayAccount} onChange={(event) => setMissingRazorpayAccount(event.target.value)}>
            <option value="">All payout states</option>
            <option value="true">Missing account</option>
          </select>
          <button type="submit">Filter</button>
        </form>
        <FormMessage message={error} tone="danger" />
        <div className="data-table">
          <div className="data-row data-head restaurant-grid">
            <span>Name</span>
            <span>Owner</span>
            <span>Status</span>
            <span>Payout</span>
          </div>
          {restaurants.map((restaurant) => (
            <button type="button" className="data-row restaurant-grid row-button" key={restaurant.id} onClick={() => void openRestaurant(restaurant.id)}>
              <strong>{restaurant.name}</strong>
              <span>{restaurant.ownerName ?? restaurant.ownerEmail ?? restaurant.ownerId ?? '-'}</span>
              <span className="status-stack">
                <StatusBadge tone={restaurant.open ? 'default' : 'danger'}>{restaurant.open ? 'Open' : 'Closed'}</StatusBadge>
                <StatusBadge tone={restaurant.approved ? 'default' : 'danger'}>{restaurant.approved ? 'Approved' : 'Pending'}</StatusBadge>
                {restaurant.suspended && <StatusBadge tone="danger">Suspended</StatusBadge>}
              </span>
              <StatusBadge tone={isRazorpayReady(restaurant) ? 'default' : 'danger'}>
                {isRazorpayReady(restaurant) ? 'Razorpay Ready' : 'Missing Account'}
              </StatusBadge>
            </button>
          ))}
        </div>
      </section>
      {drawerMode && (
        <SideDrawer
          eyebrow={drawerMode === 'create' ? 'Create restaurant' : 'Edit restaurant'}
          title={drawerMode === 'create' ? 'New restaurant' : selected?.name ?? 'Restaurant'}
          onClose={() => { setDrawerMode(null); setEditingMenuItem(null); }}
        >
          <form className="form-grid two-column" onSubmit={saveRestaurant}>
            <label>Name<input name="name" defaultValue={selected?.name ?? ''} required /></label>
            <label>Description<input name="description" defaultValue={selected?.description ?? ''} /></label>
            <label>Image URL<input name="imageUrl" defaultValue={selected?.imageUrl ?? ''} /></label>
            <label>Phone<input name="phone" defaultValue={selected?.phone ?? ''} /></label>
            <label>Address<input name="address" defaultValue={selected?.address ?? ''} /></label>
            <label>Latitude<input name="latitude" type="number" step="0.000001" defaultValue={selected?.latitude ?? 0} /></label>
            <label>Longitude<input name="longitude" type="number" step="0.000001" defaultValue={selected?.longitude ?? 0} /></label>
            <label>Owner ID<input name="ownerId" defaultValue={selected?.ownerId ?? ''} /></label>
            <label>Razorpay account<input name="razorpayLinkedAccountId" defaultValue={selected?.razorpayLinkedAccountId ?? ''} placeholder="acc_xxxxx" /></label>
            <label>Commission %<input name="commissionRatePercent" type="number" step="0.01" defaultValue={(selected?.commissionRate ?? 0.1) * 100} /></label>
            <label className="checkbox-label"><input name="open" type="checkbox" defaultChecked={selected?.open ?? true} /> Open</label>
            <label className="checkbox-label"><input name="approved" type="checkbox" defaultChecked={selected?.approved ?? true} /> Approved</label>
            <label className="checkbox-label"><input name="suspended" type="checkbox" defaultChecked={selected?.suspended ?? false} /> Suspended</label>
            <LoadingButton type="submit" isLoading={saving} loadingLabel="Saving...">
              {drawerMode === 'create' ? 'Create restaurant' : 'Save restaurant'}
            </LoadingButton>
          </form>
          {selected && drawerMode === 'edit' && (
            <section className="drawer-section">
              <h2>Lifecycle</h2>
              <div className="button-row">
                {!selected.approved && <button type="button" onClick={() => setPendingAction('approve')}>Approve</button>}
                {selected.suspended ? (
                  <button type="button" className="secondary-button" onClick={() => setPendingAction('unsuspend')}>Unsuspend</button>
                ) : (
                  <button type="button" className="danger-button" onClick={() => setPendingAction('suspend')}>Suspend</button>
                )}
              </div>
            </section>
          )}
          {selected && drawerMode === 'edit' && (
            <section className="drawer-section">
              <div className="panel-header compact-header">
                <div>
                  <p>Moderation</p>
                  <h2>Menu items</h2>
                </div>
                <button type="button" onClick={() => setBulkUploadOpen((current) => !current)}>
                  Bulk Upload
                </button>
              </div>
              {bulkUploadOpen && (
                <section className="bulk-upload-panel">
                  <div>
                    <h2>Bulk upload menu</h2>
                    <p className="muted">CSV columns: categoryName,name,description,price,imageUrl,veg,available,displayOrder</p>
                  </div>
                  <input type="file" accept=".csv,text/csv" onChange={(event) => void handleBulkFile(event.target.files?.[0])} />
                  <label>Paste CSV/table<textarea value={bulkPasteText} onChange={(event) => setBulkPasteText(event.target.value)} rows={5} /></label>
                  <div className="button-row">
                    <button type="button" className="secondary-button" onClick={() => parseBulkText()}>Preview pasted rows</button>
                    <button type="button" className="secondary-button" onClick={addBulkRow}>Add row</button>
                  </div>
                  {bulkRows.length > 0 && (
                    <>
                      <FormMessage message={validateBulkRows(bulkRows)[0] ?? ''} tone="danger" />
                      <div className="bulk-preview">
                        {bulkRows.map((row, index) => (
                          <div className="bulk-row" key={row.rowId}>
                            <input placeholder="Category" value={row.categoryName ?? ''} onChange={(event) => updateBulkRow(index, { categoryName: event.target.value })} />
                            <input placeholder="Name" value={row.name} onChange={(event) => updateBulkRow(index, { name: event.target.value })} />
                            <input placeholder="Description" value={row.description ?? ''} onChange={(event) => updateBulkRow(index, { description: event.target.value })} />
                            <input placeholder="Price" type="number" step="0.01" value={row.price} onChange={(event) => updateBulkRow(index, { price: Number(event.target.value) })} />
                            <input placeholder="Image URL" value={row.imageUrl ?? ''} onChange={(event) => updateBulkRow(index, { imageUrl: event.target.value })} />
                            <select value={String(row.veg)} onChange={(event) => updateBulkRow(index, { veg: event.target.value === 'true' })}>
                              <option value="true">Veg</option>
                              <option value="false">Non-veg</option>
                            </select>
                            <select value={String(row.available ?? true)} onChange={(event) => updateBulkRow(index, { available: event.target.value === 'true' })}>
                              <option value="true">Available</option>
                              <option value="false">Disabled</option>
                            </select>
                            <input placeholder="Order" type="number" value={row.displayOrder ?? 0} onChange={(event) => updateBulkRow(index, { displayOrder: Number(event.target.value) })} />
                            <button type="button" className="danger-button compact-button" onClick={() => setBulkRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Remove</button>
                          </div>
                        ))}
                      </div>
                      <LoadingButton type="button" isLoading={saving} loadingLabel="Uploading..." onClick={() => void submitBulkUpload()}>
                        Submit valid rows
                      </LoadingButton>
                    </>
                  )}
                  {bulkCreatedCount !== null && <FormMessage message={`${bulkCreatedCount} items created. Menu refreshed.`} tone="success" />}
                </section>
              )}
              <form className="filter-bar menu-filters" onSubmit={(event) => { event.preventDefault(); void loadMenuItems(); }}>
                <select value={menuAvailable} onChange={(event) => setMenuAvailable(event.target.value)}>
                  <option value="">All availability</option>
                  <option value="true">Available</option>
                  <option value="false">Disabled</option>
                </select>
                <input placeholder="Category ID" value={menuCategoryId} onChange={(event) => setMenuCategoryId(event.target.value)} />
                <button type="submit">Filter menu</button>
              </form>
              <div className="menu-list">
                {menuItems.map((item) => (
                  <article className="menu-card" key={item.id}>
                    {item.imageUrl && <img src={item.imageUrl} alt="" />}
                    <div>
                      <strong>{item.name}</strong>
                      <span>{item.categoryName ?? item.categoryId ?? 'Uncategorized'}</span>
                      <span>₹{item.price} · {item.veg ? 'Veg' : 'Non-veg'} · Rating {item.rating ?? '-'}</span>
                    </div>
                    <span className="status-stack">
                      <StatusBadge tone={item.available ? 'default' : 'danger'}>{item.available ? 'Available' : 'Disabled'}</StatusBadge>
                    </span>
                    <div className="button-row">
                      <button type="button" className="secondary-button compact-button" onClick={() => setEditingMenuItem(item)}>Edit</button>
                      <LoadingButton type="button" className={item.available ? 'danger-button compact-button' : 'secondary-button compact-button'} isLoading={saving} onClick={() => void toggleMenuItem(item)}>
                        {item.available ? 'Disable' : 'Enable'}
                      </LoadingButton>
                    </div>
                  </article>
                ))}
              </div>
              {editingMenuItem && (
                <form className="form-grid menu-edit-form" onSubmit={saveMenuItem}>
                  <h2>Edit menu item</h2>
                  <label>Name<input name="name" defaultValue={editingMenuItem.name} /></label>
                  <label>Category ID<input name="categoryId" defaultValue={editingMenuItem.categoryId ?? ''} /></label>
                  <label>Description<input name="description" defaultValue={editingMenuItem.description ?? ''} /></label>
                  <label>Price<input name="price" type="number" step="0.01" defaultValue={editingMenuItem.price} /></label>
                  <label>Image URL<input name="imageUrl" defaultValue={editingMenuItem.imageUrl ?? ''} /></label>
                  <label>Display order<input name="displayOrder" type="number" defaultValue={editingMenuItem.displayOrder ?? 0} /></label>
                  <label className="checkbox-label"><input name="veg" type="checkbox" defaultChecked={editingMenuItem.veg} /> Veg</label>
                  <label className="checkbox-label"><input name="available" type="checkbox" defaultChecked={editingMenuItem.available} /> Available</label>
                  <div className="button-row">
                    <button type="button" className="secondary-button" onClick={() => setEditingMenuItem(null)}>Cancel</button>
                    <LoadingButton type="submit" isLoading={saving} loadingLabel="Saving...">Save item</LoadingButton>
                  </div>
                </form>
              )}
            </section>
          )}
        </SideDrawer>
      )}
      {pendingUpdate && (
        <ConfirmDialog
          title={drawerMode === 'create' ? 'Create restaurant?' : 'Update restaurant?'}
          message="This can affect restaurant visibility, payout routing, ownership, and customer ordering."
          confirmLabel={drawerMode === 'create' ? 'Create restaurant' : 'Update restaurant'}
          busy={saving}
          onCancel={() => setPendingUpdate(null)}
          onConfirm={() => void confirmSaveRestaurant()}
        />
      )}
      {pendingAction && selected && (
        <ConfirmDialog
          title={`${pendingAction === 'approve' ? 'Approve' : pendingAction === 'suspend' ? 'Suspend' : 'Unsuspend'} ${selected.name}?`}
          message="This changes whether the restaurant can operate in the platform."
          confirmLabel={pendingAction === 'approve' ? 'Approve' : pendingAction === 'suspend' ? 'Suspend' : 'Unsuspend'}
          destructive={pendingAction === 'suspend'}
          busy={saving}
          onCancel={() => setPendingAction(null)}
          onConfirm={() => void runLifecycleAction()}
        />
      )}
    </>
  );
}

function restaurantPayload(form: FormData): AdminRestaurantRequest {
  return {
    name: String(form.get('name') ?? ''),
    description: String(form.get('description') ?? ''),
    imageUrl: String(form.get('imageUrl') ?? ''),
    phone: String(form.get('phone') ?? ''),
    address: String(form.get('address') ?? ''),
    latitude: Number(form.get('latitude') ?? 0),
    longitude: Number(form.get('longitude') ?? 0),
    open: form.get('open') === 'on',
    approved: form.get('approved') === 'on',
    suspended: form.get('suspended') === 'on',
    ownerId: optionalString(form.get('ownerId')),
    razorpayLinkedAccountId: optionalString(form.get('razorpayLinkedAccountId')),
    commissionRate: Number(form.get('commissionRatePercent') ?? 0) / 100,
  };
}

function validateRestaurantPayload(payload: AdminRestaurantRequest) {
  if (!payload.name.trim()) return 'Restaurant name is required';
  if (payload.razorpayLinkedAccountId && !payload.razorpayLinkedAccountId.startsWith('acc_')) {
    return 'Razorpay account should start with acc_';
  }
  return '';
}

function isRazorpayReady(restaurant: AdminRestaurant) {
  return restaurant.razorpayReady || Boolean(restaurant.razorpayLinkedAccountId);
}

function optionalString(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text || undefined;
}

function optionalStringValue(value: string | undefined) {
  const text = String(value ?? '').trim();
  return text || undefined;
}

function optionalNumber(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text ? Number(text) : undefined;
}

function parseBoolean(value: string | undefined) {
  return String(value ?? '').trim().toLowerCase() === 'true';
}

function parseCsv(text: string) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    return headers.reduce<Record<string, string>>((row, header, index) => {
      row[header] = values[index] ?? '';
      return row;
    }, {});
  });
}

function splitCsvLine(line: string) {
  const values: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current.trim());
  return values;
}

function validateBulkRows(rows: BulkMenuDraft[]) {
  const errors: string[] = [];
  if (rows.length < 1) errors.push('Add at least one item');
  if (rows.length > 500) errors.push('Bulk upload supports at most 500 items');
  rows.forEach((row, index) => {
    if (!row.name.trim()) errors.push(`Row ${index + 1}: name is required`);
    if (!Number.isFinite(Number(row.price)) || Number(row.price) <= 0) errors.push(`Row ${index + 1}: price must be greater than 0`);
    if (typeof row.veg !== 'boolean') errors.push(`Row ${index + 1}: veg is required`);
  });
  return errors;
}
