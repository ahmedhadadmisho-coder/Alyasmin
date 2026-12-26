import { CalendarClock, MapPin, Plus, Truck } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatLYD } from '../../lib/format';

export function AdminDeliveryPage() {
  const { db, adminUpdateFreeDeliveryThreshold, adminUpsertDeliveryZone, adminAddDeliverySlot } = useStore();

  const [thresholdInput, setThresholdInput] = useState(String(db.settings.freeDeliveryThreshold));
  const [zoneName, setZoneName] = useState('');
  const [zoneFee, setZoneFee] = useState('15');
  const [zoneEta, setZoneEta] = useState('60 - 120 دقيقة');

  const [slotDateLabel, setSlotDateLabel] = useState('غدًا');
  const [slotWindow, setSlotWindow] = useState('1:00 ظهرًا – 4:00 مساءً');
  const [slotCapacity, setSlotCapacity] = useState('10');

  const handleSaveThreshold = (e: React.FormEvent) => {
    e.preventDefault();
    adminUpdateFreeDeliveryThreshold(Number(thresholdInput));
  };

  const handleAddZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (zoneName.trim().length < 2) return;
    adminUpsertDeliveryZone({
      name: zoneName.trim(),
      fee: Math.max(0, Number(zoneFee)),
      estimatedTime: zoneEta.trim() || '60 - 120 دقيقة',
      isActive: true,
    });
    setZoneName('');
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotDateLabel.trim() || !slotWindow.trim()) return;
    adminAddDeliverySlot({
      dateISO: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      dateLabel: slotDateLabel.trim(),
      timeWindow: slotWindow.trim(),
      capacity: Math.max(1, Number(slotCapacity)),
      isActive: true,
    });
  };

  return (
    <div className="animate-fade-rise space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">مناطق ورسوم ومواعيد التوصيل</h1>
        <p className="mt-1 text-sm text-ink-muted">تحكم كامل في حد التوصيل المجاني ورسوم أحياء طرابلس وسعة المواعيد.</p>
      </div>

      {/* Free delivery threshold */}
      <form onSubmit={handleSaveThreshold} className="card-surface flex flex-wrap items-end gap-4 p-5">
        <div className="flex-1 min-w-60">
          <label htmlFor="free-threshold" className="mb-1.5 flex items-center gap-2 text-sm font-bold text-brand-950">
            <Truck className="h-4 w-4 text-brand-800" />
            <span>حد التوصيل المجاني داخل طرابلس (د.ل)</span>
          </label>
          <input
            id="free-threshold"
            type="number"
            min="0"
            value={thresholdInput}
            onChange={(e) => setThresholdInput(e.target.value)}
            className="input-field tabular-nums max-w-xs"
          />
          <p className="mt-1 text-xs text-ink-muted">
            القيمة الافتراضية المعتمدة 500 د.ل، وأي تعديل يظهر فورًا في السلة وصفحة إتمام الطلب.
          </p>
        </div>
        <button type="submit" className="btn-primary text-sm">
          حفظ الحد الجديد
        </button>
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Zones */}
        <section className="card-surface p-5 space-y-4">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-brand-950">
            <MapPin className="h-4 w-4 text-brand-800" />
            <span>مناطق طرابلس ورسومها ({db.deliveryZones.length})</span>
          </h2>
          <div className="divide-y divide-line">
            {db.deliveryZones.map((zone) => (
              <div key={zone.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <div className="font-semibold text-ink">{zone.name}</div>
                  <div className="text-xs text-ink-muted">{zone.estimatedTime}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums font-bold text-brand-900">{formatLYD(zone.fee)}</span>
                  <button
                    type="button"
                    onClick={() => adminUpsertDeliveryZone({ ...zone, isActive: !zone.isActive })}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                      zone.isActive ? 'bg-ok-bg text-ok' : 'bg-danger-bg text-danger'
                    }`}
                  >
                    {zone.isActive ? 'مفعّلة' : 'موقوفة'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddZone} className="grid gap-2 border-t border-line pt-4 sm:grid-cols-3">
            <input value={zoneName} onChange={(e) => setZoneName(e.target.value)} placeholder="اسم المنطقة" className="input-field text-xs" />
            <input type="number" value={zoneFee} onChange={(e) => setZoneFee(e.target.value)} placeholder="الرسوم د.ل" className="input-field text-xs" />
            <button type="submit" className="btn-primary px-3 py-2 text-xs">
              <Plus className="h-3.5 w-3.5" /> إضافة منطقة
            </button>
            <input value={zoneEta} onChange={(e) => setZoneEta(e.target.value)} placeholder="الوقت المتوقع" className="input-field text-xs sm:col-span-3" />
          </form>
        </section>

        {/* Delivery Slots */}
        <section className="card-surface p-5 space-y-4">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-brand-950">
            <CalendarClock className="h-4 w-4 text-brand-800" />
            <span>مواعيد التوصيل وسعتها ({db.deliverySlots.length})</span>
          </h2>
          <div className="divide-y divide-line">
            {db.deliverySlots.map((slot) => (
              <div key={slot.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <div className="font-semibold text-ink">{slot.dateLabel}</div>
                  <div className="text-xs text-ink-muted">{slot.timeWindow}</div>
                </div>
                <span className="tabular-nums rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-900">
                  {slot.reservedCount} / {slot.capacity} محجوز
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddSlot} className="grid gap-2 border-t border-line pt-4 sm:grid-cols-3">
            <input value={slotDateLabel} onChange={(e) => setSlotDateLabel(e.target.value)} placeholder="اليوم (مثال: غدًا)" className="input-field text-xs" />
            <input value={slotWindow} onChange={(e) => setSlotWindow(e.target.value)} placeholder="الفترة الزمنية" className="input-field text-xs" />
            <input type="number" min="1" value={slotCapacity} onChange={(e) => setSlotCapacity(e.target.value)} placeholder="السعة" className="input-field text-xs" />
            <button type="submit" className="btn-primary text-xs sm:col-span-3">
              <Plus className="h-3.5 w-3.5" /> إضافة موعد توصيل
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
