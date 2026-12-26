# دليل فحص مخطط قاعدة بيانات Supabase (للقراءة فقط)

هذا الدليل مخصص لفحص قاعدة البيانات الحالية على **Supabase** **دون أي تعديل أو حذف أو كتابة**، قبل ربط محوّل الإنتاج (`src/services/supabase/adapter.ts`).

> **تحذير أمني:** لا تُرسل مفتاح `service_role` ولا تُصدّر بيانات عملاء أو أرقام هواتف أو كلمات مرور. نحتاج فقط **أسماء الجداول والأعمدة والدوال وسياسات الأمان (الهيكل فقط)**.

---

## الخطوة 1: استعلامات قراءة فقط (تُنفَّذ داخل SQL Editor في Supabase)

### 1.1 جميع الجداول والأعمدة وأنواع البيانات
```sql
SELECT
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;
```

### 1.2 العلاقات (Foreign Keys) والمفاتيح الأساسية
```sql
SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
LEFT JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE')
ORDER BY tc.table_name, tc.constraint_type;
```

### 1.3 القيم المسموحة للحالات (Enums)
```sql
SELECT
  t.typname AS enum_name,
  e.enumlabel AS enum_value
FROM pg_type t
JOIN pg_enum e ON t.oid = e.enumtypid
JOIN pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = 'public'
ORDER BY t.typname, e.enumsortorder;
```

### 1.4 الدوال المخزنة (RPC Functions) وتوقيعاتها فقط
```sql
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type,
  p.prosecdef AS security_definer
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname;
```

### 1.5 سياسات الأمان (RLS Policies)
```sql
SELECT
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

### 1.6 حالة Storage Buckets (إن وُجدت)
```sql
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
ORDER BY name;
```

---

## الخطوة 2: التحقق من إعدادات المصادقة (Supabase Auth)

عند المراجعة في لوحة تحكم Supabase (`Authentication -> Providers`):
- هل **Phone** مفعّل؟ وهل يوجد مزود SMS أو هل يُستخدم أسلوب آخر (مثل بريد داخلي مشتق من رقم الهاتف)؟
- كيف يُعرَّف حساب المدير الوحيد داخل `RLS` (هل عبر `app_metadata`، أم جدول `profiles` / `user_roles`، أم دالة مثل `is_admin()`)؟

---

## الخطوة 3: الربط الآمن بعد المراجعة

1. انسخ `.env.example` إلى `.env.local` محليًا (لا يُرفع إلى GitHub).
2. أضف `VITE_SUPABASE_URL` والمفتاح العام `VITE_SUPABASE_ANON_KEY` فقط، ثم أضف `VITE_DATA_MODE=supabase`.
3. لا تضع `service_role` في أي متغير يبدأ بـ `VITE_` أو في مستودع الكود.
4. تُختبر دوال مثل `admin_create_product_with_variant` أولًا على بيئة تجريبية منفصلة (Staging) قبل استخدامها على الإنتاج.
