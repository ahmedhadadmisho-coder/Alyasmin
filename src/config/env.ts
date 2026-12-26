export type DataMode = 'demo' | 'supabase';

export interface AppEnv {
  supabaseUrl: string;
  supabaseAnonKey: string;
  dataMode: DataMode;
  isSupabaseConfigured: boolean;
}

const rawUrl = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const rawMode = (import.meta.env?.VITE_DATA_MODE as string | undefined)?.trim().toLowerCase() ?? '';

const isPlaceholderUrl =
  rawUrl === '' || rawUrl.includes('example-project.supabase.co') || rawUrl.includes('your-project');
const isPlaceholderKey =
  rawAnonKey === '' || rawAnonKey.includes('your-public-anon') || rawAnonKey.includes('your-supabase');

export const isSupabaseConfigured = !isPlaceholderUrl && !isPlaceholderKey;

/**
 * Only switches to real Supabase mode when explicitly configured with non-placeholder public values.
 * When env vars are absent during local UI development/review, runs in clearly labeled 'demo' mode.
 */
export const dataMode: DataMode =
  rawMode === 'supabase' ? 'supabase' : isSupabaseConfigured ? 'supabase' : 'demo';

export const appEnv: AppEnv = {
  supabaseUrl: rawUrl,
  supabaseAnonKey: rawAnonKey,
  dataMode,
  isSupabaseConfigured,
};
