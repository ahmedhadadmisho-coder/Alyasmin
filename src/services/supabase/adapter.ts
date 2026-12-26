import { getSupabaseClient } from '../../lib/supabase/client';

/**
 * Production Supabase adapter placeholder.
 *
 * Intentionally contains ZERO guessed SQL column names, table queries, or RPC signatures.
 * Once the read-only schema audit in docs/SUPABASE_AUDIT_GUIDE.md is executed and reviewed,
 * bind each domain operation here directly to verified PostgreSQL tables and RPCs:
 *   - create_customer_order
 *   - cancel_customer_order
 *   - admin_complete_delivery
 *   - admin_update_order_status
 *   - admin_reschedule_order
 *   - admin_set_online_stock
 *   - admin_initialize_online_stock
 *   - admin_create_product_with_variant
 */
export function ensureSupabaseReady() {
  return getSupabaseClient();
}

export const SUPABASE_BINDING_ERROR =
  'لم تُربط استعلامات Supabase بعد لأن المخطط الفعلي للجداول والدوال يحتاج إلى مراجعة أولًا عبر docs/SUPABASE_AUDIT_GUIDE.md. ' +
  'لن يخمّن التطبيق أي أسماء أعمدة أو دوال حرصًا على سلامة قاعدة البيانات.';
