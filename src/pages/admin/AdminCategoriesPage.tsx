import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { generateSlug } from '../../lib/format';

export function AdminCategoriesPage() {
  const { db, adminUpsertCategory, adminUpsertBrand } = useStore();
  const [tab, setTab] = useState<'categories' | 'brands'>('categories');

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [brandName, setBrandName] = useState('');
  const [brandNote, setBrandNote] = useState('');

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) return;
    adminUpsertCategory({
      name: catName.trim(),
      slug: generateSlug(catName),
      description: catDesc.trim() || 'قسم منتجات نظافة منزلية مختارة.',
      imageUrl: '/images/cat-surfaces.jpg',
      sortOrder: db.categories.length + 1,
      isActive: true,
    });
    setCatName('');
    setCatDesc('');
  };

  const handleAddBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (brandName.trim().length < 2) return;
    adminUpsertBrand({
      name: brandName.trim(),
      slug: generateSlug(brandName),
      originNote: brandNote.trim() || undefined,
      isActive: true,
    });
    setBrandName('');
    setBrandNote('');
  };

  return (
    <div className="animate-fade-rise space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">التصنيفات والعلامات التجارية</h1>
        <p className="mt-1 text-sm text-ink-muted">نظّم أقسام المتجر والعلامات التجارية التي تظهر للعملاء.</p>
      </div>

      <div className="inline-flex rounded-xl border border-line bg-white p-1">
        <button
          type="button"
          onClick={() => setTab('categories')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'categories' ? 'bg-brand-800 text-white' : 'text-ink-secondary'
          }`}
        >
          التصنيفات ({db.categories.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('brands')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'brands' ? 'bg-brand-800 text-white' : 'text-ink-secondary'
          }`}
        >
          العلامات التجارية ({db.brands.length})
        </button>
      </div>

      {tab === 'categories' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8">
            {db.categories.map((cat) => (
              <div key={cat.id} className="card-surface flex items-center gap-3 p-4">
                <img src={cat.imageUrl} alt={cat.name} className="h-14 w-14 rounded-xl object-cover bg-canvas-subtle" />
                <div className="min-w-0">
                  <div className="font-bold text-ink">{cat.name}</div>
                  <div className="line-clamp-2 text-xs text-ink-muted">{cat.description}</div>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddCat} className="card-surface h-fit space-y-3 p-5 lg:col-span-4">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-950">
              <Plus className="h-4 w-4 text-brand-800" /> إضافة تصنيف جديد
            </h2>
            <input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="اسم التصنيف" className="input-field" />
            <textarea value={catDesc} onChange={(e) => setCatDesc(e.target.value)} rows={2} placeholder="وصف مختصر" className="input-field" />
            <button type="submit" className="btn-primary w-full text-sm">حفظ التصنيف</button>
          </form>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8">
            {db.brands.map((brand) => (
              <div key={brand.id} className="card-surface p-4">
                <div className="font-bold text-ink">{brand.name}</div>
                <div className="mt-1 text-xs text-ink-muted">{brand.originNote ?? 'علامة تجارية معتمدة'}</div>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddBrand} className="card-surface h-fit space-y-3 p-5 lg:col-span-4">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-950">
              <Plus className="h-4 w-4 text-brand-800" /> إضافة علامة تجارية
            </h2>
            <input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="اسم العلامة" className="input-field" />
            <input value={brandNote} onChange={(e) => setBrandNote(e.target.value)} placeholder="نبذة مختصرة (اختياري)" className="input-field" />
            <button type="submit" className="btn-primary w-full text-sm">حفظ العلامة التجارية</button>
          </form>
        </div>
      )}
    </div>
  );
}
