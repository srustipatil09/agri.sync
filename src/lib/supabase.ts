import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export async function ensureAnonymousSession() {
  if (!supabase) {
    return { configured: false as const, session: null, error: null }
  }

  const { data: existing } = await supabase.auth.getSession()
  if (existing.session) {
    return { configured: true as const, session: existing.session, error: null }
  }

  const { data, error } = await supabase.auth.signInAnonymously()
  if (error) {
    return { configured: true as const, session: null, error }
  }
  return { configured: true as const, session: data.session, error: null }
}
