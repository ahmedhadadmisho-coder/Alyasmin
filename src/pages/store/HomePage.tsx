import { ArrowLeft, Banknote, CheckCircle2, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../../components/ui/ProductCard';
import { useStore } from '../../context/StoreContext';
import { formatLYD } from '../../lib/format';

export function HomePage() {
  const { db } = useStore();
  const categories = db.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const featuredProducts = db.products.filter((p) => p.isActive && p.featured).slice(0, 8);
  const activeZones = db.deliveryZones.filter((z) => z.isActive);

  return (
    <div className="animate-fade-rise">
      {/* Hero Banner — Arabic RTL text over calm alabaster marble space on the right */}
      <section className="relative overflow-hidden border-b border-line bg-[#EFF2EE]">
        <div className="relative mx-auto max-w-7xl">
          <div className="relative min-h-[430px] sm:min-h-[490px] lg:min-h-[540px]">
            <img
              src="/images/hero-cleaning.jpg"
              alt="مجموعة مختارة من مواد التنظيف الراقية برائحة الياسمين على سطح رخامي نظيف"
              className="absolute inset-0 h-full w-full object-cover object-left"
            />
            <div
              className="absolute inset-0 bg-gradient-to-l from-[#F6F7F4]/95 via-[#F6F7F4]/78 to-[#F6F7F4]/12 sm:from-[#F6F7F4]/92 sm:via-[#F6F7F4]/62 sm:to-transparent"
              aria-hidden="true"
            />

            <div className="relative z-10 flex min-h-[430px] max-w-xl flex-col justify-center px-5 py-14 sm:min-h-[490px] sm:px-8 lg:min-h-[540px] lg:px-10">
              <p className="mb-3 text-sm font-semibold tracking-wide text-brand-800">
                متجر الياسمين · طرابلس
              </p>
              <h1 className="mb-4 text-3xl font-bold leading-[1.28] text-brand-950 sm:text-4xl lg:text-[44px]">
                نظافة بيتك اليومية،
                <br />
                أسهل وأسرع لباب المنزل.
              </h1>
              <p className="mb-7 max-w-md text-base leading-relaxed text-ink-secondary">
                اختر مستلزمات الغسيل، الصحون، الأسطح، والتعقيم من محل الياسمين. احجز طلبك إلكترونيًا، اختر موعد التوصيل المناسب في طرابلس، وادفع عند الاستلام.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link to="/products" className="btn-primary px-6 py-3 text-sm">
                  <span>تصفح المنتجات</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <Link to="/categories" className="btn-secondary px-5 py-3 text-sm">
                  استكشف التصنيفات
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value / Trust Strip */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="card-surface grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-x-reverse">
          <div className="flex items-start gap-3 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-800">
              <Truck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink">توصيل مجاني</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                للطلبات بقيمة <span className="tabular-nums font-semibold">{formatLYD(db.settings.freeDeliveryThreshold)}</span> فأكثر داخل طرابلس
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-jasmine-50 text-jasmine-700">
              <Banknote className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink">الدفع عند الاستلام</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                تأكد من طلبك واستلمه نقدًا بدون بطاقات أو تعقيد
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-800">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink">حجز فوري للكمية</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                تُحجز منتجاتك إلكترونيًا فور تأكيد الطلب حتى التسليم
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-800">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink">فاتورة ثابتة ومضمونة</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                تحفظ أسعار وتفاصيل منتجاتك كما طلبتها وقت الشراء
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-brand-950">تصفح حسب القسم</h2>
            <p className="mt-1 text-sm text-ink-muted">كل ما يحتاجه بيتك مرتبًا لسهولة الوصول</p>
          </div>
          <Link to="/categories" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:text-brand-900">
            <span>كل الأقسام</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${encodeURIComponent(cat.slug)}`}
              className="card-surface group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
            >
              <div className="aspect-[4/3] overflow-hidden bg-canvas-subtle">
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5">
                <h3 className="text-sm font-bold text-ink group-hover:text-brand-800">{cat.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-brand-950">منتجات مختارة لبيتك</h2>
            <p className="mt-1 text-sm text-ink-muted">الأكثر طلبًا وتوافرًا للتوصيل السريع اليوم</p>
          </div>
          <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:text-brand-900">
            <span>عرض جميع المنتجات</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* How Ordering Works + Tripoli Coverage */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface flex flex-col justify-between bg-brand-900 p-7 text-white lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-jasmine-100">
                <MapPin className="h-3.5 w-3.5" />
                نخدم جميع أحياء طرابلس
              </span>
              <h2 className="mt-2 text-2xl font-bold leading-snug">
                رسوم توصيل واضحة ومعلنة قبل تأكيد الطلب
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-brand-100/85">
                التوصيل مجاني تلقائيًا عند بلوغ سلتك{' '}
                <span className="tabular-nums font-semibold text-white">
                  {formatLYD(db.settings.freeDeliveryThreshold)}
                </span>
                . وللطلبات الأقل تُحسب الرسوم حسب منطقتك في طرابلس.
              </p>
            </div>
            <div className="mt-6">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-950 transition-colors hover:bg-jasmine-50"
              >
                ابدأ التسوق الآن
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="card-surface p-6 lg:col-span-7">
            <h3 className="mb-4 text-base font-bold text-brand-950">مناطق التوصيل المتاحة حاليًا</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {activeZones.map((zone) => (
                <div
                  key={zone.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-canvas px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{zone.name}</div>
                    <div className="text-xs text-ink-muted">{zone.estimatedTime}</div>
                  </div>
                  <span className="tabular-nums rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-brand-900 border border-line">
                    {formatLYD(zone.fee)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
