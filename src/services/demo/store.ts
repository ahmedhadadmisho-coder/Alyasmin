import { computeDeliveryFee, generateSlug, getAvailableStock, ORDER_STATUS_META } from '../../lib/format';
import type {
  Brand,
  CartItem,
  Category,
  CreateProductWithVariantInput,
  CustomerAddress,
  DeliverySlot,
  DeliveryZone,
  Invoice,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  ProductVariant,
  Review,
  UserProfile,
} from '../../types/domain';
import { createInitialDemoDatabase, type DemoDatabase } from './seed';

const DB_STORAGE_KEY = 'alyasamin_demo_db_v1';

export function loadDemoDb(): DemoDatabase {
  if (typeof window === 'undefined') return createInitialDemoDatabase();
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) return createInitialDemoDatabase();
    const parsed = JSON.parse(raw) as DemoDatabase;
    if (!parsed?.products || !parsed?.settings) {
      return createInitialDemoDatabase();
    }
    return parsed;
  } catch {
    return createInitialDemoDatabase();
  }
}

export function saveDemoDb(db: DemoDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota issues in demo preview
  }
}

export function resetDemoDb(): DemoDatabase {
  const fresh = createInitialDemoDatabase();
  saveDemoDb(fresh);
  return fresh;
}

function addAudit(
  db: DemoDatabase,
  actorName: string,
  action: string,
  entityType: DemoDatabase['auditLogs'][number]['entityType'],
  entityId: string,
  summary: string,
): DemoDatabase['auditLogs'] {
  return [
    {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorName,
      action,
      entityType,
      entityId,
      summary,
      createdAt: new Date().toISOString(),
    },
    ...db.auditLogs,
  ];
}

export interface PlaceOrderInput {
  customer: UserProfile;
  cart: CartItem[];
  address: CustomerAddress;
  deliverySlotId: string;
  notes?: string;
}

/**
 * Pure domain transition matching ALYASAMIN inventory & invoice invariants:
 * - Reserves online stock (does NOT deduct onlineStock or shopStockRef)
 * - Reserves delivery slot capacity
 * - Creates frozen immutable invoice snapshot
 */
