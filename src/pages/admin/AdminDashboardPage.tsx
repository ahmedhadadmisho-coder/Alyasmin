import { AlertTriangle, ArrowLeft, Boxes, ClipboardList, Sparkles, Truck, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/ui/OrderStatusBadge';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeAr, formatLYD, getAvailableStock } from '../../lib/format';
import { getRecordedEvents } from '../../services/analytics';

export function AdminDashboardPage() {
  const { db } = useStore();
  const recordedEvents = getRecordedEvents();

  const deliveredOrders = db.orders.filter((o) => o.status === 'delivered');
  const pendingOrders = db.orders.filter((o) => o.status === 'pending_review');
  const activeOrders = db.orders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const outForDelivery = db.orders.filter((o) => o.status === 'out_for_delivery');

  const collectedRevenue = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingCodValue = activeOrders.reduce((sum, o) => sum + o.total, 0);

  const allVariants = db.products.flatMap((p) =>
    p.variants.map((v) => ({ product: p, variant: v, available: getAvailableStock(v) })),
  );
  const totalReservedUnits = allVariants.reduce((sum, x) => sum + x.variant.reservedStock, 0);
  const lowStockItems = allVariants.filter((x) => x.available <= x.variant.lowStockThreshold);

  const pendingReviewsCount = db.reviews.filter((r) => r.status === 'pending').length;

  return (
    <div className="animate-fade-rise space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-950">لوحة الإحصائيات</h1>
          <p className="mt-1 text-sm text-ink-muted">
            ملخص حي للطلبات، المخزون الإلكتروني المحجوز، والتنبيهات التشغيلية.
          </p>
        </div>
        <Link to="/admin/products" className="btn-primary px-4 py-2 text-sm">
          إضافة منتج جديد
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>المحصّل نقدًا (المسلّم)</span>
            <Wallet className="h-4 w-4 text-ok" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-bold text-brand-950">{formatLYD(collectedRevenue)}</div>
          <div className="mt-1 text-xs text-ink-muted">
            {deliveredOrders.length} طلب مكتمل · قيد التحصيل: {formatLYD(pendingCodValue)}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>طلبات بانتظار المراجعة</span>
            <ClipboardList className="h-4 w-4 text-warn" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-bold text-brand-950">{pendingOrders.length}</div>
          <div className="mt-1 text-xs text-ink-muted">
            إجمالي الطلبات النشطة: {activeOrders.length}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>في الطريق مع المندوب</span>
            <Truck className="h-4 w-4 text-brand-700" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-bold text-brand-950">{outForDelivery.length}</div>
          <div className="mt-1 text-xs text-ink-muted">
            حد التوصيل المجاني الحالي: {formatLYD(db.settings.freeDeliveryThreshold)}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>وحدات محجوزة إلكترونيًا</span>
            <Boxes className="h-4 w-4 text-info" />
          </div>
          <div className="tabular-nums mt-2 text-2xl font-bold text-brand-950">{totalReservedUnits}</div>
          <div className="mt-1 text-xs text-ink-muted">
            تنبيهات مخزون منخفض: <strong className={lowStockItems.length > 0 ? 'text-danger' : 'text-ok'}>{lowStockItems.length}</strong>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="card-surface p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-brand-950">أحدث الطلبات</h2>
            <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-800">
              إدارة جميع الطلبات
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-line">
            {db.orders.slice(0, 6).map((order) => (
              <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-brand-950">{order.orderNumber}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div className="mt-0.5 text-xs text-ink-muted">
                    {order.customerName} · {order.addressSnapshot.zoneName} · {formatDateTimeAr(order.createdAt)}
                  </div>
                </div>
                <div className="tabular-nums font-bold text-brand-900">{formatLYD(order.total)}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Alerts & Yasamin Intelligence Readiness */}
        <div className="space-y-5 lg:col-span-5">
          <section className="card-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-brand-950">
                <AlertTriangle className="h-4 w-4 text-warn" />
                <span>تنبيهات المخزون الإلكتروني</span>
              </h2>
              <Link to="/admin/inventory" className="text-xs font-semibold text-brand-800">
                تحديث المخزون
              </Link>
            </div>
            {lowStockItems.length === 0 ? (
              <p className="text-sm text-ok">جميع المنتجات لديها مخزون إلكتروني مريح حاليًا.</p>
            ) : (
              <div className="space-y-2.5">
                {lowStockItems.map(({ product, variant, available }) => (
                  <div
                    key={variant.id}
                    className="flex items-center justify-between rounded-xl border border-[#e7d4ad] bg-warn-bg/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-ink">{product.name}</div>
                      <div className="text-ink-muted">{variant.label} · مرجع المحل: {variant.shopStockRef}</div>
                    </div>
                    <span className="tabular-nums shrink-0 rounded-lg bg-white px-2 py-1 font-bold text-danger">
                      متاح: {available}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card-surface border-brand-200 bg-brand-50/60 p-5">
            <div className="mb-2 inline-flex items-center gap-2 text-sm font-bold text-brand-950">
              <Sparkles className="h-4 w-4 text-brand-800" />
              <span>جاهزية YASAMIN INTELLIGENCE</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              طبقة جمع إشارات التصفح المجهّلة (بدون أرقام هواتف أو بيانات شخصية) مفعّلة محليًا كتمهيد للمرحلة 12. لم يتم ربط أي نموذج خارجي بعد.
            </p>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-xs border border-line">
              <span className="text-ink-muted">الأحداث المجهّلة المسجلة محليًا</span>
              <span className="tabular-nums font-bold text-brand-900">{recordedEvents.length} حدث</span>
            </div>
            {pendingReviewsCount > 0 && (
              <Link
                to="/admin/reviews"
                className="mt-2 block text-xs font-semibold text-brand-800 hover:underline"
              >
                يوجد {pendingReviewsCount} تقييم بانتظار المراجعة ←
              </Link>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
