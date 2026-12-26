import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { computeDeliveryFee, formatLYD, getAvailableStock } from '../../lib/format';

export function CartPage() {
  const { db, cart, cartSubtotal, updateCartQuantity, removeFromCart, customerSession } = useStore();
  const threshold = db.settings.freeDeliveryThreshold;
  const { remainingForFree, freeDeliveryApplied } = computeDeliveryFee(cartSubtotal, 0, threshold);
  const progress = threshold > 0 ? Math.min(100, (cartSubtotal / threshold) * 100) : 100;

  if (cart.length === 0) {
    return (
      <div className="animate-fade-rise mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="card-surface px-6 py-14">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-800">
            <ShoppingBag className="h-7 w-7" />
          </span>
          <h1 className="text-2xl font-bold text-brand-950">سلة المشتريات فارغة</h1>
          <p className="mt-2 text-sm text-ink-muted">
            تصفح منتجات التنظيف وأضف ما تحتاجه — التوصيل مجاني عند بلوغ{' '}
            <span className="tabular-nums font-semibold">{formatLYD(threshold)}</span>.
          </p>
          <Link to="/products" className="btn-primary mt-6">
            تصفح المنتجات الآن
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-rise mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-3xl font-bold text-brand-950">سلة المشتريات</h1>

      {/* Free Delivery Progress */}
      <div className="card-surface mb-6 border-brand-200 bg-brand-50/70 p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-brand-950">
            <Truck className="h-4 w-4 text-brand-800" />
            {freeDeliveryApplied ? (
              <span>مبروك! حصلت على توصيل مجاني داخل طرابلس.</span>
            ) : (
              <span>
                أضف <strong className="tabular-nums">{formatLYD(remainingForFree)}</strong> إضافية لتحصل على توصيل مجاني
              </span>
            )}
          </span>
          <span className="tabular-nums text-xs font-bold text-brand-800">{Math.round(progress)}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white">
          <div
            className="h-full rounded-full bg-brand-700 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Items List */}
        <div className="space-y-3 lg:col-span-8">
          {cart.map((line) => {
            const product = db.products.find((p) => p.id === line.productId);
            const variant = product?.variants.find((v) => v.id === line.variantId);
            if (!product || !variant) return null;
            const available = getAvailableStock(variant);

            return (
              <div key={line.variantId} className="card-surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Link
                  to={`/products/${product.slug}`}
                  className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-canvas-subtle sm:w-28"
                >
                  <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link to={`/products/${product.slug}`} className="font-bold text-ink hover:text-brand-800">
                    {product.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="rounded-md bg-brand-50 px-2 py-0.5 font-medium text-brand-800">
                      {variant.label}
                    </span>
                    <span className="tabular-nums">{formatLYD(variant.price)} للقطعة</span>
                    <span>· المتاح: {available}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-xl border border-line-strong bg-white p-1">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(line.variantId, line.quantity - 1)}
                      className="rounded-lg p-1.5 hover:bg-canvas"
                      aria-label="تقليل الكمية"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums w-8 text-center text-sm font-bold">{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(line.variantId, line.quantity + 1)}
                      className="rounded-lg p-1.5 hover:bg-canvas"
                      aria-label="زيادة الكمية"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="tabular-nums min-w-24 text-left text-base font-bold text-brand-900">
                    {formatLYD(variant.price * line.quantity)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(line.variantId)}
                    className="rounded-lg p-2 text-ink-muted hover:bg-danger-bg hover:text-danger"
                    aria-label="حذف المنتج من السلة"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4">
          <div className="card-surface sticky top-24 p-6">
            <h2 className="mb-4 text-lg font-bold text-brand-950">ملخص الطلب</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-ink-secondary">
                <span>قيمة المنتجات</span>
                <span className="tabular-nums font-semibold text-ink">{formatLYD(cartSubtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <span>رسوم التوصيل (طرابلس)</span>
                <span className="tabular-nums font-semibold text-ink">
                  {freeDeliveryApplied ? 'مجاني' : 'تُحسب حسب المنطقة'}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-3 text-base font-bold text-brand-950">
                <span>الإجمالي المبدئي</span>
                <span className="tabular-nums">{formatLYD(cartSubtotal)}</span>
              </div>
            </div>

            <Link to="/checkout" className="btn-primary mt-6 w-full py-3 text-sm">
              <span>{customerSession ? 'المتابعة لإتمام الطلب' : 'تسجيل الدخول وإتمام الطلب'}</span>
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <p className="mt-3 text-center text-xs leading-relaxed text-ink-muted">
              التصفح وإضافة المنتجات متاح للجميع. الدفع عند الاستلام بعد التحقق من طلبك.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