export function placeCustomerOrderTx(
  db: DemoDatabase,
  input: PlaceOrderInput,
): { db: DemoDatabase; order: Order; invoice: Invoice } {
  if (input.customer.role !== 'customer') {
    throw new Error('يجب تسجيل الدخول بحساب عميل لإتمام الطلب.');
  }
  if (input.cart.length === 0) {
    throw new Error('سلة المشتريات فارغة.');
  }

  const zone = db.deliveryZones.find((z) => z.id === input.address.zoneId && z.isActive);
  if (!zone) {
    throw new Error('منطقة التوصيل المختارة غير متاحة حاليًا.');
  }

  const slot = db.deliverySlots.find((s) => s.id === input.deliverySlotId && s.isActive);
  if (!slot) {
    throw new Error('موعد التوصيل المختار غير متاح.');
  }
  if (slot.reservedCount >= slot.capacity) {
    throw new Error('موعد التوصيل المختار مكتمل. اختر موعدًا آخر.');
  }

  const now = new Date().toISOString();
  const itemSnapshots: OrderItemSnapshot[] = [];

  // Validate stock across all lines first
  for (const line of input.cart) {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error('الكمية المطلوبة غير صالحة.');
    }
    const product = db.products.find((p) => p.id === line.productId && p.isActive);
    const variant = product?.variants.find((v) => v.id === line.variantId && v.isActive);
    if (!product || !variant) {
      throw new Error('أحد المنتجات المختارة لم يعد متوفرًا.');
    }
    const available = getAvailableStock(variant);
    if (line.quantity > available) {
      throw new Error(`الكمية المتاحة من «${product.name} (${variant.label})» هي ${available} فقط.`);
    }

    itemSnapshots.push({
      productId: product.id,
      variantId: variant.id,
      sku: variant.sku,
      productName: product.name,
      variantLabel: variant.label,
      unitPrice: variant.price,
      costPriceSnapshot: variant.costPrice,
      quantity: line.quantity,
      lineTotal: Number((variant.price * line.quantity).toFixed(2)),
    });
  }

  const subtotal = Number(itemSnapshots.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  const { deliveryFee, freeDeliveryApplied } = computeDeliveryFee(
    subtotal,
    zone.fee,
    db.settings.freeDeliveryThreshold,
  );
  const total = Number((subtotal + deliveryFee).toFixed(2));

  const orderNumber = `YAS-${db.counters.orderSeq}`;
  const invoiceNumber = `INV-${db.counters.invoiceSeq}`;

  const addressSnapshot = {
    label: input.address.label,
    zoneName: zone.name,
    streetDetails: input.address.streetDetails,
    landmark: input.address.landmark,
  };

  // Reserve online stock ONLY (no deduction of onlineStock or shopStockRef)
  const qtyByVariant = new Map<string, number>();
  for (const snap of itemSnapshots) {
    qtyByVariant.set(snap.variantId, (qtyByVariant.get(snap.variantId) ?? 0) + snap.quantity);
  }

  const updatedProducts = db.products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => {
      const reserveQty = qtyByVariant.get(variant.id);
      if (!reserveQty) return variant;
      return {
        ...variant,
        reservedStock: variant.reservedStock + reserveQty,
      };
    }),
  }));

  const updatedSlots = db.deliverySlots.map((s) =>
    s.id === slot.id ? { ...s, reservedCount: s.reservedCount + 1 } : s,
  );

  const order: Order = {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderNumber,
    customerId: input.customer.id,
    customerName: input.customer.fullName,
    customerPhone: input.customer.phone ?? '',
    addressSnapshot,
    deliverySlotId: slot.id,
    deliverySlotLabel: `${slot.dateLabel} — ${slot.timeWindow}`,
    notes: input.notes?.trim() || undefined,
    items: itemSnapshots,
    subtotal,
    deliveryFee,
    freeDeliveryApplied,
    freeDeliveryThresholdSnapshot: db.settings.freeDeliveryThreshold,
    total,
    status: 'pending_review',
    paymentMethod: 'cash_on_delivery',
    paymentStatus: 'pending_cod',
    invoiceNumber,
    allocations: itemSnapshots.map((i) => ({
      variantId: i.variantId,
      productName: i.productName,
      variantLabel: i.variantLabel,
      quantity: i.quantity,
      state: 'reserved',
      updatedAt: now,
    })),
    createdAt: now,
    updatedAt: now,
  };

  const invoice: Invoice = {
    id: `inv-${orderNumber}`,
    invoiceNumber,
    orderNumber,
    customerId: input.customer.id,
    customerName: input.customer.fullName,
    customerPhone: input.customer.phone ?? '',
    addressSnapshot,
    items: itemSnapshots.map((item) => ({
      sku: item.sku,
      productName: item.productName,
      variantLabel: item.variantLabel,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    subtotal,
    deliveryFee,
    freeDeliveryApplied,
    total,
    paymentMethod: 'cash_on_delivery',
    status: 'issued',
    issuedAt: now,
  };

  const nextDb: DemoDatabase = {
    ...db,
    products: updatedProducts,
    deliverySlots: updatedSlots,
    orders: [order, ...db.orders],
    invoices: [invoice, ...db.invoices],
    counters: {
      orderSeq: db.counters.orderSeq + 1,
      invoiceSeq: db.counters.invoiceSeq + 1,
    },
  };

  return { db: nextDb, order, invoice };
}

/**
 * Cancels an order and releases reserved stock + slot capacity (does NOT deduct onlineStock).
 */
export function cancelOrderTx(
  db: DemoDatabase,
  orderId: string,
  actorName: string,
  isAdmin: boolean,
  requesterId?: string,
): DemoDatabase {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('الطلب غير موجود.');
  if (!isAdmin && order.customerId !== requesterId) {
    throw new Error('لا تملك صلاحية إلغاء هذا الطلب.');
  }
  if (order.status === 'delivered') {
    throw new Error('لا يمكن إلغاء طلب تم تسليمه وتحصيل قيمته بالفعل.');
  }
  if (order.status === 'cancelled') {
    throw new Error('الطلب ملغي مسبقًا.');
  }
  if (!isAdmin && order.status === 'out_for_delivery') {
    throw new Error('الطلب في طريقه إليك الآن. تواصل مع المتجر مباشرة لطلب التعديل أو الإلغاء.');
  }

  const now = new Date().toISOString();
  const releaseByVariant = new Map<string, number>();
  for (const alloc of order.allocations) {
    if (alloc.state === 'reserved') {
      releaseByVariant.set(alloc.variantId, (releaseByVariant.get(alloc.variantId) ?? 0) + alloc.quantity);
    }
  }

  const updatedProducts = db.products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => {
      const releaseQty = releaseByVariant.get(variant.id);
      if (!releaseQty) return variant;
      return {
        ...variant,
        reservedStock: Math.max(0, variant.reservedStock - releaseQty),
      };
    }),
  }));

  const updatedSlots = db.deliverySlots.map((s) =>
    s.id === order.deliverySlotId ? { ...s, reservedCount: Math.max(0, s.reservedCount - 1) } : s,
  );

  const updatedOrders = db.orders.map((o) =>
    o.id === order.id
      ? {
          ...o,
          status: 'cancelled' as const,
          paymentStatus: 'voided' as const,
          allocations: o.allocations.map((a) => ({
            ...a,
            state: a.state === 'reserved' ? ('released' as const) : a.state,
            updatedAt: now,
          })),
          updatedAt: now,
        }
      : o,
  );

  const updatedInvoices = db.invoices.map((inv) =>
    inv.invoiceNumber === order.invoiceNumber ? { ...inv, status: 'cancelled' as const } : inv,
  );

  return {
    ...db,
    products: updatedProducts,
    deliverySlots: updatedSlots,
    orders: updatedOrders,
    invoices: updatedInvoices,
    auditLogs: addAudit(
      db,
      actorName,
      'order.cancelled',
      'order',
      order.orderNumber,
      `إلغاء الطلب ${order.orderNumber} وتحرير الكمية المحجوزة تلقائيًا دون خصم المخزون الفعلي.`,
    ),
  };
}

