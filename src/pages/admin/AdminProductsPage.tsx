import { Edit3, Plus, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatLYD, getAvailableStock } from '../../lib/format';
import { createProductWithVariantSchema } from '../../lib/validation';

const IMAGE_PRESETS = [
  { label: 'صورة غسيل', value: '/images/cat-laundry.jpg' },
  { label: 'صورة صحون ومطبخ', value: '/images/cat-dishes.jpg' },
  { label: 'صورة أرضيات وأسطح', value: '/images/cat-surfaces.jpg' },
  { label: 'صورة حمامات وتعقيم', value: '/images/cat-bathroom.jpg' },
  { label: 'صورة أدوات تنظيف', value: '/images/cat-tools.jpg' },
];

export function AdminProductsPage() {
  const { db, adminCreateProductWithVariant, adminUpdateProductPricing, notify } = useStore();
  const [showCreate, setShowCreate] = useState(false);

  // Create form state (mirrors admin_create_product_with_variant)
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(db.categories[0]?.id ?? '');
  const [brandId, setBrandId] = useState(db.brands[0]?.id ?? '');
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].value);
  const [featured, setFeatured] = useState(false);
  const [variantLabel, setVariantLabel] = useState('1 لتر');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('25');
  const [costPrice, setCostPrice] = useState('17');
  const [onlineStock, setOnlineStock] = useState('15');
  const [shopStockRef, setShopStockRef] = useState('25');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [formError, setFormError] = useState<string | null>(null);

  // Inline edit pricing state
  const [editing, setEditing] = useState<{
    productId: string;
    variantId: string;
    productName: string;
    price: string;
    costPrice: string;
  } | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createProductWithVariantSchema.safeParse({
      name,
      shortDescription,
      description,
      categoryId,
      brandId,
      imageUrl,
      featured,
      variantLabel,
      sku,
      price: Number(price),
      costPrice: Number(costPrice),
      onlineStock: Number(onlineStock),
      shopStockRef: Number(shopStockRef),
      lowStockThreshold: Number(lowStockThreshold),
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'يرجى مراجعة بيانات المنتج.');
      return;
    }

    try {
      setFormError(null);
      adminCreateProductWithVariant(parsed.data);
      setShowCreate(false);
      setName('');
      setShortDescription('');
      setDescription('');
      setSku('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تعذر إنشاء المنتج.');
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      adminUpdateProductPricing(editing.productId, editing.variantId, {
        productName: editing.productName,
        price: Number(editing.price),
        costPrice: Number(editing.costPrice),
      });
      setEditing(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذر تحديث السعر.', 'error');
    }
  };

  return (
    <div className="animate-fade-rise space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-950">المنتجات والأنواع والأسعار</h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-700" />
            <span>تعديل اسم المنتج أو سعره هنا لا يغيّر الفواتير المجمدة السابقة أبدًا.</span>
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate((v) => !v)} className="btn-primary text-sm">
          {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showCreate ? 'إغلاق النموذج' : 'إنشاء منتج مع حجمه ومخزونه'}</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="card-surface space-y-4 p-6">
          <h2 className="text-base font-bold text-brand-950">
            إضافة منتج جديد (يحاكي دالة إنشاء المنتج مع النوع والمخزون الإلكتروني)
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="mb-1 block text-xs font-semibold">اسم المنتج</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="مثال: معطر ملابس برائحة الياسمين" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">التصنيف</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input-field">
                {db.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">العلامة التجارية</label>
              <select value={brandId} onChange={(e) => setBrandId(e.target.value)} className="input-field">
                {db.brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">وصف مختصر</label>
              <input value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="input-field" placeholder="جملة مختصرة تظهر على بطاقة المنتج" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">الصورة الافتراضية (قبل تفعيل Storage)</label>
              <select value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="input-field">
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold">الوصف الكامل</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="input-field" placeholder="تفاصيل الفعالية والاستخدام..." />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">الحجم / النوع الأول</label>
              <input value={variantLabel} onChange={(e) => setVariantLabel(e.target.value)} className="input-field" placeholder="1 لتر" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">رمز الصنف (SKU)</label>
              <input value={sku} onChange={(e) => setSku(e.target.value)} dir="ltr" className="input-field text-right" placeholder="YAS-NEW-1L" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">سعر البيع (د.ل)</label>
              <input type="number" step="0.5" value={price} onChange={(e) => setPrice(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">التكلفة (د.ل — للإدارة فقط)</label>
              <input type="number" step="0.5" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">المخزون الإلكتروني الابتدائي</label>
              <input type="number" value={onlineStock} onChange={(e) => setOnlineStock(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">مرجع مخزون المحل (منفصل)</label>
              <input type="number" value={shopStockRef} onChange={(e) => setShopStockRef(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">حد تنبيه المخزون المنخفض</label>
              <input type="number" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} className="input-field" />
            </div>
            <label className="flex items-center gap-2 pt-6 text-sm text-ink-secondary cursor-pointer">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4 accent-brand-800" />
              <span>إظهار ضمن المنتجات المختارة</span>
            </label>
          </div>

          {formError && <p className="rounded-lg bg-danger-bg px-3 py-2 text-xs text-danger">{formError}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary text-sm">
              إلغاء
            </button>
            <button type="submit" className="btn-primary text-sm">
              حفظ المنتج والمخزون الإلكتروني
            </button>
          </div>
        </form>
      )}

      {/* Edit Modal-like Inline Card */}
      {editing && (
        <form onSubmit={handleSaveEdit} className="card-surface border-brand-600 bg-brand-50/50 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-brand-950">تعديل بيانات وسعر المنتج</h2>
            <button type="button" onClick={() => setEditing(null)} className="p-1 text-ink-muted hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">اسم المنتج</label>
              <input
                value={editing.productName}
                onChange={(e) => setEditing({ ...editing, productName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">سعر البيع (د.ل)</label>
              <input
                type="number"
                step="0.5"
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">التكلفة (د.ل)</label>
              <input
                type="number"
                step="0.5"
                value={editing.costPrice}
                onChange={(e) => setEditing({ ...editing, costPrice: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary text-xs">
              إلغاء
            </button>
            <button type="submit" className="btn-primary text-xs">
              حفظ التعديل
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="card-surface overflow-x-auto">
        <table className="w-full min-w-[780px] text-right text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-xs text-ink-muted">
              <th className="px-4 py-3 font-semibold">المنتج</th>
              <th className="px-4 py-3 font-semibold">الحجم / SKU</th>
              <th className="px-4 py-3 font-semibold">سعر البيع</th>
              <th className="px-4 py-3 font-semibold">التكلفة</th>
              <th className="px-4 py-3 font-semibold">هامش الربح</th>
              <th className="px-4 py-3 font-semibold">المتاح إلكترونيًا</th>
              <th className="px-4 py-3 font-semibold">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {db.products.flatMap((product) =>
              product.variants.map((variant) => {
                const margin = variant.price - variant.costPrice;
                const marginPct = variant.price > 0 ? Math.round((margin / variant.price) * 100) : 0;
                const available = getAvailableStock(variant);
                return (
                  <tr key={variant.id} className="hover:bg-canvas/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={product.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover bg-canvas-subtle" />
                        <div className="min-w-0">
                          <div className="font-semibold text-ink">{product.name}</div>
                          <div className="text-xs text-ink-muted">
                            {db.categories.find((c) => c.id === product.categoryId)?.name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{variant.label}</div>
                      <div className="font-mono text-[11px] text-ink-muted">{variant.sku}</div>
                    </td>
                    <td className="tabular-nums px-4 py-3 font-bold text-brand-900">{formatLYD(variant.price)}</td>
                    <td className="tabular-nums px-4 py-3 text-ink-secondary">{formatLYD(variant.costPrice)}</td>
                    <td className="tabular-nums px-4 py-3 text-xs font-semibold text-ok">
                      {formatLYD(margin)} ({marginPct}%)
                    </td>
                    <td className="tabular-nums px-4 py-3 font-semibold text-ink">{available}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            productId: product.id,
                            variantId: variant.id,
                            productName: product.name,
                            price: String(variant.price),
                            costPrice: String(variant.costPrice),
                          })
                        }
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>تعديل السعر</span>
                      </button>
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
