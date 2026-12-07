import { createClient } from '@supabase/supabase-js';

const configuredSupabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL || import.meta.env.SUPABASE_URL) as string | undefined;
const configuredSupabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.SUPABASE_ANON_KEY) as string | undefined;
const previewSupabaseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';

export const supabase = createClient(
  configuredSupabaseUrl || previewSupabaseUrl,
  configuredSupabaseAnonKey || 'preview-only-key',
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
);

export interface Creator {
  id: string;
  display_name: string;
  handle: string;
  email: string;
  onboarding_progress: number;
  stage: 'Pre-Onboarding' | 'Trial' | 'Active' | 'Paused';
  created_at: string;
}

export type CreatorStage = Creator['stage'];

export const STAGES: CreatorStage[] = ['Pre-Onboarding', 'Trial', 'Active', 'Paused'];

export const STAGE_DOT_CLASS: Record<CreatorStage, string> = {
  'Pre-Onboarding': 'bg-[#888888]',
  'Trial': 'bg-amber-400',
  'Active': 'bg-emerald-400',
  'Paused': 'bg-red-400',
};

export const STAGE_PILL_CLASS: Record<CreatorStage, string> = {
  'Pre-Onboarding': 'border-white/15 bg-white/5 text-[#888888]',
  'Trial': 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  'Active': 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  'Paused': 'border-red-400/30 bg-red-400/10 text-red-300',
};
