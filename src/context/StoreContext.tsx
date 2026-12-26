import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { appEnv } from '../config/env';
import { getAvailableStock } from '../lib/format';
import { trackEvent } from '../services/analytics';
import { SUPABASE_BINDING_ERROR } from '../services/supabase/adapter';
import type { DemoDatabase } from '../services/demo/seed';
import {
  addDeliverySlotTx,
  cancelOrderTx,
  completeDeliveryTx,
  createProductWithVariantTx,
  loadDemoDb,
  moderateReviewTx,
  placeCustomerOrderTx,
  rescheduleOrderTx,
  resetDemoDb,
  saveDemoDb,
  setOnlineStockTx,
  updateDeliveryZoneTx,
  updateFreeDeliveryThresholdTx,
  updateOrderStatusTx,
  updateProductPricingTx,
  upsertBrandTx,
  upsertCategoryTx,
} from '../services/demo/store';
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
  OrderStatus,
  Product,
  Review,
  UserProfile,
} from '../types/domain';

const CART_KEY = 'alyasamin_cart_v1';
const CUSTOMER_SESSION_KEY = 'alyasamin_customer_session_v1';
const ADMIN_SESSION_KEY = 'alyasamin_admin_session_v1';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  isDemoMode: boolean;
  dataModeError: string | null;
  db: DemoDatabase;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  customerSession: UserProfile | null;
  adminSession: UserProfile | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;

  // Cart actions
  addToCart: (productId: string, variantId: string, quantity: number) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;

  // Customer Auth (no passwords ever persisted!)
  loginCustomer: (phone: string, fullName?: string) => void;
  registerCustomer: (fullName: string, phone: string) => void;
  logoutCustomer: () => void;

  // Customer Addresses & Orders
  addAddress: (input: Omit<CustomerAddress, 'id' | 'customerId'>) => CustomerAddress;
  deleteAddress: (addressId: string) => void;
  placeOrder: (addressId: string, deliverySlotId: string, notes?: string) => { order: Order; invoice: Invoice };
  cancelCustomerOrder: (orderId: string) => void;
  submitReview: (productId: string, rating: number, comment: string) => void;

  // Admin Auth (strictly separated session namespace)
  loginAdmin: (email: string) => void;
  logoutAdmin: () => void;

  // Admin Operations
  adminUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  adminCompleteDelivery: (orderId: string) => void;
  adminRescheduleOrder: (orderId: string, slotId: string) => void;
  adminSetOnlineStock: (variantId: string, stock: number) => void;
  adminCreateProductWithVariant: (input: CreateProductWithVariantInput) => void;
  adminUpdateProductPricing: (
    productId: string,
    variantId: string,
    updates: { productName?: string; price: number; costPrice: number; isActive?: boolean },
  ) => void;
  adminUpsertCategory: (cat: Omit<Category, 'id'> & { id?: string }) => void;
  adminUpsertBrand: (brand: Omit<Brand, 'id'> & { id?: string }) => void;
  adminUpsertDeliveryZone: (zone: Omit<DeliveryZone, 'id'> & { id?: string }) => void;
  adminUpdateFreeDeliveryThreshold: (threshold: number) => void;
  adminAddDeliverySlot: (slot: Omit<DeliverySlot, 'id' | 'reservedCount'>) => void;
  adminModerateReview: (reviewId: string, status: Review['status']) => void;
  adminResetDemoData: () => void;

  // Helpers
  getProductBySlug: (slug: string) => Product | undefined;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Non-fatal
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const isDemoMode = appEnv.dataMode === 'demo';
  const dataModeError = isDemoMode ? null : SUPABASE_BINDING_ERROR;

  const [db, setDb] = useState<DemoDatabase>(() => loadDemoDb());
  const [cart, setCart] = useState<CartItem[]>(() => readJson<CartItem[]>(CART_KEY, []));
  const [customerSession, setCustomerSession] = useState<UserProfile | null>(() => {
    const saved = readJson<UserProfile | null>(CUSTOMER_SESSION_KEY, null);
    return saved?.role === 'customer' ? saved : null;
  });
  const [adminSession, setAdminSession] = useState<UserProfile | null>(() => {
    const saved = readJson<UserProfile | null>(ADMIN_SESSION_KEY, null);
    return saved?.role === 'admin' ? saved : null;
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveDemoDb(db);
  }, [db]);

  useEffect(() => {
    writeJson(CART_KEY, cart);
  }, [cart]);

  useEffect(() => {
    writeJson(CUSTOMER_SESSION_KEY, customerSession);
  }, [customerSession]);

  useEffect(() => {
    writeJson(ADMIN_SESSION_KEY, adminSession);
  }, [adminSession]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const guardAdmin = useCallback((): UserProfile => {
    if (!adminSession || adminSession.role !== 'admin') {
      throw new Error('غير مصرح: هذه العملية تتطلب حساب المدير.');
    }
    return adminSession;
  }, [adminSession]);

  const addToCart = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      const product = db.products.find((p) => p.id === productId && p.isActive);
      const variant = product?.variants.find((v) => v.id === variantId && v.isActive);
      if (!product || !variant) {
        notify('هذا المنتج غير متوفر حاليًا.', 'error');
        return;
      }
      const available = getAvailableStock(variant);
      if (available <= 0) {
        notify('نفدت الكمية المتاحة إلكترونيًا لهذا الحجم حاليًا.', 'error');
        return;
      }

      const existing = cart.find((item) => item.variantId === variantId);
      const targetQty = (existing?.quantity ?? 0) + quantity;
      const exceedsAvailable = targetQty > available;
      const nextQty = exceedsAvailable ? available : targetQty;

      setCart((prev) => {
        const found = prev.find((item) => item.variantId === variantId);
        if (found) {
          return prev.map((item) => (item.variantId === variantId ? { ...item, quantity: nextQty } : item));
        }
        return [...prev, { productId, variantId, quantity: nextQty }];
      });

      if (exceedsAvailable) {
        notify(`الكمية المتاحة حاليًا هي ${available} فقط.`, 'info');
      } else {
        notify(`أُضيف «${product.name} (${variant.label})» إلى السلة.`);
      }

      trackEvent('add_to_cart', { productId, variantId, quantity });
    },
    [cart, db.products, notify],
  );

  const updateCartQuantity = useCallback(
    (variantId: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => prev.filter((item) => item.variantId !== variantId));
        return;
      }
      const variant = db.products.flatMap((p) => p.variants).find((v) => v.id === variantId);
      const available = variant ? getAvailableStock(variant) : 0;
      const clamped = Math.min(quantity, available);
      if (quantity > available) {
        notify(`الحد المتاح إلكترونيًا هو ${available} فقط.`, 'info');
      }
      setCart((prev) => prev.map((item) => (item.variantId === variantId ? { ...item, quantity: clamped } : item)));
    },
    [db.products, notify],
  );

  const removeFromCart = useCallback(
    (variantId: string) => {
      setCart((prev) => prev.filter((item) => item.variantId !== variantId));
      trackEvent('remove_from_cart', { variantId });
      notify('أُزيل المنتج من السلة.', 'info');
    },
    [notify],
  );

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const cartSubtotal = useMemo(() => {
    const variantMap = new Map(db.products.flatMap((p) => p.variants).map((v) => [v.id, v]));
    return Number(
      cart
        .reduce((sum, item) => {
          const variant = variantMap.get(item.variantId);
          return sum + (variant ? variant.price * item.quantity : 0);
        }, 0)
        .toFixed(2),
    );
  }, [cart, db.products]);

  const loginCustomer = useCallback(
    (phone: string, fullName?: string) => {
      if (!isDemoMode) {
        throw new Error(SUPABASE_BINDING_ERROR);
      }
      const existingOrder = db.orders.find((o) => o.customerPhone === phone);
      const profile: UserProfile = {
        id: `cust-${phone}`,
        role: 'customer',
        fullName: fullName?.trim() || existingOrder?.customerName || 'عميل الياسمين',
        phone,
        createdAt: new Date().toISOString(),
      };
      setCustomerSession(profile);
      notify(`مرحبًا بك ${profile.fullName}! يمكنك الآن إتمام طلبك.`);
    },
    [db.orders, isDemoMode, notify],
  );

  const registerCustomer = useCallback(
    (fullName: string, phone: string) => {
      if (!isDemoMode) {
        throw new Error(SUPABASE_BINDING_ERROR);
      }
      const profile: UserProfile = {
        id: `cust-${phone}`,
        role: 'customer',
        fullName: fullName.trim(),
        phone,
        createdAt: new Date().toISOString(),
      };
      setCustomerSession(profile);
      notify(`تم إنشاء حسابك بنجاح، أهلًا بك ${profile.fullName}!`);
    },
    [isDemoMode, notify],
  );

  const logoutCustomer = useCallback(() => {
    setCustomerSession(null);
    notify('تم تسجيل خروجك من حساب العميل.', 'info');
  }, [notify]);

  const addAddress = useCallback(
    (input: Omit<CustomerAddress, 'id' | 'customerId'>) => {
      if (!customerSession) throw new Error('يجب تسجيل الدخول لإضافة عنوان.');
      const newAddress: CustomerAddress = {
        ...input,
        id: `addr-${Date.now()}`,
        customerId: customerSession.id,
      };
      setDb((prev) => {
        const others = input.isDefault
          ? prev.addresses.map((a) => (a.customerId === customerSession.id ? { ...a, isDefault: false } : a))
          : prev.addresses;
        return { ...prev, addresses: [newAddress, ...others] };
      });
      notify('تم حفظ عنوان التوصيل بنجاح.');
      return newAddress;
    },
    [customerSession, notify],
  );

  const deleteAddress = useCallback(
    (addressId: string) => {
      if (!customerSession) return;
      setDb((prev) => ({
        ...prev,
        addresses: prev.addresses.filter((a) => !(a.id === addressId && a.customerId === customerSession.id)),
      }));
      notify('تم حذف العنوان.', 'info');
    },
    [customerSession, notify],
  );

  const placeOrder = useCallback(
    (addressId: string, deliverySlotId: string, notes?: string) => {
      if (!customerSession) throw new Error('يجب تسجيل الدخول لإتمام الطلب.');
      const address = db.addresses.find((a) => a.id === addressId && a.customerId === customerSession.id);
      if (!address) throw new Error('اختر عنوان توصيل صحيح داخل طرابلس.');

      const result = placeCustomerOrderTx(db, {
        customer: customerSession,
        cart,
        address,
        deliverySlotId,
        notes,
      });
      setDb(result.db);
      setCart([]);
      trackEvent('order_placed', {
        orderNumber: result.order.orderNumber,
        itemCount: result.order.items.reduce((sum, i) => sum + i.quantity, 0),
        total: result.order.total,
        freeDeliveryApplied: result.order.freeDeliveryApplied,
      });
      notify(`تم تأكيد الطلب ${result.order.orderNumber} وحجز الكمية إلكترونيًا.`);
      return { order: result.order, invoice: result.invoice };
    },
    [cart, customerSession, db, notify],
  );

  const cancelCustomerOrder = useCallback(
    (orderId: string) => {
      if (!customerSession) throw new Error('يجب تسجيل الدخول.');
      setDb((prev) => cancelOrderTx(prev, orderId, customerSession.fullName, false, customerSession.id));
      notify('تم إلغاء الطلب وتحرير الكمية المحجوزة.', 'info');
    },
    [customerSession, notify],
  );

  const submitReview = useCallback(
    (productId: string, rating: number, comment: string) => {
      const reviewer = customerSession?.fullName ?? 'عميل زائر';
      const review: Review = {
        id: `rev-${Date.now()}`,
        productId,
        customerName: reviewer,
        rating,
        comment: comment.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, reviews: [review, ...prev.reviews] }));
      notify('شكرًا لمشاركتك! سيظهر تقييمك بعد مراجعة الإدارة.');
    },
    [customerSession, notify],
  );

  const loginAdmin = useCallback(
    (email: string) => {
      if (!isDemoMode) {
        throw new Error(SUPABASE_BINDING_ERROR);
      }
      const profile: UserProfile = {
        id: 'admin-alyasamin-1',
        role: 'admin',
        fullName: 'مدير متجر الياسمين',
        email: email.trim().toLowerCase(),
        createdAt: new Date().toISOString(),
      };
      setAdminSession(profile);
      notify('تم تسجيل الدخول إلى لوحة الإدارة.');
    },
    [isDemoMode, notify],
  );

  const logoutAdmin = useCallback(() => {
    setAdminSession(null);
    notify('تم تسجيل خروج المدير.', 'info');
  }, [notify]);

  const adminUpdateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const actor = guardAdmin();
      setDb((prev) => updateOrderStatusTx(prev, orderId, status, actor.fullName));
      notify('تم تحديث حالة الطلب بنجاح.');
    },
    [guardAdmin, notify],
  );

  const adminCompleteDelivery = useCallback(
    (orderId: string) => {
      const actor = guardAdmin();
      setDb((prev) => completeDeliveryTx(prev, orderId, actor.fullName));
      notify('تم إتمام التسليم وتأكيد التحصيل وخصم المخزون الإلكتروني.');
    },
    [guardAdmin, notify],
  );

  const adminRescheduleOrder = useCallback(
    (orderId: string, slotId: string) => {
      const actor = guardAdmin();
      setDb((prev) => rescheduleOrderTx(prev, orderId, slotId, actor.fullName));
      notify('تمت إعادة جدولة موعد التوصيل.');
    },
    [guardAdmin, notify],
  );

  const adminSetOnlineStock = useCallback(
    (variantId: string, stock: number) => {
      const actor = guardAdmin();
      setDb((prev) => setOnlineStockTx(prev, variantId, stock, actor.fullName));
      notify('تم تحديث المخزون الإلكتروني.');
    },
    [guardAdmin, notify],
  );

  const adminCreateProductWithVariant = useCallback(
    (input: CreateProductWithVariantInput) => {
      const actor = guardAdmin();
      setDb((prev) => createProductWithVariantTx(prev, input, actor.fullName));
      notify('تم إنشاء المنتج مع الحجم والمخزون الإلكتروني بنجاح.');
    },
    [guardAdmin, notify],
  );

  const adminUpdateProductPricing = useCallback(
    (
      productId: string,
      variantId: string,
      updates: { productName?: string; price: number; costPrice: number; isActive?: boolean },
    ) => {
      const actor = guardAdmin();
      setDb((prev) => updateProductPricingTx(prev, productId, variantId, updates, actor.fullName));
      notify('تم تحديث المنتج والسعر. الفواتير السابقة بقيت مجمدة دون تغيير.');
    },
    [guardAdmin, notify],
  );

  const adminUpsertCategory = useCallback(
    (cat: Omit<Category, 'id'> & { id?: string }) => {
      const actor = guardAdmin();
      setDb((prev) => upsertCategoryTx(prev, cat, actor.fullName));
      notify('تم حفظ التصنيف.');
    },
    [guardAdmin, notify],
  );

  const adminUpsertBrand = useCallback(
    (brand: Omit<Brand, 'id'> & { id?: string }) => {
      const actor = guardAdmin();
      setDb((prev) => upsertBrandTx(prev, brand, actor.fullName));
      notify('تم حفظ العلامة التجارية.');
    },
    [guardAdmin, notify],
  );

  const adminUpsertDeliveryZone = useCallback(
    (zone: Omit<DeliveryZone, 'id'> & { id?: string }) => {
      const actor = guardAdmin();
      setDb((prev) => updateDeliveryZoneTx(prev, zone, actor.fullName));
      notify('تم حفظ منطقة التوصيل ورسومها.');
    },
    [guardAdmin, notify],
  );

  const adminUpdateFreeDeliveryThreshold = useCallback(
    (threshold: number) => {
      const actor = guardAdmin();
      setDb((prev) => updateFreeDeliveryThresholdTx(prev, threshold, actor.fullName));
      notify(`تم تحديث حد التوصيل المجاني إلى ${threshold} د.ل.`);
    },
    [guardAdmin, notify],
  );

  const adminAddDeliverySlot = useCallback(
    (slot: Omit<DeliverySlot, 'id' | 'reservedCount'>) => {
      const actor = guardAdmin();
      setDb((prev) => addDeliverySlotTx(prev, slot, actor.fullName));
      notify('تمت إضافة موعد توصيل جديد.');
    },
    [guardAdmin, notify],
  );

  const adminModerateReview = useCallback(
    (reviewId: string, status: Review['status']) => {
      const actor = guardAdmin();
      setDb((prev) => moderateReviewTx(prev, reviewId, status, actor.fullName));
      notify('تم تحديث حالة المراجعة.');
    },
    [guardAdmin, notify],
  );

  const adminResetDemoData = useCallback(() => {
    guardAdmin();
    const fresh = resetDemoDb();
    setDb(fresh);
    setCart([]);
    notify('تمت استعادة بيانات المعاينة الافتراضية.', 'info');
  }, [guardAdmin, notify]);

  const getProductBySlug = useCallback((slug: string) => db.products.find((p) => p.slug === slug), [db.products]);

  const value: StoreContextValue = {
    isDemoMode,
    dataModeError,
    db,
    cart,
    cartCount,
    cartSubtotal,
    customerSession,
    adminSession,
    toasts,
    dismissToast,
    notify,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    loginCustomer,
    registerCustomer,
    logoutCustomer,
    addAddress,
    deleteAddress,
    placeOrder,
    cancelCustomerOrder,
    submitReview,
    loginAdmin,
    logoutAdmin,
    adminUpdateOrderStatus,
    adminCompleteDelivery,
    adminRescheduleOrder,
    adminSetOnlineStock,
    adminCreateProductWithVariant,
    adminUpdateProductPricing,
    adminUpsertCategory,
    adminUpsertBrand,
    adminUpsertDeliveryZone,
    adminUpdateFreeDeliveryThreshold,
    adminAddDeliverySlot,
    adminModerateReview,
    adminResetDemoData,
    getProductBySlug,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