/**
 * Mirrors admin_complete_delivery:
 * Deducts onlineStock AND clears reservedStock ONLY on delivery + COD payment confirmation.
 * Physical shopStockRef remains untouched.
 */
export function completeDeliveryTx(db: DemoDatabase, orderId: string, actorName: string): DemoDatabase {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('الطلب غير موجود.');
  if (order.status === 'cancelled') throw new Error('لا يمكن تسليم طلب ملغي.');
  if (order.status === 'delivered') throw new Error('تم تأكيد تسليم هذا الطلب مسبقًا.');

  const now = new Date().toISOString();
  const deductByVariant = new Map<string, number>();
  for (const alloc of order.allocations) {
    if (alloc.state === 'reserved') {
      deductByVariant.set(alloc.variantId, (deductByVariant.get(alloc.variantId) ?? 0) + alloc.quantity);
    }
  }

  const updatedProducts = db.products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => {
      const qty = deductByVariant.get(variant.id);
      if (!qty) return variant;
      return {
        ...variant,
        onlineStock: Math.max(0, variant.onlineStock - qty),
        reservedStock: Math.max(0, variant.reservedStock - qty),
      };
    }),
  }));

  const updatedOrders = db.orders.map((o) =>
    o.id === order.id
      ? {
          ...o,
          status: 'delivered' as const,
          paymentStatus: 'collected' as const,
          collectedAt: now,
          allocations: o.allocations.map((a) => ({
            ...a,
            state: a.state === 'reserved' ? ('deducted' as const) : a.state,
            updatedAt: now,
          })),
          updatedAt: now,
        }
      : o,
  );

  const updatedInvoices = db.invoices.map((inv) =>
    inv.invoiceNumber === order.invoiceNumber ? { ...inv, status: 'paid' as const, paidAt: now } : inv,
  );

  return {
    ...db,
    products: updatedProducts,
    orders: updatedOrders,
    invoices: updatedInvoices,
    auditLogs: addAudit(
      db,
      actorName,
      'order.delivered_and_collected',
      'order',
      order.orderNumber,
      `إتمام تسليم الطلب ${order.orderNumber} وتحصيل ${order.total.toFixed(2)} د.ل وخصم المخزون الإلكتروني المحجوز.`,
    ),
  };
}

