import { FileText, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeAr, formatLYD } from '../../lib/format';

export function AdminInvoicesPage() {
  const { db } = useStore();

  return (
    <div className="animate-fade-rise space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">الفواتير المجمدة</h1>
        <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-muted">
          <ShieldCheck className="h-4 w-4 text-brand-700" />
          <span>تحفظ كل فاتورة الأسعار وبيانات المنتجات وقت الإصدار دون تأثر بتعديل المنتجات لاحقًا.</span>
        </p>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full min-w-[700px] text-right text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-xs text-ink-muted">
              <th className="px-4 py-3 font-semibold">رقم الفاتورة</th>
              <th className="px-4 py-3 font-semibold">الطلب</th>
              <th className="px-4 py-3 font-semibold">العميل والمنطقة</th>
              <th className="px-4 py-3 font-semibold">الإجمالي</th>
              <th className="px-4 py-3 font-semibold">الحالة</th>
              <th className="px-4 py-3 font-semibold">تاريخ الإصدار</th>
              <th className="px-4 py-3 font-semibold">عرض</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {db.invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-canvas/70">
                <td className="px-4 py-3 font-mono font-bold text-brand-950">{inv.invoiceNumber}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-secondary">{inv.orderNumber}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-ink">{inv.customerName}</div>
                  <div className="text-xs text-ink-muted">{inv.addressSnapshot.zoneName}</div>
                </td>
                <td className="tabular-nums px-4 py-3 font-bold text-brand-900">{formatLYD(inv.total)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      inv.status === 'paid'
                        ? 'bg-ok-bg text-ok'
                        : inv.status === 'cancelled'
                          ? 'bg-danger-bg text-danger'
                          : 'bg-warn-bg text-warn'
                    }`}
                  >
                    {inv.status === 'paid' ? 'مدفوعة' : inv.status === 'cancelled' ? 'ملغاة' : 'صادرة'}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-ink-muted">{formatDateTimeAr(inv.issuedAt)}</td>
                <td className="px-4 py-3">
                  <Link to={`/admin/invoices/${inv.invoiceNumber}`} className="btn-secondary px-3 py-1.5 text-xs">
                    <FileText className="h-3.5 w-3.5" />
                    <span>طباعة / عرض</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
