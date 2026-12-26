import { MapPin, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { formatLYD } from '../../lib/format';
import { addressSchema } from '../../lib/validation';

export function AddressesPage() {
  const { db, customerSession, addAddress, deleteAddress } = useStore();
  const activeZones = db.deliveryZones.filter((z) => z.isActive);
  const myAddresses = db.addresses.filter((a) => a.customerId === customerSession?.id);

  const [label, setLabel] = useState('البيت');
  const [zoneId, setZoneId] = useState(activeZones[0]?.id ?? '');
  const [streetDetails, setStreetDetails] = useState('');
  const [landmark, setLandmark] = useState('');
  const [isDefault, setIsDefault] = useState(myAddresses.length === 0);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = addressSchema.safeParse({ label, zoneId, streetDetails, landmark, isDefault });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'يرجى التحقق من بيانات العنوان.');
      return;
    }
    setError(null);
    addAddress(parsed.data);
    setStreetDetails('');
    setLandmark('');
    setIsDefault(false);
  };

  return (
    <div className="animate-fade-rise mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brand-950">عناوين التوصيل في طرابلس</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            أضف عناوينك داخل طرابلس لتسريع إتمام الطلب وحساب رسوم التوصيل بدقة.
          </p>
        </div>
        <Link to="/orders" className="btn-secondary text-sm">
          الانتقال إلى طلباتي
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {myAddresses.length === 0 ? (
            <div className="card-surface p-10 text-center">
              <MapPin className="mx-auto mb-3 h-8 w-8 text-ink-muted/60" />
              <h2 className="text-base font-bold text-ink">لا توجد عناوين محفوظة بعد</h2>
              <p className="mt-1 text-sm text-ink-muted">أضف عنوانك الأول من النموذج المجاور.</p>
            </div>
          ) : (
            myAddresses.map((addr) => {
              const zone = db.deliveryZones.find((z) => z.id === addr.zoneId);
              return (
                <div key={addr.id} className="card-surface flex items-start justify-between gap-4 p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-brand-950">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
                          افتراضي
                        </span>
                      )}
                      {zone && (
                        <span className="tabular-nums rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] text-ink-secondary">
                          {zone.name} · {formatLYD(zone.fee)}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-ink-secondary">{addr.streetDetails}</p>
                    {addr.landmark && <p className="mt-1 text-xs text-ink-muted">أقرب معلم: {addr.landmark}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAddress(addr.id)}
                    className="rounded-lg p-2 text-ink-muted hover:bg-danger-bg hover:text-danger"
                    aria-label="حذف العنوان"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleAdd} className="card-surface h-fit space-y-4 p-6 lg:col-span-5">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-brand-950">
            <Plus className="h-4 w-4 text-brand-800" />
            <span>إضافة عنوان جديد</span>
          </h2>

          <div>
            <label htmlFor="addr-label" className="mb-1 block text-xs font-semibold text-ink">
              اسم العنوان
            </label>
            <input
              id="addr-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="البيت / العمل"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="addr-zone" className="mb-1 block text-xs font-semibold text-ink">
              المنطقة (طرابلس)
            </label>
            <select
              id="addr-zone"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              className="input-field"
            >
              {activeZones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name} — رسوم التوصيل {formatLYD(zone.fee)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="addr-street" className="mb-1 block text-xs font-semibold text-ink">
              تفاصيل الشارع والمبنى
            </label>
            <input
              id="addr-street"
              type="text"
              value={streetDetails}
              onChange={(e) => setStreetDetails(e.target.value)}
              placeholder="مثال: شارع الجمهورية، مبنى 12، الدور الأول"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="addr-landmark" className="mb-1 block text-xs font-semibold text-ink">
              أقرب معلم (اختياري)
            </label>
            <input
              id="addr-landmark"
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="مثال: قرب مسجد أو صيدلية معروفة"
              className="input-field"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded accent-brand-800"
            />
            <span>تعيين كعنوان افتراضي</span>
          </label>

          {error && <p className="rounded-lg bg-danger-bg px-3 py-2 text-xs text-danger">{error}</p>}

          <button type="submit" className="btn-primary w-full py-2.5 text-sm">
            حفظ العنوان
          </button>
        </form>
      </div>
    </div>
  );
}
