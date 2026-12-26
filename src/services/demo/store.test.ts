import { describe, expect, it } from 'vitest';
import { computeDeliveryFee, getAvailableStock } from '../../lib/format';
import { assertSafePublicSupabaseKey } from '../../lib/supabase/client';
import { libyanPhoneSchema, normalizeLibyanPhone } from '../../lib/validation';
import { sanitizeEventPayload } from '../analytics';
import { createInitialDemoDatabase } from './seed';
import {
  cancelOrderTx,
  completeDeliveryTx,
  placeCustomerOrderTx,
  setOnlineStockTx,
  updateFreeDeliveryThresholdTx,
  updateProductPricingTx,
} from './store';
import type { CustomerAddress, UserProfile } from '../../types/domain';

const customer: UserProfile = {
  id: 'cust-0910000999',
  role: 'customer',
  fullName: 'عميل اختبار',
  phone: '0910000999',
  createdAt: new Date().toISOString(),
};

const otherCustomer: UserProfile = {
  id: 'cust-0920000888',
  role: 'customer',
  fullName: 'عميل آخر',
  phone: '0920000888',
  createdAt: new Date().toISOString(),
};

const sampleAddress: CustomerAddress = {
  id: 'addr-1',
  customerId: customer.id,
  label: 'البيت',
  zoneId: 'zone-andalus', // fee: 12 LYD
  streetDetails: 'شارع النخيل مبنى 10',
  isDefault: true,
};

