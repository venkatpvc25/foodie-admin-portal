export interface AdminAuditLog {
  id: string;
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: 'USER' | 'ORDER' | 'RESTAURANT' | 'COUPON' | 'MENU_ITEM' | string;
  entityId?: string | null;
  entityLabel?: string | null;
  details?: string | null;
  message?: string | null;
  createdAt: string;
}
