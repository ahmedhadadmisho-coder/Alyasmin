import { Filter, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../../components/ui/ProductCard';
import { useStore } from '../../context/StoreContext';
import { getAvailableStock } from '../../lib/format';
import { trackEvent } from '../../services/analytics';

type SortMode = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export function ProductsPage() {
  const { db } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const categorySlug = searchParams.get('category') ?? '';
  const brandSlug = searchParams.get('brand') ?? '';
  const initialQuery = searchParams.get('q') ?? '';
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('featured');

  useEffect(() => {
    setQueryInput(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (categorySlug) {
      trackEvent('category_view', { categorySlug });
    }
  }, [categorySlug]);

  useEffect(() => {
    if (initialQuery.trim().length >= 2) {
      trackEvent('search', { query: initialQuery.trim().slice(0, 60) });
    }
  }, [initialQuery]);

  const categories = db.categories.filter((c) => c.isActive);
  const brands = db.brands.filter((b) => b.isActive);

  const selectedCategory = categories.find((c) => c.slug === categorySlug);
  const selectedBrand = brands.find((b) => b.slug === brandSlug);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setQueryInput('');
    setInStockOnly(false);
    setSortMode('featured');
    setSearchParams({});
  };

  const filtered = useMemo(() => {
    const q = queryInput.trim().toLowerCase();
    const list = db.products.filter((product) => {
      if (!product.isActive) return false;
      if (selectedCategory && product.categoryId !== selectedCategory.id) return false;
      if (selectedBrand && product.brandId !== selectedBrand.id) return false;
      if (inStockOnly && !product.variants.some((v) => v.isActive && getAvailableStock(v) > 0)) return false;
      if (q) {
        const brandName = brands.find((b) => b.id === product.brandId)?.name ?? '';
        const catName = categories.find((c) => c.id === product.categoryId)?.name ?? '';
        const haystack = `${product.name} ${product.shortDescription} ${brandName} ${catName} ${product.tags.join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const minPrice = (p: (typeof list)[number]) =>
      Math.min(...p.variants.filter((v) => v.isActive).map((v) => v.price));

    return [...list].sort((a, b) => {
      if (sortMode === 'price_asc') return minPrice(a) - minPrice(b);
      if (sortMode === 'price_desc') return minPrice(b) - minPrice(a);
      if (sortMode === 'newest') return b.createdAt.localeCompare(a.createdAt);
      return Number(b.featured) - Number(a.featured);
    });
  }, [brands, categories, db.products, inStockOnly, queryInput, selectedBrand, selectedCategory, sortMode]);

  const hasActiveFilters = Boolean(categorySlug || brandSlug || queryInput.trim() || inStockOnly);

  return (
    <div className="animate-fade-rise mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-brand-950">
            {selectedCategory ? selectedCategory.name : 'جميع المنتجات'}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            {selectedCategory
              ? selectedCategory.description
              : 'تصفح مواد التنظيف المتوفرة واختر الحجم المناسب لاحتياج بيتك.'}
          </p>
        </div>
        <span className="tabular-nums text-sm font-medium text-ink-muted">
          عدد النتائج: <strong className="text-ink">{filtered.length}</strong>
        </span>
      </div>

      {/* Filters Toolbar */}
      <div className="card-surface mb-8 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                updateParam('q', e.target.value);
              }}
              placeholder="ابحث بالاسم أو الاستخدام..."
              className="input-field pr-9"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categorySlug}
              onChange={(e) => updateParam('category', e.target.value)}
              aria-label="تصفية حسب التصنيف"
              className="input-field"
            >
              <option value="">كل التصنيفات</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={brandSlug}
              onChange={(e) => updateParam('brand', e.target.value)}
              aria-label="تصفية حسب العلامة التجارية"
              className="input-field"
            >
              <option value="">كل العلامات التجارية</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.slug}>
                  {brand.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="ترتيب المنتجات"
              className="input-field"
            >
              <option value="featured">الأبرز</option>
              <option value="price_asc">السعر: الأقل أولًا</option>
              <option value="price_desc">السعر: الأعلى أولًا</option>
              <option value="newest">الأحدث</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-secondary">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-4 w-4 rounded accent-brand-800"
            />
            <span>إظهار المنتجات المتوفرة للطلب فقط</span>
          </label>

          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className="btn-ghost text-xs text-danger hover:bg-danger-bg hover:text-danger">
              <X className="h-3.5 w-3.5" />
              <span>مسح جميع الفلاتر</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center px-6 py-16 text-center">
          <Filter className="mb-3 h-10 w-10 text-ink-muted/60" />
          <h2 className="text-lg font-bold text-ink">لا توجد منتجات مطابقة لبحثك</h2>
          <p className="mt-1 text-sm text-ink-muted">جرّب تغيير كلمات البحث أو مسح الفلاتر لعرض جميع المنتجات.</p>
          <button type="button" onClick={resetFilters} className="btn-secondary mt-5 text-sm">
            عرض جميع المنتجات
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
