import { z } from 'zod';

/**
 * Normalizes Libyan mobile numbers into standard 10-digit local format (09XXXXXXXX).
 */
export function normalizeLibyanPhone(raw: string): string {
  const digitsOnly = raw.replace(/[\s\-()]/g, '').trim();
  if (digitsOnly.startsWith('+218')) {
    return `0${digitsOnly.slice(4)}`;
  }
  if (digitsOnly.startsWith('00218')) {
    return `0${digitsOnly.slice(5)}`;
  }
  if (digitsOnly.startsWith('218') && digitsOnly.length === 12) {
    return `0${digitsOnly.slice(3)}`;
  }
  if (/^9[1-5]\d{7}$/.test(digitsOnly)) {
    return `0${digitsOnly}`;
  }
  return digitsOnly;
}

export const libyanPhoneSchema = z
  .string()
  .transform(normalizeLibyanPhone)
  .refine((val) => /^09[1-5]\d{7}$/.test(val), {
    message: 'أدخل رقم هاتف ليبي صحيح (مثال: 0912345678)',
  });

export const customerLoginSchema = z.object({
  phone: libyanPhoneSchema,
  password: z.string().min(6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'),
});

export const customerRegisterSchema = z.object({
  fullName: z.string().trim().min(3, 'الاسم الكامل يجب أن يكون 3 أحرف على الأقل'),
  phone: libyanPhoneSchema,
  password: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('أدخل بريدًا إلكترونيًا إداريًا صحيحًا'),
  password: z.string().min(6, 'أدخل كلمة مرور صالحة (6 أحرف على الأقل)'),
});

export const addressSchema = z.object({
  label: z.string().trim().min(2, 'أدخل وصفًا قصيرًا للعنوان (مثال: البيت)'),
  zoneId: z.string().min(1, 'اختر منطقة التوصيل داخل طرابلس'),
  streetDetails: z.string().trim().min(5, 'أدخل تفاصيل الشارع أو رقم المبنى'),
  landmark: z.string().trim().optional(),
  isDefault: z.boolean().default(false),
});

export const createProductWithVariantSchema = z.object({
  name: z.string().trim().min(3, 'اسم المنتج يجب أن يكون 3 أحرف على الأقل'),
  shortDescription: z.string().trim().min(5, 'أدخل وصفًا مختصرًا للمنتج'),
  description: z.string().trim().min(10, 'أدخل وصفًا واضحًا للمنتج'),
  usageNote: z.string().trim().optional(),
  categoryId: z.string().min(1, 'اختر التصنيف'),
  brandId: z.string().min(1, 'اختر العلامة التجارية'),
  imageUrl: z.string().trim().min(1, 'أدخل رابط أو مسار الصورة'),
  featured: z.boolean().default(false),
  variantLabel: z.string().trim().min(2, 'أدخل الحجم أو النوع (مثال: 1 لتر)'),
  sku: z.string().trim().min(3, 'أدخل رمز الصنف (SKU)'),
  price: z.number().positive('سعر البيع يجب أن يكون أكبر من صفر'),
  costPrice: z.number().min(0, 'التكلفة لا يمكن أن تكون سالبة'),
  onlineStock: z.number().int().min(0, 'المخزون الإلكتروني يجب أن يكون رقمًا صحيحًا غير سالب'),
  shopStockRef: z.number().int().min(0, 'مرجع مخزون المحل يجب أن يكون غير سالب'),
  lowStockThreshold: z.number().int().min(0, 'حد التنبيه يجب أن يكون غير سالب'),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'اكتب رأيك في المنتج (5 أحرف على الأقل)').max(400, 'التعليق طويل جدًا'),
});
