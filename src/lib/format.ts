import type { OrderStatus, ProductVariant } from '../types/domain';

export function formatLYD(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${safe.toFixed(2)} د.ل`;
}

export function formatDateTimeAr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-LY-u-nu-latn', {
      timeZone: 'Africa/Tripoli',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateAr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-LY-u-nu-latn', {
      timeZone: 'Africa/Tripoli',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getAvailableStock(variant: Pick<ProductVariant, 'onlineStock' | 'reservedStock'>): number {
  return Math.max(0, variant.onlineStock - variant.reservedStock);
}

export function computeDeliveryFee(
  subtotal: number,
  zoneFee: number,
  freeDeliveryThreshold: number,
): { deliveryFee: number; freeDeliveryApplied: boolean; remainingForFree: number } {
  if (subtotal <= 0) {
    return {
      deliveryFee: 0,
      freeDeliveryApplied: false,
      remainingForFree: freeDeliveryThreshold,
    };
  }
  const freeDeliveryApplied = subtotal >= freeDeliveryThreshold;
  return {
    deliveryFee: freeDeliveryApplied ? 0 : Math.max(0, zoneFee),
    freeDeliveryApplied,
    remainingForFree: freeDeliveryApplied ? 0 : Math.max(0, Number((freeDeliveryThreshold - subtotal).toFixed(2))),
  };
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; badgeClass: string; stepIndex: number }
> = {
  pending_review: {
    label: 'بانتظار المراجعة',
    description: 'وصل طلبك وتم حجز المنتجات إلكترونيًا بانتظار تأكيد الإدارة.',
    badgeClass: 'bg-warn-bg text-warn border border-[#e7d4ad]',
    stepIndex: 0,
  },
  confirmed: {
    label: 'تم التأكيد',
    description: 'أكدت الإدارة طلبك وجارٍ جدولة التجهيز.',
    badgeClass: 'bg-info-bg text-info border border-[#c2dae8]',
    stepIndex: 1,
  },
  preparing: {
    label: 'قيد التجهيز',
    description: 'يتم تجميع المنتجات ومطابقة الفاتورة داخل المحل.',
    badgeClass: 'bg-info-bg text-info border border-[#c2dae8]',
    stepIndex: 2,
  },
  ready: {
    label: 'جاهز للمندوب',
    description: 'الطلب مغلف وجاهز للاستلام من مندوب التوصيل.',
    badgeClass: 'bg-brand-50 text-brand-800 border border-brand-200',
    stepIndex: 3,
  },
  out_for_delivery: {
    label: 'في الطريق إليك',
    description: 'مندوب الياسمين في طريقه لتسليم الطلب وتحصيل القيمة نقدًا.',
    badgeClass: 'bg-jasmine-50 text-jasmine-700 border border-jasmine-100',
    stepIndex: 4,
  },
  delivered: {
    label: 'تم التسليم والتحصيل',
    description: 'تم تسليم الطلب وتأكيد الدفع عند الاستلام بنجاح.',
    badgeClass: 'bg-ok-bg text-ok border border-[#bce0cc]',
    stepIndex: 5,
  },
  cancelled: {
    label: 'ملغي',
    description: 'أُلغي الطلب وتم تحرير الكمية المحجوزة تلقائيًا.',
    badgeClass: 'bg-danger-bg text-danger border border-[#ecc4c4]',
    stepIndex: -1,
  },
};

export function generateSlug(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\u0600-\u06ff-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `item-${Date.now()}`;
}
