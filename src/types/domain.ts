/**
 * Domain models representing ALYASAMIN business concepts from PROJECT_CONTEXT.md.
 * NOTE: These are frontend domain types — NOT claimed PostgreSQL column names.
 * Exact Supabase table/column mapping lives inside src/services/supabase/ after schema audit.
 */

export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  id: string;
  role: UserRole;
  fullName: string;
  phone?: string;
  email?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  originNote?: string;
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  label: string; // مثال: "1 لتر", "3 لتر", "عبوة 48 كبسولة"
  price: number; // سعر البيع بالدينار الليبي (LYD)
  costPrice: number; // التكلفة (مرئية للإدارة فقط)
  compareAtPrice?: number;
  onlineStock: number; // المخزون الإلكتروني المخصص للمتجر
  reservedStock: number; // المحجوز لطلبات نشطة
  shopStockRef: number; // مرجع استرشادي فقط لمخزون المحل الفعلي
  lowStockThreshold: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  usageNote?: string;
  categoryId: string;
  brandId: string;
  imageUrl: string;
  tags: string[];
  featured: boolean;
  isActive: boolean;
  variants: ProductVariant[];
  relatedProductIds?: string[]; // نواة أولية لتحليل المنتجات المشتراة معًا
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface CustomerAddress {
  id: string;
  customerId: string;
  label: string; // مثال: "البيت"، "العمل"
  zoneId: string;
  streetDetails: string;
  landmark?: string;
  isDefault: boolean;
}

export interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  estimatedTime: string;
  isActive: boolean;
}

export interface DeliverySlot {
  id: string;
  dateISO: string;
  dateLabel: string;
  timeWindow: string; // مثال: "10:00 صباحًا - 1:00 ظهرًا"
  capacity: number;
  reservedCount: number;
  isActive: boolean;
}

export type OrderStatus =
  | 'pending_review'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending_cod' | 'collected' | 'voided';

export type InvoiceStatus = 'issued' | 'paid' | 'cancelled';

export interface OrderItemSnapshot {
  productId: string;
  variantId: string;
  sku: string;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  costPriceSnapshot: number; // يحفظ للإدارة فقط لتحليل هامش الربح دون تأثر بالتعديلات اللاحقة
  quantity: number;
  lineTotal: number;
}

export interface AddressSnapshot {
  label: string;
  zoneName: string;
  streetDetails: string;
  landmark?: string;
}

export interface InventoryAllocation {
  variantId: string;
  productName: string;
  variantLabel: string;
  quantity: number;
  state: 'reserved' | 'deducted' | 'released';
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  addressSnapshot: AddressSnapshot;
  deliverySlotId: string;
  deliverySlotLabel: string;
  notes?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  deliveryFee: number;
  freeDeliveryApplied: boolean;
  freeDeliveryThresholdSnapshot: number;
  total: number;
  status: OrderStatus;
  paymentMethod: 'cash_on_delivery';
  paymentStatus: PaymentStatus;
  collectedAt?: string;
  invoiceNumber: string;
  allocations: InventoryAllocation[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Immutable invoice snapshot: never changes when product names/prices are edited later.
 */
export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  addressSnapshot: AddressSnapshot;
  items: Array<{
    sku: string;
    productName: string;
    variantLabel: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  deliveryFee: number;
  freeDeliveryApplied: boolean;
  total: number;
  paymentMethod: 'cash_on_delivery';
  status: InvoiceStatus;
  issuedAt: string;
  paidAt?: string;
}

export interface Review {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'hidden';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  action: string;
  entityType: 'product' | 'variant' | 'inventory' | 'order' | 'delivery' | 'category' | 'brand' | 'review' | 'settings';
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  city: string;
  currency: 'LYD';
  freeDeliveryThreshold: number; // الافتراضي 500 دينار وقابل للتعديل من الإدارة
  supportPhoneDisplay: string;
  orderHoursNote: string;
}

export type AnalyticsEventType =
  | 'product_view'
  | 'category_view'
  | 'search'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'checkout_start'
  | 'order_placed';

export interface AnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  timestamp: string;
  sessionAnonId: string;
  payload: Record<string, string | number | boolean>;
}

export interface CreateProductWithVariantInput {
  name: string;
  slug?: string;
  shortDescription: string;
  description: string;
  usageNote?: string;
  categoryId: string;
  brandId: string;
  imageUrl: string;
  featured: boolean;
  variantLabel: string;
  sku: string;
  price: number;
  costPrice: number;
  onlineStock: number;
  shopStockRef: number;
  lowStockThreshold: number;
}