export function updateOrderStatusTx(
  db: DemoDatabase,
  orderId: string,
  newStatus: OrderStatus,
  actorName: string,
): DemoDatabase {
  if (newStatus === 'delivered') return completeDeliveryTx(db, orderId, actorName);
  if (newStatus === 'cancelled') return cancelOrderTx(db, orderId, actorName, true);

  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('الطلب غير موجود.');
  if (order.status === 'delivered' || order.status === 'cancelled') {
    throw new Error('لا يمكن تغيير حالة طلب منتهٍ أو ملغي.');
  }

  const now = new Date().toISOString();
  return {
    ...db,
    orders: db.orders.map((o) => (o.id === orderId ? { ...o, status: newStatus, updatedAt: now } : o)),
    auditLogs: addAudit(
      db,
      actorName,
      'order.status_updated',
      'order',
      order.orderNumber,
      `تحديث حالة الطلب ${order.orderNumber} إلى «${ORDER_STATUS_META[newStatus].label}».`,
    ),
  };
}

export function rescheduleOrderTx(
  db: DemoDatabase,
  orderId: string,
  newSlotId: string,
  actorName: string,
): DemoDatabase {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('الطلب غير موجود.');
  if (order.status === 'delivered' || order.status === 'cancelled') {
    throw new Error('لا يمكن إعادة جدولة طلب منتهٍ أو ملغي.');
  }
  if (order.deliverySlotId === newSlotId) return db;

  const newSlot = db.deliverySlots.find((s) => s.id === newSlotId && s.isActive);
  if (!newSlot) throw new Error('الموعد الجديد غير متاح.');
  if (newSlot.reservedCount >= newSlot.capacity) throw new Error('الموعد الجديد مكتمل السعة.');

  const now = new Date().toISOString();
  const updatedSlots = db.deliverySlots.map((s) => {
    if (s.id === order.deliverySlotId) return { ...s, reservedCount: Math.max(0, s.reservedCount - 1) };
    if (s.id === newSlotId) return { ...s, reservedCount: s.reservedCount + 1 };
    return s;
  });

  const slotLabel = `${newSlot.dateLabel} — ${newSlot.timeWindow}`;
  return {
    ...db,
    deliverySlots: updatedSlots,
    orders: db.orders.map((o) =>
      o.id === orderId ? { ...o, deliverySlotId: newSlotId, deliverySlotLabel: slotLabel, updatedAt: now } : o,
    ),
    auditLogs: addAudit(
      db,
      actorName,
      'order.rescheduled',
      'order',
      order.orderNumber,
      `إعادة جدولة الطلب ${order.orderNumber} إلى موعد: ${slotLabel}.`,
    ),
  };
}

export function setOnlineStockTx(
  db: DemoDatabase,
  variantId: string,
  newOnlineStock: number,
  actorName: string,
): DemoDatabase {
  if (!Number.isInteger(newOnlineStock) || newOnlineStock < 0) {
    throw new Error('المخزون الإلكتروني يجب أن يكون رقمًا صحيحًا غير سالب.');
  }

  let matchedName = '';
  let previousStock = 0;

  const updatedProducts = db.products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => {
      if (variant.id !== variantId) return variant;
      if (newOnlineStock < variant.reservedStock) {
        throw new Error(
          `لا يمكن خفض المخزون الإلكتروني (${newOnlineStock}) لأقل من الكمية المحجوزة حاليًا (${variant.reservedStock}).`,
        );
      }
      matchedName = `${product.name} (${variant.label})`;
      previousStock = variant.onlineStock;
      return { ...variant, onlineStock: newOnlineStock };
    }),
  }));

  if (!matchedName) throw new Error('النوع/الحجم المحدد غير موجود.');

  return {
    ...db,
    products: updatedProducts,
    auditLogs: addAudit(
      db,
      actorName,
      'inventory.updated',
      'inventory',
      variantId,
      `تعديل المخزون الإلكتروني لـ «${matchedName}» من ${previousStock} إلى ${newOnlineStock}.`,
    ),
  };
}

