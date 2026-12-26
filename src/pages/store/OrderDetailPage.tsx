import { ArrowRight, CheckCircle2, FileText, MapPin, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/ui/OrderStatusBadge';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeAr, formatLYD, ORDER_STATUS_META } from '../../lib/format';
import type { OrderStatus } from '../../types/domain';

const TIMELINE_STEPS: OrderStatus[] = [
  'pending_review',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
];

export function OrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { db, customerSession, cancelCustomerOrder, notify } = useStore();

  const order = db.orders.find(
    (o) => o.orderNumber === orderNumber && o.customerId === customerSession?.id,
  );

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ink">الطلب غير موجود</h1>
        <p className="mt-2 text-sm text-ink-muted">تأكد من رقم الطلب أو أنك مسجل بنفس الحساب.</p>
        <Link to="/orders" className="btn-primary mt-6">
          العودة إلى طلباتي
        </Link>
      </div>
    );
  }

  const currentStep = ORDER_STATUS_META[order.status].stepIndex;
  const canCancel = !['delivered', 'cancelled', 'out_for_delivery'].includes(order.status);

  const handleCancel = () => {
    try {
      cancelCustomerOrder(order.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر إلغاء الطلب.', 'error');
    }
  };

  return (
    <div className="animate-fade-rise mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-800">
        <ArrowRight className="h-4 w-4" />
        <span>العودة إلى سجل الطلبات</span>
      </Link>

      <div className="card-surface mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-bold text-brand-950">{order.orderNumber}</h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-1.5 text-sm text-ink-secondary">{ORDER_STATUS_META[order.status].description}</p>
            <p className="mt-1 text-xs text-ink-muted">تاريخ الإنشاء: {formatDateTimeAr(order.createdAt)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to={`/invoices/${order.invoiceNumber}`} className="btn-secondary text-sm">
              <FileText className="h-4 w-4" />
              <span>عرض الفاتورة</span>
            </Link>
            {canCancel && (
              <button
                type="button"
                onClick={handleCancel}
                className="btn-secondary border-[#ecc4c4] text-sm text-danger hover:border-danger hover:bg-danger-bg hover:text-danger"
              >
                <XCircle className="h-4 w-4" />
                <span>إلغاء الطلب</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Timeline */}
        {order.status !== 'cancelled' && (
          <div className="mt-8 grid gap-3 sm:grid-cols-6">
            {TIMELINE_STEPS.map((step, idx) => {
              const done = idx <= currentStep;
              return (
                <div key={step} className="flex items-center gap-2 sm:flex-col sm:text-center">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      done
                        ? 'border-brand-800 bg-brand-800 text-white'
                        : 'border-line-strong bg-canvas text-ink-muted'
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </span>
                  <span className={`text-xs ${done ? 'font-bold text-brand-950' : 'text-ink-muted'}`}>
                    {ORDER_STATUS_META[step].label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-7">
          <h2 className="mb-4 text-base font-bold text-brand-950">المنتجات المحجوزة</h2>
          <div className="divide-y divide-line">
            {order.items.map((item) => (
              <div key={`${item.variantId}-${item.sku}`} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div>
                  <div className="font-semibold text-ink">{item.productName}</div>
                  <div className="text-xs text-ink-muted">
                    {item.variantLabel} · <span className="tabular-nums">{formatLYD(item.unitPrice)}</span> × {item.quantity}
                  </div>
                </div>
                <span className="tabular-nums font-bold text-brand-900">{formatLYD(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="card-surface p-6">
            <h2 className="mb-3 inline-flex items-center gap-2 text-base font-bold text-brand-950">
              <MapPin className="h-4 w-4 text-brand-800" />
              <span>تفاصيل التوصيل</span>
            </h2>
            <p className="text-sm font-semibold text-ink">{order.addressSnapshot.label} — {order.addressSnapshot.zoneName}</p>
            <p className="mt-1 text-sm text-ink-secondary">{order.addressSnapshot.streetDetails}</p>
            {order.addressSnapshot.landmark && (
              <p className="mt-1 text-xs text-ink-muted">أقرب معلم: {order.addressSnapshot.landmark}</p>
            )}
            <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-900">
              الموعد: {order.deliverySlotLabel}
            </p>
          </div>

          <div className="card-surface p-6 text-sm">
            <div className="flex justify-between py-1 text-ink-secondary">
              <span>قيمة المنتجات</span>
              <span className="tabular-nums font-semibold text-ink">{formatLYD(order.subtotal)}</span>
            </div>
            <div className="flex justify-between py-1 text-ink-secondary">
              <span>رسوم التوصيل</span>
              <span className="tabular-nums font-semibold text-ok">
                {order.freeDeliveryApplied ? 'مجاني' : formatLYD(order.deliveryFee)}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-line pt-3 text-base font-bold text-brand-950">
              <span>الإجمالي (الدفع عند الاستلام)</span>
              <span className="tabular-nums">{formatLYD(order.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
