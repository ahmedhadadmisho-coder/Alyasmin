import { ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { formatLYD, getAvailableStock } from '../../lib/format';
import type { Product } from '../../types/domain';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { db, addToCart } = useStore();
  const brand = db.brands.find((b) => b.id === product.brandId);
  const activeVariants = product.variants.filter((v) => v.isActive);
  const defaultVariant =
    activeVariants.find((v) => getAvailableStock(v) > 0) ?? activeVariants[0];

  if (!defaultVariant) return null;

  const available = getAvailableStock(defaultVariant);
  const hasDiscount = Boolean(defaultVariant.compareAtPrice && defaultVariant.compareAtPrice > defaultVariant.price);

  return (
    <article className="card-surface group flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <Link to={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-canvas-subtle">
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute top-3 right-3 flex flex-wrap gap-1.5">
          {product.tags.slice(0, 1).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-brand-900 shadow-xs backdrop-blur-xs"
            >
              {tag}
            </span>
          ))}
          {hasDiscount && (
            <span className="rounded-full bg-jasmine-600 px-2.5 py-1 text-[11px] font-semibold text-white">
              عرض خاص
            </span>
          )}
        </div>
        {available <= 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-brand-950/45 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-danger">
              نفدت الكمية مؤقتًا
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="truncate">{brand?.name ?? 'متجر الياسمين'}</span>
          <span className="shrink-0 rounded-md bg-brand-50 px-2 py-0.5 font-medium text-brand-800">
            {defaultVariant.label}
          </span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mb-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-ink transition-colors group-hover:text-brand-800"
        >
          {product.name}
        </Link>

        <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-ink-muted">
          {product.shortDescription}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line/80 pt-3">
          <div>
            <div className="tabular-nums text-base font-bold text-brand-900">
              {formatLYD(defaultVariant.price)}
            </div>
            {hasDiscount && defaultVariant.compareAtPrice && (
              <div className="tabular-nums text-xs text-ink-muted line-through">
                {formatLYD(defaultVariant.compareAtPrice)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={available <= 0}
            onClick={() => addToCart(product.id, defaultVariant.id, 1)}
            className="btn-primary shrink-0 px-3 py-2 text-xs"
            aria-label={`إضافة ${product.name} إلى السلة`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>أضف للسلة</span>
          </button>
        </div>
      </div>
    </article>
  );
}
