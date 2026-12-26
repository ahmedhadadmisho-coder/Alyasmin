import { ArrowRight, Printer, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeAr, formatLYD } from '../../lib/format';

export function InvoicePage({ adminView = false }: { adminView?: boolean }) {
  const { invoiceNumber } = useParams<{ invoiceNumber: string }>();
  const { db, customerSession, adminSession } = useStore();

  const invoice = db.invoices.find((inv) => {
    if (inv.invoiceNumber !== invoiceNumber) return false;
    if (adminView && adminSession?.role === 'admin') return true;
    return customerSession?.role === 'customer' && inv.customerId === customerSession.id;
  });

  if (!invoice) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ink">الفاتورة غير متاحة</h1>
        <p className="mt-2 text-sm text-ink-muted">تحقق من رقم الفاتورة أو صلاحيات الحساب.</p>
        <Link to={adminView ? '/admin/invoices' : '/orders'} className="btn-primary mt-6">
          العودة
        </Link>
      </div>
    );
  }

  const statusLabel =
    invoice.status === 'paid' ? 'مدفوعة (عند الاستلام)' : invoice.status === 'cancelled' ? 'ملغاة' : 'صادرة — بانتظار التحصيل';
  const statusTone =
    invoice.status === 'paid'
      ? 'bg-ok-bg text-ok border-[#bce0cc]'
      : invoice.status === 'cancelled'
        ? 'bg-danger-bg text-danger border-[#ecc4c4]'
        : 'bg-warn-bg text-warn border-[#e7d4ad]';

  return (
    <div className="animate-fade-rise mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={adminView ? '/admin/invoices' : `/orders/${invoice.orderNumber}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-800"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة</span>
        </Link>
        <button type="button" onClick={() => window.print()} className="btn-primary px-4 py-2 text-sm">
          <Printer className="h-4 w-4" />
          <span>طباعة الفاتورة</span>
        </button>
      </div>

      <article className="card-surface print-invoice p-7 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div>
            <BrandMark />
            <p className="mt-2 text-xs text-ink-muted">{db.settings.city} · الدفع عند الاستلام</p>
          </div>
          <div className="text-left">
            <div className="text-xs text-ink-muted">فاتورة رقم</div>
            <div className="font-mono text-xl font-bold text-brand-950">{invoice.invoiceNumber}</div>
            <div className="mt-1 text-xs text-ink-muted">مرتبطة بالطلب: {invoice.orderNumber}</div>
            <span className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusTone}`}>
              {statusLabel}
            </span>
          </div>
        </div>

        <div className="grid gap-4 border-b border-line py-5 text-sm sm:grid-cols-2">
          <div>
            <div className="text-xs font-semibold text-ink-muted">بيانات العميل</div>
            <div className="mt-1 font-bold text-ink">{invoice.customerName}</div>
            <div className="font-mono text-xs text-ink-secondary" dir="ltr">
              {invoice.customerPhone}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-ink-muted">عنوان التوصيل</div>
            <div className="mt-1 font-semibold text-ink">
              {invoice.addressSnapshot.label} — {invoice.addressSnapshot.zoneName}
            </div>
            <div className="text-xs text-ink-secondary">{invoice.addressSnapshot.streetDetails}</div>
          </div>
        </div>

        <div className="overflow-x-auto py-5">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted">
                <th className="py-2.5 font-semibold">المنتج</th>
                <th className="py-2.5 font-semibold">الحجم</th>
                <th className="py-2.5 font-semibold">السعر</th>
                <th className="py-2.5 font-semibold">الكمية</th>
                <th className="py-2.5 text-left font-semibold">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {invoice.items.map((item) => (
                <tr key={item.sku}>
                  <td className="py-3 font-medium text-ink">
                    {item.productName}
                    <div className="font-mono text-[11px] text-ink-muted">{item.sku}</div>
                  </td>
                  <td className="py-3 text-ink-secondary">{item.variantLabel}</td>
                  <td className="tabular-nums py-3 text-ink-secondary">{formatLYD(item.unitPrice)}</td>
                  <td className="tabular-nums py-3 text-ink-secondary">{item.quantity}</td>
                  <td className="tabular-nums py-3 text-left font-bold text-ink">{formatLYD(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-line pt-5">
          <div className="mr-auto max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-ink-secondary">
              <span>المجموع الفرعي</span>
              <span className="tabular-nums font-semibold text-ink">{formatLYD(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-secondary">
              <span>رسوم التوصيل</span>
              <span className="tabular-nums font-semibold text-ink">
                {invoice.freeDeliveryApplied ? 'مجاني' : formatLYD(invoice.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-line pt-2.5 text-lg font-bold text-brand-950">
              <span>الإجمالي النهائي</span>
              <span className="tabular-nums">{formatLYD(invoice.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-4 py-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-brand-700" />
            <span>فاتورة ثابتة تحفظ الأسعار والبيانات وقت الإصدار ({formatDateTimeAr(invoice.issuedAt)}).</span>
          </span>
          {invoice.paidAt && <span>تاريخ التحصيل: {formatDateTimeAr(invoice.paidAt)}</span>}
        </div>
      </article>
    </div>
  );
}
