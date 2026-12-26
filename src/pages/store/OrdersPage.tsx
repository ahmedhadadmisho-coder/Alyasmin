import { FileText, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/ui/OrderStatusBadge';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeAr, formatLYD } from '../../lib/format';

export function OrdersPage() {
  const { db, customerSession } = useStore();
  const myOrders = db.orders.filter((o) => o.customerId === customerSession?.id);

  return (
    <div className="animate-fade-rise mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-2 text-3xl font-bold text-brand-950">طلباتي وفواتيري</h1>
      <p className="mb-8 text-sm text-ink-muted">
        تابع حالة تجهيز وتوصيل كل طلب واطلع على الفواتير المحفوظة.
      </p>

      {myOrders.length === 0 ? (
        <div className="card-surface p-14 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-ink-muted/60" />
          <h2 className="text-lg font-bold text-ink">لا توجد طلبات مسجلة في حسابك بعد</h2>
          <p className="mt-1 text-sm text-ink-muted">عندما تؤكد طلبك الأول سيظهر هنا مع فاتورته ومتابعته المباشرة.</p>
          <Link to="/products" className="btn-primary mt-6">
            تصفح المنتجات
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {myOrders.map((order) => (
            <div key={order.id} className="card-surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-base font-bold text-brand-950">{order.orderNumber}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <div className="mt-1.5 text-xs text-ink-muted">
                  {formatDateTimeAr(order.createdAt)} · {order.addressSnapshot.zoneName} · {order.deliverySlotLabel}
                </div>
                <div className="mt-2 text-sm text-ink-secondary">
                  {order.items.length} أصناف — الإجمالي:{' '}
                  <strong className="tabular-nums text-brand-900">{formatLYD(order.total)}</strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/invoices/${order.invoiceNumber}`} className="btn-secondary px-3.5 py-2 text-xs">
                  <FileText className="h-3.5 w-3.5" />
                  <span>الفاتورة</span>
                </Link>
                <Link to={`/orders/${order.orderNumber}`} className="btn-primary px-4 py-2 text-xs">
                  متابعة الطلب
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
