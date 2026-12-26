import { Check, EyeOff, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatDateAr } from '../../lib/format';

export function AdminReviewsPage() {
  const { db, adminModerateReview } = useStore();

  return (
    <div className="animate-fade-rise space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">مراجعات العملاء</h1>
        <p className="mt-1 text-sm text-ink-muted">اعتمد المراجعات الجديدة قبل ظهورها للزوار أو أخفِ المراجعات غير المناسبة.</p>
      </div>

      <div className="space-y-3">
        {db.reviews.map((rev) => {
          const product = db.products.find((p) => p.id === rev.productId);
          return (
            <div key={rev.id} className="card-surface flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-ink">{rev.customerName}</span>
                  <span className="text-xs text-ink-muted">على: {product?.name ?? 'منتج'}</span>
                  <span className="text-xs text-ink-muted">· {formatDateAr(rev.createdAt)}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      rev.status === 'approved'
                        ? 'bg-ok-bg text-ok'
                        : rev.status === 'hidden'
                          ? 'bg-danger-bg text-danger'
                          : 'bg-warn-bg text-warn'
                    }`}
                  >
                    {rev.status === 'approved' ? 'معتمدة' : rev.status === 'hidden' ? 'مخفية' : 'بانتظار المراجعة'}
                  </span>
                </div>
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < rev.rating ? 'fill-jasmine-500 text-jasmine-500' : 'text-line-strong'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-sm text-ink-secondary">{rev.comment}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {rev.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => adminModerateReview(rev.id, 'approved')}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>اعتماد</span>
                  </button>
                )}
                {rev.status !== 'hidden' && (
                  <button
                    type="button"
                    onClick={() => adminModerateReview(rev.id, 'hidden')}
                    className="btn-secondary px-3 py-1.5 text-xs text-danger hover:bg-danger-bg hover:text-danger"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>إخفاء</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
