import { CheckCircle2, FileText, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/ui/OrderStatusBadge';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeAr, formatLYD, ORDER_STATUS_META } from '../../lib/format';
import type { OrderStatus } from '../../types/domain';

const ACTIVE_TRANSITIONS: OrderStatus[] = [
  'pending_review',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
];

export function AdminOrdersPage() {
  const { db, adminUpdateOrderStatus, adminCompleteDelivery, adminRescheduleOrder, notify } = useStore();
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');

  const orders = db.orders.filter((o) => filterStatus === 'all' || o.status === filterStatus);

  const safeAction = (fn: () => void) => {
    try {
      fn();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'حدث خطأ أثناء تنفيذ العملية.', 'error');
    }
  };

  return (
    <div className="animate-fade-rise space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-950">إدارة الطلبات والتوصيل</h1>
          <p className="mt-1 text-sm text-ink-muted">
            راجع الطلبات، بدّل حالتها أو أعد جدولتها. عند «إتمام التسليم والتحصيل» فقط يُخصم المخزون المحجوز.
          </p>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'all' | OrderStatus)}
          className="input-field w-52"
          aria-label="تصفية الطلبات حسب الحالة"
        >
          <option value="all">جميع الحالات ({db.orders.length})</option>
          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((status) => (
            <option key={status} value={status}>
              {ORDER_STATUS_META[status].label}
            </option>
          ))}
        </select>
      </div>

      {orders.length === 0 ? (
        <div className="card-surface p-12 text-center text-sm text-ink-muted">
          لا توجد طلبات مطابقة للتصفية الحالية.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isFinal = order.status === 'delivered' || order.status === 'cancelled';

            return (
              <div key={order.id} className="card-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-lg font-bold text-brand-950">{order.orderNumber}</span>
                      <OrderStatusBadge status={order.status} />
                      <span className="rounded-md bg-canvas px-2 py-0.5 text-xs text-ink-secondary">
                        {order.paymentStatus === 'collected'
                          ? 'تم التحصيل نقدًا'
                          : order.paymentStatus === 'voided'
                            ? 'ملغاة'
                            : 'بانتظار التحصيل عند الاستلام'}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm text-ink">
                      <strong>{order.customerName}</strong> ·{' '}
                      <span className="font-mono text-xs text-ink-secondary" dir="ltr">
                        {order.customerPhone}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-ink-muted">
                      {order.addressSnapshot.zoneName} — {order.addressSnapshot.streetDetails} · {formatDateTimeAr(order.createdAt)}
                    </div>
                  </div>

                  <div className="text-left">
                    <div className="tabular-nums text-xl font-bold text-brand-900">{formatLYD(order.total)}</div>
                    <div className="text-xs text-ink-muted">
                      {order.freeDeliveryApplied ? 'توصيل مجاني' : `شامل ${formatLYD(order.deliveryFee)} توصيل`}
                    </div>
                  </div>
                </div>

                {/* Items & Inventory State */}
                <div className="grid gap-4 py-4 md:grid-cols-2">
                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-ink">المنتجات وحالة الحجز:</div>
                    {order.allocations.map((alloc) => (
                      <div key={alloc.variantId} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-1.5">
                        <span className="text-ink-secondary">
                          {alloc.productName} ({alloc.variantLabel}) × {alloc.quantity}
                        </span>
                        <span
                          className={`font-semibold ${
                            alloc.state === 'deducted'
                              ? 'text-ok'
                              : alloc.state === 'released'
                                ? 'text-danger'
                                : 'text-warn'
                          }`}
                        >
                          {alloc.state === 'deducted'
                            ? 'مخصوم إلكترونيًا'
                            : alloc.state === 'released'
                              ? 'محرّر'
                              : 'محجوز إلكترونيًا'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="font-bold text-ink">موعد التوصيل:</div>
                    {!isFinal ? (
                      <select
                        value={order.deliverySlotId}
                        onChange={(e) => safeAction(() => adminRescheduleOrder(order.id, e.target.value))}
                        className="input-field py-1.5 text-xs"
                        aria-label={`إعادة جدولة الطلب ${order.orderNumber}`}
                      >
                        {db.deliverySlots.map((slot) => (
                          <option
                            key={slot.id}
                            value={slot.id}
                            disabled={slot.id !== order.deliverySlotId && slot.reservedCount >= slot.capacity}
                          >
                            {slot.dateLabel} — {slot.timeWindow} ({slot.reservedCount}/{slot.capacity})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="rounded-lg bg-canvas px-3 py-2 text-ink-secondary">{order.deliverySlotLabel}</div>
                    )}
                    {order.notes && <div className="text-ink-muted">ملاحظة العميل: {order.notes}</div>}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/admin/invoices/${order.invoiceNumber}`} className="btn-secondary px-3 py-1.5 text-xs">
                      <FileText className="h-3.5 w-3.5" />
                      <span>عرض الفاتورة ({order.invoiceNumber})</span>
                    </Link>

                    {!isFinal && (
                      <select
                        value={order.status}
                        onChange={(e) => safeAction(() => adminUpdateOrderStatus(order.id, e.target.value as OrderStatus))}
                        className="input-field w-44 py-1.5 text-xs"
                        aria-label={`تحديث حالة الطلب ${order.orderNumber}`}
                      >
                        {ACTIVE_TRANSITIONS.map((status) => (
                          <option key={status} value={status}>
                            {ORDER_STATUS_META[status].label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {!isFinal && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => safeAction(() => adminUpdateOrderStatus(order.id, 'cancelled'))}
                        className="btn-secondary border-[#ecc4c4] px-3 py-1.5 text-xs text-danger hover:bg-danger-bg hover:text-danger"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>إلغاء وتحرير الحجز</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => safeAction(() => adminCompleteDelivery(order.id))}
                        className="btn-primary px-3.5 py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>إتمام التسليم والتحصيل</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
