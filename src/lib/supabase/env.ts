/** Supabase 키가 없으면 데모 모드. 키는 env 로만 주입 (.env.local / Vercel 환경변수) */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const isSupabaseConfigured = () => Boolean(supabaseUrl && supabaseAnonKey);
