import { supabase, isSupabaseConfigured } from './supabase'

export async function getCurrentSession() {
  if (!isSupabaseConfigured) return { session: null, error: new Error('Supabase is not configured') }
  const { data, error } = await supabase.auth.getSession()
  return { session: data.session, error }
}

export async function signInWithPassword(email, password) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured')
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signOut() {
  if (!isSupabaseConfigured) return
  return supabase.auth.signOut()
}
