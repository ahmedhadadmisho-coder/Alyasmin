import { AlertTriangle, Check, Info } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { getAvailableStock } from '../../lib/format';

export function AdminInventoryPage() {
  const { db, adminSetOnlineStock, notify } = useStore();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const handleSave = (variantId: string, current: number) => {
    const raw = drafts[variantId];
    const nextVal = raw !== undefined ? Number(raw) : current;
    try {
      adminSetOnlineStock(variantId, nextVal);
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[variantId];
        return copy;
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر تعديل المخزون.', 'error');
    }
  };

  return (
    <div className="animate-fade-rise space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">إدارة المخزون الإلكتروني</h1>
        <p className="mt-1 text-sm text-ink-muted">
          مفصول تمامًا عن مخزون المحل الفعلي: الطلب يحجز إلكترونيًا، والخصم يتم عند إتمام التسليم وتأكيد التحصيل فقط.
        </p>
      </div>

      <div className="card-surface flex items-start gap-3 border-brand-200 bg-brand-50/70 p-4 text-xs leading-relaxed text-brand-950">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-800" />
        <div>
          <strong>المعادلة التشغيلية:</strong> المتاح للشراء الفوري = المخزون الإلكتروني − الكمية المحجوزة للطلبات النشطة. لا يُسمح بتخفيض المخزون الإلكتروني لأقل من الكمية المحجوزة حاليًا. عمود «مرجع المحل» استرشادي فقط ولا يُخصم تلقائيًا.
        </div>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full min-w-[780px] text-right text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-xs text-ink-muted">
              <th className="px-4 py-3 font-semibold">المنتج والحجم</th>
              <th className="px-4 py-3 font-semibold">مرجع المحل (منفصل)</th>
              <th className="px-4 py-3 font-semibold">المخزون الإلكتروني</th>
              <th className="px-4 py-3 font-semibold">المحجوز للطلبات</th>
              <th className="px-4 py-3 font-semibold">المتاح للطلب</th>
              <th className="px-4 py-3 font-semibold">تحديث المخزون الإلكتروني</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {db.products.flatMap((product) =>
              product.variants.map((variant) => {
                const available = getAvailableStock(variant);
                const isLow = available <= variant.lowStockThreshold;
                const draftVal = drafts[variant.id] ?? String(variant.onlineStock);

                return (
                  <tr key={variant.id} className="hover:bg-canvas/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink">{product.name}</div>
                      <div className="text-xs text-ink-muted">
                        {variant.label} · <span className="font-mono">{variant.sku}</span>
                      </div>
                    </td>
                    <td className="tabular-nums px-4 py-3 text-ink-muted">{variant.shopStockRef}</td>
                    <td className="tabular-nums px-4 py-3 font-bold text-ink">{variant.onlineStock}</td>
                    <td className="tabular-nums px-4 py-3 font-semibold text-warn">{variant.reservedStock}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`tabular-nums inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                          isLow ? 'bg-danger-bg text-danger' : 'bg-ok-bg text-ok'
                        }`}
                      >
                        {isLow && <AlertTriangle className="h-3 w-3" />}
                        {available}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={variant.reservedStock}
                          value={draftVal}
                          onChange={(e) => setDrafts((prev) => ({ ...prev, [variant.id]: e.target.value }))}
                          aria-label={`المخزون الإلكتروني لـ ${product.name} ${variant.label}`}
                          className="input-field tabular-nums w-24 py-1.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleSave(variant.id, variant.onlineStock)}
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>حفظ</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
