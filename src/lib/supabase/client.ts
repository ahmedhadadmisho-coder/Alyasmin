import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { appEnv } from '../../config/env';

/**
 * Security guard: prevents accidentally shipping a privileged service_role key
 * into the public browser bundle.
 */
export function assertSafePublicSupabaseKey(key: string): void {
  const trimmed = key.trim();
  if (!trimmed) {
    throw new Error('مفتاح Supabase العام غير محدد.');
  }

  if (trimmed.startsWith('sb_secret_')) {
    throw new Error('خطأ أمني: تم اكتشاف مفتاح سري (sb_secret) في الواجهة الأمامية. استخدم المفتاح العام فقط.');
  }

  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const json = JSON.parse(atob(padded)) as { role?: string };
      if (json.role === 'service_role') {
        throw new Error(
          'خطأ أمني: يمنع منعًا باتًا استخدام مفتاح service_role داخل الواجهة الأمامية. استخدم anon/publishable key فقط.',
        );
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('خطأ أمني:')) {
        throw error;
      }
      // Ignore malformed JWT payloads so Supabase SDK can reject invalid keys naturally.
    }
  }
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!appEnv.isSupabaseConfigured) {
    throw new Error(
      'اتصال Supabase غير مفعّل بعد. راجع .env.example و docs/SUPABASE_AUDIT_GUIDE.md قبل تفعيل وضع Supabase.',
    );
  }

  assertSafePublicSupabaseKey(appEnv.supabaseAnonKey);

  if (!cachedClient) {
    cachedClient = createClient(appEnv.supabaseUrl, appEnv.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return cachedClient;
}
