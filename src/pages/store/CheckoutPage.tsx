import { Banknote, CalendarClock, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { computeDeliveryFee, formatLYD } from '../../lib/format';
import { addressSchema } from '../../lib/validation';
import { trackEvent } from '../../services/analytics';

export function CheckoutPage() {
  const { db, cart, cartSubtotal, customerSession, addAddress, placeOrder } = useStore();
  const navigate = useNavigate();

  const myAddresses = db.addresses.filter((a) => a.customerId === customerSession?.id);
  const activeZones = db.deliveryZones.filter((z) => z.isActive);
  const availableSlots = db.deliverySlots.filter((s) => s.isActive && s.reservedCount < s.capacity);

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    myAddresses.find((a) => a.isDefault)?.id ?? myAddresses[0]?.id ?? '',
  );
  const [selectedSlotId, setSelectedSlotId] = useState<string>(availableSlots[0]?.id ?? '');
  const [notes, setNotes] = useState('');
  const [showNewAddress, setShowNewAddress] = useState(myAddresses.length === 0);
  const [addrLabel, setAddrLabel] = useState('البيت');
  const [addrZoneId, setAddrZoneId] = useState(activeZones[0]?.id ?? '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cart.length > 0) {
      trackEvent('checkout_start', { itemCount: cart.reduce((sum, i) => sum + i.quantity, 0) });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="card-surface p-10">
          <h1 className="text-2xl font-bold text-brand-950">سلتك فارغة حاليًا</h1>
          <p className="mt-2 text-sm text-ink-muted">أضف منتجات للسلة أولًا قبل إتمام الطلب.</p>
          <Link to="/products" className="btn-primary mt-6">
            تصفح المنتجات
          </Link>
        </div>
      </div>
    );
  }

  const chosenAddress = myAddresses.find((a) => a.id === selectedAddressId);
  const zoneForFee = showNewAddress
    ? activeZones.find((z) => z.id === addrZoneId)
    : activeZones.find((z) => z.id === chosenAddress?.zoneId);

  const { deliveryFee, freeDeliveryApplied } = computeDeliveryFee(
    cartSubtotal,
    zoneForFee?.fee ?? 0,
    db.settings.freeDeliveryThreshold,
  );
  const total = Number((cartSubtotal + deliveryFee).toFixed(2));

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      let finalAddressId = selectedAddressId;

      if (showNewAddress || !finalAddressId) {
        const parsed = addressSchema.safeParse({
          label: addrLabel,
          zoneId: addrZoneId,
          streetDetails: addrStreet,
          landmark: addrLandmark,
          isDefault: myAddresses.length === 0,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'يرجى استكمال بيانات العنوان.');
          return;
        }
        const saved = addAddress(parsed.data);
        finalAddressId = saved.id;
      }

      if (!selectedSlotId) {
        setError('يرجى اختيار موعد التوصيل المناسب.');
        return;
      }

      const { order } = placeOrder(finalAddressId, selectedSlotId, notes);
      navigate(`/orders/${order.orderNumber}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تأكيد الطلب.');
    }
  };

  return (
    <div className="animate-fade-rise mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-3xl font-bold text-brand-950">إتمام الطلب</h1>

      <form onSubmit={handleConfirm} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Address Selection */}
          <section className="card-surface p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-brand-950">
                <MapPin className="h-5 w-5 text-brand-800" />
                <span>1. عنوان التوصيل (طرابلس)</span>
              </h2>
              {myAddresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowNewAddress((v) => !v)}
                  className="text-xs font-semibold text-brand-800 hover:underline"
                >
                  {showNewAddress ? 'اختيار من العناوين المحفوظة' : '+ إضافة عنوان جديد'}
                </button>
              )}
            </div>

            {!showNewAddress && myAddresses.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {myAddresses.map((addr) => {
                  const zone = db.deliveryZones.find((z) => z.id === addr.zoneId);
                  const selected = addr.id === selectedAddressId;
                  return (
                    <label
                      key={addr.id}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        selected ? 'border-brand-800 bg-brand-50/70 ring-1 ring-brand-800' : 'border-line bg-canvas hover:border-brand-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selected}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="sr-only"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-ink">{addr.label}</span>
                        <span className="tabular-nums text-xs font-semibold text-brand-800">
                          {zone?.name} · {formatLYD(zone?.fee ?? 0)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-ink-secondary">{addr.streetDetails}</p>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-label" className="mb-1 block text-xs font-semibold text-ink">
                    وصف العنوان
                  </label>
                  <input
                    id="chk-label"
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="البيت / العمل"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="chk-zone" className="mb-1 block text-xs font-semibold text-ink">
                    المنطقة داخل طرابلس
                  </label>
                  <select
                    id="chk-zone"
                    value={addrZoneId}
                    onChange={(e) => setAddrZoneId(e.target.value)}
                    className="input-field"
                  >
                    {activeZones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name} ({formatLYD(zone.fee)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="chk-street" className="mb-1 block text-xs font-semibold text-ink">
                    الشارع ورقم المبنى
                  </label>
                  <input
                    id="chk-street"
                    type="text"
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="مثال: شارع الزاوية، عمارة 4، شقة 2"
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="chk-landmark" className="mb-1 block text-xs font-semibold text-ink">
                    أقرب معلم (اختياري)
                  </label>
                  <input
                    id="chk-landmark"
                    type="text"
                    value={addrLandmark}
                    onChange={(e) => setAddrLandmark(e.target.value)}
                    placeholder="أقرب نقطة دالة للمندوب"
                    className="input-field"
                  />
                </div>
              </div>
            )}
          </section>

          {/* 2. Delivery Slot */}
          <section className="card-surface p-6">
            <h2 className="mb-4 inline-flex items-center gap-2 text-lg font-bold text-brand-950">
              <CalendarClock className="h-5 w-5 text-brand-800" />
              <span>2. اختيار موعد التوصيل</span>
            </h2>
            {availableSlots.length === 0 ? (
              <p className="text-sm text-danger">جميع مواعيد التوصيل ممتلئة حاليًا. تواصل مع إدارة المتجر.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {availableSlots.map((slot) => {
                  const selected = slot.id === selectedSlotId;
                  const remaining = slot.capacity - slot.reservedCount;
                  return (
                    <label
                      key={slot.id}
                      className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                        selected ? 'border-brand-800 bg-brand-50/70 ring-1 ring-brand-800' : 'border-line bg-canvas hover:border-brand-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name="slot"
                        checked={selected}
                        onChange={() => setSelectedSlotId(slot.id)}
                        className="sr-only"
                      />
                      <div className="text-sm font-bold text-ink">{slot.dateLabel}</div>
                      <div className="mt-0.5 text-xs text-ink-secondary">{slot.timeWindow}</div>
                      <div className="mt-2 text-[11px] font-medium text-brand-800">
                        متبقي {remaining} طلبات
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. Payment Method & Notes */}
          <section className="card-surface p-6">
            <h2 className="mb-4 inline-flex items-center gap-2 text-lg font-bold text-brand-950">
              <Banknote className="h-5 w-5 text-brand-800" />
              <span>3. طريقة الدفع والملاحظات</span>
            </h2>
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-800" />
              <div>
                <div className="text-sm font-bold text-brand-950">الدفع عند الاستلام (نقدًا — دينار ليبي)</div>
                <p className="text-xs text-ink-secondary">
                  لن تُخصَم الكمية من المخزون الأساسي إلا بعد استلام الطلب وتأكيد التحصيل مع المندوب.
                </p>
              </div>
            </div>

            <label htmlFor="chk-notes" className="mb-1 block text-xs font-semibold text-ink">
              ملاحظات للمندوب أو المتجر (اختياري)
            </label>
            <textarea
              id="chk-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: يرجى الاتصال قبل الوصول بعشر دقائق."
              className="input-field resize-none"
            />
          </section>
        </div>

        {/* Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="card-surface sticky top-24 p-6">
            <h2 className="mb-4 text-lg font-bold text-brand-950">مراجعة الطلب</h2>
            <div className="mb-4 max-h-60 space-y-2.5 overflow-y-auto border-b border-line pb-4">
              {cart.map((item) => {
                const product = db.products.find((p) => p.id === item.productId);
                const variant = product?.variants.find((v) => v.id === item.variantId);
                if (!product || !variant) return null;
                return (
                  <div key={item.variantId} className="flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-ink">{product.name}</div>
                      <div className="text-ink-muted">
                        {variant.label} × {item.quantity}
                      </div>
                    </div>
                    <span className="tabular-nums shrink-0 font-bold text-ink">
                      {formatLYD(variant.price * item.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-ink-secondary">
                <span>المجموع الفرعي</span>
                <span className="tabular-nums font-semibold text-ink">{formatLYD(cartSubtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <span>رسوم التوصيل {zoneForFee ? `(${zoneForFee.name})` : ''}</span>
                <span className="tabular-nums font-semibold text-ok">
                  {freeDeliveryApplied ? 'مجاني' : formatLYD(deliveryFee)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-3 text-lg font-bold text-brand-950">
                <span>الإجمالي المطلوب</span>
                <span className="tabular-nums">{formatLYD(total)}</span>
              </div>
            </div>

            {error && <p className="mt-4 rounded-lg bg-danger-bg px-3 py-2 text-xs font-medium text-danger">{error}</p>}

            <button type="submit" className="btn-primary mt-5 w-full py-3.5 text-sm">
              تأكيد الطلب وحجز الكمية
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-700" />
              <span>تصدر فاتورة مجمدة تحفظ الأسعار وقت الطلب</span>
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
