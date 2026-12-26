import { ArrowRight, CheckCircle2, Minus, Plus, ShoppingBag, Star, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../../components/ui/ProductCard';
import { useStore } from '../../context/StoreContext';
import { formatDateAr, formatLYD, getAvailableStock } from '../../lib/format';
import { reviewSchema } from '../../lib/validation';
import { trackEvent } from '../../services/analytics';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { db, addToCart, submitReview, getProductBySlug } = useStore();
  const product = slug ? getProductBySlug(slug) : undefined;

  const activeVariants = product?.variants.filter((v) => v.isActive) ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    const firstAvailable = activeVariants.find((v) => getAvailableStock(v) > 0) ?? activeVariants[0];
    setSelectedVariantId(firstAvailable?.id ?? '');
    setQty(1);
    trackEvent('product_view', { productId: product.id, categoryId: product.categoryId });
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ink">المنتج غير موجود</h1>
        <p className="mt-2 text-sm text-ink-muted">ربما أزيل المنتج أو تغيّر الرابط.</p>
        <Link to="/products" className="btn-primary mt-6">
          العودة للمنتجات
        </Link>
      </div>
    );
  }

  const category = db.categories.find((c) => c.id === product.categoryId);
  const brand = db.brands.find((b) => b.id === product.brandId);
  const variant = activeVariants.find((v) => v.id === selectedVariantId) ?? activeVariants[0];
  const available = variant ? getAvailableStock(variant) : 0;

  const approvedReviews = db.reviews.filter((r) => r.productId === product.id && r.status === 'approved');
  const avgRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length
      : null;

  const relatedProducts = (product.relatedProductIds ?? [])
    .map((id) => db.products.find((p) => p.id === id && p.isActive))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = reviewSchema.safeParse({ rating, comment });
    if (!parsed.success) {
      setReviewError(parsed.error.issues[0]?.message ?? 'يرجى مراجعة التقييم.');
      return;
    }
    setReviewError(null);
    submitReview(product.id, parsed.data.rating, parsed.data.comment);
    setComment('');
    setRating(5);
  };

  return (
    <div className="animate-fade-rise mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted" aria-label="مسار التنقل">
        <Link to="/" className="hover:text-brand-800">
          الرئيسية
        </Link>
        <span>/</span>
        {category && (
          <>
            <Link to={`/products?category=${category.slug}`} className="hover:text-brand-800">
              {category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-medium text-ink">{product.name}</span>
      </nav>

      {/* Main Product Panel */}
      <div className="card-surface grid gap-8 p-5 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-canvas-subtle">
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-6">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-800">
              {brand?.name ?? 'متجر الياسمين'}
            </span>
            {category && (
              <span className="rounded-full border border-line bg-canvas px-3 py-1 text-ink-secondary">
                {category.name}
              </span>
            )}
            {avgRating !== null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-jasmine-50 px-2.5 py-1 font-semibold text-jasmine-700">
                <Star className="h-3.5 w-3.5 fill-jasmine-500 text-jasmine-500" />
                <span className="tabular-nums">{avgRating.toFixed(1)}</span>
                <span>({approvedReviews.length})</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold leading-snug text-brand-950 sm:text-3xl">{product.name}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{product.description}</p>

          {/* Variant Selector */}
          <div className="mt-6">
            <div className="mb-2 text-sm font-semibold text-ink">اختر الحجم / النوع:</div>
            <div className="flex flex-wrap gap-2.5">
              {activeVariants.map((v) => {
                const vAvail = getAvailableStock(v);
                const selected = v.id === variant?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQty(1);
                    }}
                    className={`rounded-xl border px-4 py-2.5 text-right transition-all cursor-pointer ${
                      selected
                        ? 'border-brand-800 bg-brand-50 ring-1 ring-brand-800'
                        : 'border-line-strong bg-white hover:border-brand-600'
                    } ${vAvail <= 0 ? 'opacity-60' : ''}`}
                  >
                    <div className="text-sm font-bold text-ink">{v.label}</div>
                    <div className="tabular-nums text-xs text-brand-800">{formatLYD(v.price)}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price & Online Stock */}
          {variant && (
            <div className="mt-6 rounded-2xl border border-line bg-canvas p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="tabular-nums text-3xl font-bold text-brand-900">
                    {formatLYD(variant.price)}
                  </span>
                  {variant.compareAtPrice && variant.compareAtPrice > variant.price && (
                    <span className="tabular-nums text-sm text-ink-muted line-through">
                      {formatLYD(variant.compareAtPrice)}
                    </span>
                  )}
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    available > 0 ? 'text-ok' : 'text-danger'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {available > 0
                    ? `متوفر إلكترونيًا (${available} قطعة)`
                    : 'نفدت الكمية المتاحة إلكترونيًا'}
                </span>
              </div>
              <div className="mt-1.5 text-xs text-ink-muted">
                رمز الصنف: <span className="font-mono">{variant.sku}</span>
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart */}
          {variant && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-line-strong bg-white p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="rounded-lg p-2 text-ink hover:bg-canvas"
                  aria-label="تقليل الكمية"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="tabular-nums w-10 text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))}
                  className="rounded-lg p-2 text-ink hover:bg-canvas"
                  aria-label="زيادة الكمية"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={available <= 0}
                onClick={() => addToCart(product.id, variant.id, qty)}
                className="btn-primary flex-1 py-3 text-sm"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>أضف إلى السلة</span>
              </button>
            </div>
          )}

          {/* Usage & Delivery Info */}
          <div className="mt-6 space-y-2 border-t border-line pt-4 text-xs leading-relaxed text-ink-secondary">
            {product.usageNote && (
              <p>
                <strong className="text-ink">طريقة الاستخدام:</strong> {product.usageNote}
              </p>
            )}
            <p className="inline-flex items-center gap-1.5 text-brand-900">
              <Truck className="h-4 w-4 text-brand-700" />
              <span>
                توصيل مجاني داخل طرابلس عند وصول الطلب إلى{' '}
                <strong className="tabular-nums">{formatLYD(db.settings.freeDeliveryThreshold)}</strong> — الدفع عند الاستلام.
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="card-surface p-6 lg:col-span-7">
          <h2 className="mb-4 text-lg font-bold text-brand-950">تقييمات العملاء ({approvedReviews.length})</h2>
          {approvedReviews.length === 0 ? (
            <p className="text-sm text-ink-muted">لا توجد مراجعات معتمدة لهذا المنتج بعد. كن أول من يشارك رأيه!</p>
          ) : (
            <div className="space-y-4">
              {approvedReviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-line bg-canvas p-4">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-ink">{rev.customerName}</span>
                    <span className="text-xs text-ink-muted">{formatDateAr(rev.createdAt)}</span>
                  </div>
                  <div className="mb-2 flex gap-0.5" aria-label={`تقييم ${rev.rating} من 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < rev.rating ? 'fill-jasmine-500 text-jasmine-500' : 'text-line-strong'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-ink-secondary">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleReviewSubmit} className="card-surface p-6 lg:col-span-5">
          <h3 className="mb-3 text-base font-bold text-brand-950">أضف تقييمك</h3>
          <div className="mb-3 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className="p-1 cursor-pointer"
                aria-label={`${value} نجوم`}
              >
                <Star
                  className={`h-5 w-5 ${
                    value <= rating ? 'fill-jasmine-500 text-jasmine-500' : 'text-line-strong'
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="شارك تجربتك مع هذا المنتج..."
            className="input-field resize-none"
          />
          {reviewError && <p className="mt-2 text-xs text-danger">{reviewError}</p>}
          <p className="mt-2 text-[11px] text-ink-muted">تظهر التقييمات بعد مراجعة إدارة المتجر.</p>
          <button type="submit" className="btn-secondary mt-3 w-full text-sm">
            إرسال التقييم
          </button>
        </form>
      </section>

      {/* Related Products (seed for future Yasamin Intelligence recommendations) */}
      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-brand-950">قد تحتاجها أيضًا</h2>
            <Link to="/products" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-800">
              <span>كل المنتجات</span>
              <ArrowRight className="h-4 w-4 rotate-180" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
