import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FormMessage } from '../components/FormMessage';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import type { AdminAuditLog } from '../models/auditLog';
import { adminRepository } from '../repos/adminRepository';

const auditActions = [
  '',
  'USER_BLOCKED',
  'USER_UNBLOCKED',
  'RESTAURANT_OWNER_CREATED',
  'DELIVERY_PARTNER_CREATED',
  'ORDER_STATUS_CHANGED',
  'ORDER_PAYMENT_STATUS_CHANGED',
  'ORDER_DELIVERY_PARTNER_CHANGED',
  'RESTAURANT_CREATED',
  'RESTAURANT_UPDATED',
  'RESTAURANT_APPROVED',
  'RESTAURANT_SUSPENDED',
  'RESTAURANT_UNSUSPENDED',
  'RESTAURANT_RAZORPAY_ACCOUNT_UPDATED',
  'COUPON_CREATED',
  'COUPON_UPDATED',
  'COUPON_ACTIVATED',
  'COUPON_DEACTIVATED',
  'COUPON_DELETED',
  'MENU_ITEM_UPDATED',
  'MENU_ITEM_ENABLED',
  'MENU_ITEM_DISABLED',
];

const entityTypes = ['', 'USER', 'ORDER', 'RESTAURANT', 'COUPON', 'MENU_ITEM'];

export function AuditLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [actorId, setActorId] = useState(searchParams.get('actorId') ?? '');
  const [actor, setActor] = useState(searchParams.get('actor') ?? '');
  const [action, setAction] = useState(searchParams.get('action') ?? '');
  const [entityType, setEntityType] = useState(searchParams.get('entityType') ?? '');
  const [from, setFrom] = useState(searchParams.get('from') ?? '');
  const [to, setTo] = useState(searchParams.get('to') ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadLogs(nextFilters = { actorId, actor, action, entityType, from, to }) {
    setLoading(true);
    setError('');
    try {
      setLogs(await adminRepository.getAuditLogs(nextFilters));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load audit logs');
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    const nextParams = new URLSearchParams();
    if (actorId) nextParams.set('actorId', actorId);
    if (actor) nextParams.set('actor', actor);
    if (action) nextParams.set('action', action);
    if (entityType) nextParams.set('entityType', entityType);
    if (from) nextParams.set('from', from);
    if (to) nextParams.set('to', to);
    setSearchParams(nextParams);
  }

  useEffect(() => {
    const nextActorId = searchParams.get('actorId') ?? '';
    const nextActor = searchParams.get('actor') ?? '';
    const nextAction = searchParams.get('action') ?? '';
    const nextEntityType = searchParams.get('entityType') ?? '';
    const nextFrom = searchParams.get('from') ?? '';
    const nextTo = searchParams.get('to') ?? '';

    setActorId(nextActorId);
    setActor(nextActor);
    setAction(nextAction);
    setEntityType(nextEntityType);
    setFrom(nextFrom);
    setTo(nextTo);
    void loadLogs({
      actorId: nextActorId,
      actor: nextActor,
      action: nextAction,
      entityType: nextEntityType,
      from: nextFrom,
      to: nextTo,
    });
  }, [searchParams]);

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="Audit logs"
        actions={
        <button type="button" disabled={loading} onClick={() => void loadLogs()}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
        }
      />
      <section className="panel">
        <form className="filter-bar audit-filters" onSubmit={(event) => { event.preventDefault(); applyFilters(); }}>
          <input placeholder="Actor ID" value={actorId} onChange={(event) => setActorId(event.target.value)} />
          <input placeholder="Actor email/name" value={actor} onChange={(event) => setActor(event.target.value)} />
          <select value={action} onChange={(event) => setAction(event.target.value)}>
            {auditActions.map((item) => <option key={item || 'all'} value={item}>{item || 'All actions'}</option>)}
          </select>
          <select value={entityType} onChange={(event) => setEntityType(event.target.value)}>
            {entityTypes.map((item) => <option key={item || 'all'} value={item}>{item || 'All entities'}</option>)}
          </select>
          <input type="datetime-local" value={from} onChange={(event) => setFrom(event.target.value)} />
          <input type="datetime-local" value={to} onChange={(event) => setTo(event.target.value)} />
          <button type="submit" disabled={loading}>Filter</button>
        </form>
        <FormMessage message={error} tone="danger" />
        {loading && <p className="muted table-message">Loading audit logs...</p>}
        <div className="data-table">
          <div className="data-row data-head audit-grid">
            <span>Time</span>
            <span>Actor</span>
            <span>Action</span>
            <span>Entity</span>
            <span>Message</span>
          </div>
          {logs.map((log) => (
            <div className="data-row audit-grid" key={log.id}>
              <span>{formatDate(log.createdAt)}</span>
              <span>{log.actorName ?? log.actorEmail ?? log.actorId ?? '-'}</span>
              <StatusBadge>{log.action}</StatusBadge>
              <span>{log.entityLabel ?? log.entityType}{log.entityId ? ` #${log.entityId}` : ''}</span>
              <span>{log.details ?? log.message ?? '-'}</span>
            </div>
          ))}
          {!loading && logs.length === 0 && <p className="muted table-message">No audit logs found.</p>}
        </div>
      </section>
    </>
  );
}

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