export function createProductWithVariantTx(
  db: DemoDatabase,
  input: CreateProductWithVariantInput,
  actorName: string,
): DemoDatabase {
  const now = new Date().toISOString();
  const productId = `prod-${Date.now()}`;
  const variantId = `var-${Date.now()}`;
  const slug = input.slug ? generateSlug(input.slug) : `${generateSlug(input.name)}-${Date.now().toString().slice(-4)}`;

  const variant: ProductVariant = {
    id: variantId,
    productId,
    sku: input.sku.trim().toUpperCase(),
    label: input.variantLabel.trim(),
    price: input.price,
    costPrice: input.costPrice,
    onlineStock: input.onlineStock,
    reservedStock: 0,
    shopStockRef: input.shopStockRef,
    lowStockThreshold: input.lowStockThreshold,
    isActive: true,
  };

  const product = {
    id: productId,
    slug,
    name: input.name.trim(),
    shortDescription: input.shortDescription.trim(),
    description: input.description.trim(),
    usageNote: input.usageNote?.trim() || undefined,
    categoryId: input.categoryId,
    brandId: input.brandId,
    imageUrl: input.imageUrl.trim(),
    tags: input.featured ? ['جديد', 'مميز'] : ['جديد'],
    featured: input.featured,
    isActive: true,
    variants: [variant],
    relatedProductIds: [],
    createdAt: now,
    updatedAt: now,
  };

  return {
    ...db,
    products: [product, ...db.products],
    auditLogs: addAudit(
      db,
      actorName,
      'product.created_with_variant',
      'product',
      productId,
      `إنشاء منتج «${product.name}» مع الحجم «${variant.label}» ومخزون إلكتروني ابتدائي (${variant.onlineStock}).`,
    ),
  };
}

export function updateProductPricingTx(
  db: DemoDatabase,
  productId: string,
  variantId: string,
  updates: { productName?: string; price: number; costPrice: number; isActive?: boolean },
  actorName: string,
): DemoDatabase {
  if (updates.price <= 0) throw new Error('سعر البيع يجب أن يكون أكبر من صفر.');
  if (updates.costPrice < 0) throw new Error('التكلفة لا يمكن أن تكون سالبة.');

  const now = new Date().toISOString();
  let label = '';
  const updatedProducts = db.products.map((product) => {
    if (product.id !== productId) return product;
    const nextName = updates.productName?.trim() || product.name;
    return {
      ...product,
      name: nextName,
      isActive: updates.isActive ?? product.isActive,
      updatedAt: now,
      variants: product.variants.map((v) => {
        if (v.id !== variantId) return v;
        label = `${nextName} (${v.label})`;
        return { ...v, price: updates.price, costPrice: updates.costPrice };
      }),
    };
  });

  if (!label) throw new Error('المنتج أو الحجم غير موجود.');

  return {
    ...db,
    products: updatedProducts,
    auditLogs: addAudit(
      db,
      actorName,
      'product.pricing_updated',
      'variant',
      variantId,
      `تحديث بيانات/سعر «${label}» إلى ${updates.price.toFixed(2)} د.ل (الفواتير السابقة تبقى مجمدة دون تغيير).`,
    ),
  };
}

export function upsertCategoryTx(db: DemoDatabase, category: Omit<Category, 'id'> & { id?: string }, actorName: string): DemoDatabase {
  if (category.id) {
    return {
      ...db,
      categories: db.categories.map((c) => (c.id === category.id ? { ...c, ...category, id: c.id } : c)),
      auditLogs: addAudit(db, actorName, 'category.updated', 'category', category.id, `تحديث تصنيف «${category.name}».`),
    };
  }
  const newCat: Category = { ...category, id: `cat-${Date.now()}` };
  return {
    ...db,
    categories: [...db.categories, newCat],
    auditLogs: addAudit(db, actorName, 'category.created', 'category', newCat.id, `إضافة تصنيف «${newCat.name}».`),
  };
}

