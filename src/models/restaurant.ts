export interface AdminRestaurant {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  phone?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  open: boolean;
  approved: boolean;
  suspended: boolean;
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
  razorpayLinkedAccountId?: string | null;
  razorpayReady: boolean;
  commissionRate?: number;
}

export type AdminRestaurantRequest = Omit<AdminRestaurant, 'id' | 'ownerName' | 'ownerEmail' | 'razorpayReady'>;

export interface AdminMenuItem {
  id: string;
  categoryId?: string | null;
  categoryName?: string | null;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  veg: boolean;
  available: boolean;
  displayOrder?: number | null;
  rating?: number | null;
}

export type AdminMenuItemUpdate = Partial<Omit<AdminMenuItem, 'id' | 'categoryName' | 'rating'>>;

export interface BulkMenuItemRequest {
  categoryId?: string | null;
  categoryName?: string | null;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  veg: boolean;
  available?: boolean | null;
  displayOrder?: number | null;
}

export interface BulkMenuUploadRequest {
  items: BulkMenuItemRequest[];
}

export interface BulkMenuUploadResponse {
  createdCount: number;
  items: AdminMenuItem[];
}