describe('ALYASAMIN core business & security invariants', () => {
  it('reserves online stock on order creation WITHOUT deducting onlineStock or shopStockRef', () => {
    const db = createInitialDemoDatabase();
    const targetProduct = db.products.find((p) => p.id === 'prod-5')!;
    const before = targetProduct.variants[0];
    const initialOnline = before.onlineStock;
    const initialReserved = before.reservedStock;
    const initialShop = before.shopStockRef;

    const { db: afterDb, order, invoice } = placeCustomerOrderTx(db, {
      customer,
      cart: [{ productId: targetProduct.id, variantId: before.id, quantity: 3 }],
      address: sampleAddress,
      deliverySlotId: 'slot-4',
    });

    const afterVariant = afterDb.products.find((p) => p.id === 'prod-5')!.variants[0];
    expect(afterVariant.onlineStock).toBe(initialOnline);
    expect(afterVariant.shopStockRef).toBe(initialShop);
    expect(afterVariant.reservedStock).toBe(initialReserved + 3);
    expect(getAvailableStock(afterVariant)).toBe(initialOnline - (initialReserved + 3));
    expect(order.status).toBe('pending_review');
    expect(invoice.status).toBe('issued');
    expect(invoice.total).toBe(order.total);
  });

  it('deducts onlineStock and collects COD payment ONLY on completeDeliveryTx while leaving shopStockRef intact', () => {
    const db = createInitialDemoDatabase();
    const before = db.products.find((p) => p.id === 'prod-5')!.variants[0];
    const { db: reservedDb, order } = placeCustomerOrderTx(db, {
      customer,
      cart: [{ productId: 'prod-5', variantId: before.id, quantity: 2 }],
      address: sampleAddress,
      deliverySlotId: 'slot-4',
    });

    const deliveredDb = completeDeliveryTx(reservedDb, order.id, 'مدير المتجر');
    const after = deliveredDb.products.find((p) => p.id === 'prod-5')!.variants[0];
    const updatedOrder = deliveredDb.orders.find((o) => o.id === order.id)!;
    const updatedInvoice = deliveredDb.invoices.find((i) => i.invoiceNumber === order.invoiceNumber)!;

    expect(after.onlineStock).toBe(before.onlineStock - 2);
    expect(after.reservedStock).toBe(before.reservedStock);
    expect(after.shopStockRef).toBe(before.shopStockRef);
    expect(updatedOrder.status).toBe('delivered');
    expect(updatedOrder.paymentStatus).toBe('collected');
    expect(updatedInvoice.status).toBe('paid');
  });

  it('releases reservedStock and slot capacity on cancelOrderTx without deducting onlineStock', () => {
    const db = createInitialDemoDatabase();
    const before = db.products.find((p) => p.id === 'prod-5')!.variants[0];
    const slotBefore = db.deliverySlots.find((s) => s.id === 'slot-4')!.reservedCount;

    const { db: reservedDb, order } = placeCustomerOrderTx(db, {
      customer,
      cart: [{ productId: 'prod-5', variantId: before.id, quantity: 4 }],
      address: sampleAddress,
      deliverySlotId: 'slot-4',
    });

    const cancelledDb = cancelOrderTx(reservedDb, order.id, customer.fullName, false, customer.id);
    const after = cancelledDb.products.find((p) => p.id === 'prod-5')!.variants[0];
    const slotAfter = cancelledDb.deliverySlots.find((s) => s.id === 'slot-4')!.reservedCount;

    expect(after.onlineStock).toBe(before.onlineStock);
    expect(after.reservedStock).toBe(before.reservedStock);
    expect(slotAfter).toBe(slotBefore);
    expect(cancelledDb.orders.find((o) => o.id === order.id)!.status).toBe('cancelled');
  });

  it('keeps previously issued invoices frozen when product name or price is edited later', () => {
    const db = createInitialDemoDatabase();
    const variant = db.products.find((p) => p.id === 'prod-5')!.variants[0];
    const { db: afterOrderDb, invoice } = placeCustomerOrderTx(db, {
      customer,
      cart: [{ productId: 'prod-5', variantId: variant.id, quantity: 2 }],
      address: sampleAddress,
      deliverySlotId: 'slot-4',
    });

    const originalPrice = invoice.items[0].unitPrice;
    const originalName = invoice.items[0].productName;

    const repricedDb = updateProductPricingTx(
      afterOrderDb,
      'prod-5',
      variant.id,
      { productName: 'اسم منتج معدّل لاحقًا', price: originalPrice + 25, costPrice: 20 },
      'مدير المتجر',
    );

    const frozenInvoice = repricedDb.invoices.find((i) => i.invoiceNumber === invoice.invoiceNumber)!;
    expect(frozenInvoice.items[0].unitPrice).toBe(originalPrice);
    expect(frozenInvoice.items[0].productName).toBe(originalName);
    expect(frozenInvoice.total).toBe(invoice.total);
  });

  it('prevents overselling and prevents lowering onlineStock below reservedStock', () => {
    const db = createInitialDemoDatabase();
    const scarceVariant = db.products.find((p) => p.id === 'prod-9')!.variants.find((v) => v.id === 'var-9b')!;
    const available = getAvailableStock(scarceVariant);

    expect(() =>
      placeCustomerOrderTx(db, {
        customer,
        cart: [{ productId: 'prod-9', variantId: scarceVariant.id, quantity: available + 1 }],
        address: sampleAddress,
        deliverySlotId: 'slot-4',
      }),
    ).toThrow();

    const reservedVariant = db.products.find((p) => p.id === 'prod-1')!.variants[0]; // reservedStock = 2
    expect(() => setOnlineStockTx(db, reservedVariant.id, reservedVariant.reservedStock - 1, 'مدير')).toThrow();
  });

  it('applies free delivery threshold at default 500 LYD and reflects admin updates immediately', () => {
    expect(computeDeliveryFee(499, 12, 500)).toEqual({
      deliveryFee: 12,
      freeDeliveryApplied: false,
      remainingForFree: 1,
    });
    expect(computeDeliveryFee(500, 12, 500)).toEqual({
      deliveryFee: 0,
      freeDeliveryApplied: true,
      remainingForFree: 0,
    });

    const db = createInitialDemoDatabase();
    const updatedDb = updateFreeDeliveryThresholdTx(db, 600, 'مدير المتجر');
    expect(computeDeliveryFee(500, 12, updatedDb.settings.freeDeliveryThreshold).deliveryFee).toBe(12);
    expect(computeDeliveryFee(600, 12, updatedDb.settings.freeDeliveryThreshold).deliveryFee).toBe(0);
  });

  it('prevents one customer from cancelling another customer order', () => {
    const db = createInitialDemoDatabase();
    const variant = db.products.find((p) => p.id === 'prod-5')!.variants[0];
    const { db: afterOrderDb, order } = placeCustomerOrderTx(db, {
      customer,
      cart: [{ productId: 'prod-5', variantId: variant.id, quantity: 1 }],
      address: sampleAddress,
      deliverySlotId: 'slot-4',
    });

    expect(() => cancelOrderTx(afterOrderDb, order.id, otherCustomer.fullName, false, otherCustomer.id)).toThrow();
  });

  it('blocks accidental service_role or secret keys in frontend Supabase client', () => {
    const makeJwt = (payload: object) =>
      `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify(payload)).replace(/=+$/, '')}.signature`;

    expect(() => assertSafePublicSupabaseKey(makeJwt({ role: 'service_role' }))).toThrow();
    expect(() => assertSafePublicSupabaseKey('sb_secret_fake_test_value')).toThrow();
    expect(() => assertSafePublicSupabaseKey(makeJwt({ role: 'anon' }))).not.toThrow();
    expect(() => assertSafePublicSupabaseKey('sb_publishable_safe_example')).not.toThrow();
  });

  it('normalizes and validates Libyan mobile phone numbers', () => {
    expect(normalizeLibyanPhone('+218 91-234-5678')).toBe('0912345678');
    expect(normalizeLibyanPhone('00218923456789')).toBe('0923456789');
    expect(libyanPhoneSchema.parse('941234567')).toBe('0941234567');
    expect(libyanPhoneSchema.safeParse('0812345678').success).toBe(false);
  });

  it('sanitizes YASAMIN INTELLIGENCE analytics events from PII and phone patterns', () => {
    const clean = sanitizeEventPayload({
      productId: 'prod-1',
      query: '0912345678',
      phone: '0921112233',
      fullName: 'اسم شخص',
      address: 'طرابلس',
      email: 'test@example.com',
      categorySlug: 'laundry',
    });

    expect(clean).toEqual({
      productId: 'prod-1',
      query: '[redacted]',
      categorySlug: 'laundry',
    });
  });
});