export function upsertBrandTx(db: DemoDatabase, brand: Omit<Brand, 'id'> & { id?: string }, actorName: string): DemoDatabase {
  if (brand.id) {
    return {
      ...db,
      brands: db.brands.map((b) => (b.id === brand.id ? { ...b, ...brand, id: b.id } : b)),
      auditLogs: addAudit(db, actorName, 'brand.updated', 'brand', brand.id, `تحديث علامة تجارية «${brand.name}».`),
    };
  }
  const newBrand: Brand = { ...brand, id: `brand-${Date.now()}` };
  return {
    ...db,
    brands: [...db.brands, newBrand],
    auditLogs: addAudit(db, actorName, 'brand.created', 'brand', newBrand.id, `إضافة علامة تجارية «${newBrand.name}».`),
  };
}

export function updateDeliveryZoneTx(
  db: DemoDatabase,
  zone: Omit<DeliveryZone, 'id'> & { id?: string },
  actorName: string,
): DemoDatabase {
  if (zone.id) {
    return {
      ...db,
      deliveryZones: db.deliveryZones.map((z) => (z.id === zone.id ? { ...z, ...zone, id: z.id } : z)),
      auditLogs: addAudit(db, actorName, 'delivery.zone_updated', 'delivery', zone.id, `تحديث منطقة «${zone.name}» برسوم ${zone.fee} د.ل.`),
    };
  }
  const newZone: DeliveryZone = { ...zone, id: `zone-${Date.now()}` };
  return {
    ...db,
    deliveryZones: [...db.deliveryZones, newZone],
    auditLogs: addAudit(db, actorName, 'delivery.zone_created', 'delivery', newZone.id, `إضافة منطقة «${newZone.name}» برسوم ${newZone.fee} د.ل.`),
  };
}

export function updateFreeDeliveryThresholdTx(db: DemoDatabase, threshold: number, actorName: string): DemoDatabase {
  if (!Number.isFinite(threshold) || threshold < 0) {
    throw new Error('حد التوصيل المجاني يجب أن يكون قيمة غير سالبة.');
  }
  return {
    ...db,
    settings: { ...db.settings, freeDeliveryThreshold: Number(threshold.toFixed(2)) },
    auditLogs: addAudit(
      db,
      actorName,
      'settings.free_delivery_updated',
      'settings',
      'free_delivery_threshold',
      `تعديل حد التوصيل المجاني من ${db.settings.freeDeliveryThreshold} د.ل إلى ${threshold} د.ل.`,
    ),
  };
}

export function addDeliverySlotTx(
  db: DemoDatabase,
  slot: Omit<DeliverySlot, 'id' | 'reservedCount'>,
  actorName: string,
): DemoDatabase {
  const newSlot: DeliverySlot = { ...slot, id: `slot-${Date.now()}`, reservedCount: 0 };
  return {
    ...db,
    deliverySlots: [...db.deliverySlots, newSlot],
    auditLogs: addAudit(
      db,
      actorName,
      'delivery.slot_created',
      'delivery',
      newSlot.id,
      `إضافة موعد توصيل: ${newSlot.dateLabel} — ${newSlot.timeWindow} (السعة: ${newSlot.capacity}).`,
    ),
  };
}

export function moderateReviewTx(
  db: DemoDatabase,
  reviewId: string,
  status: Review['status'],
  actorName: string,
): DemoDatabase {
  return {
    ...db,
    reviews: db.reviews.map((r) => (r.id === reviewId ? { ...r, status } : r)),
    auditLogs: addAudit(
      db,
      actorName,
      'review.moderated',
      'review',
      reviewId,
      `تحديث حالة مراجعة العميل إلى ${status === 'approved' ? 'معتمدة' : status === 'hidden' ? 'مخفية' : 'بانتظار المراجعة'}.`,
    ),
  };
}
