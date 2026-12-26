import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';

export function CategoriesPage() {
  const { db } = useStore();
  const categories = db.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="animate-fade-rise mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-brand-950">التصنيفات</h1>
        <p className="mt-2 text-sm text-ink-muted">
          اختر القسم المناسب لتصفح المنتجات والأحجام المتوفرة للتوصيل داخل طرابلس.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const count = db.products.filter((p) => p.isActive && p.categoryId === cat.id).length;
          return (
            <Link
              key={cat.id}
              to={`/products?category=${encodeURIComponent(cat.slug)}`}
              className="card-surface group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
            >
              <div className="aspect-[4/3] overflow-hidden bg-canvas-subtle">
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-ink group-hover:text-brand-800">{cat.name}</h2>
                  <span className="tabular-nums rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                    {count} منتج
                  </span>
                </div>
                <p className="mb-4 text-sm leading-relaxed text-ink-muted">{cat.description}</p>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800">
                  تصفح القسم
                  <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
