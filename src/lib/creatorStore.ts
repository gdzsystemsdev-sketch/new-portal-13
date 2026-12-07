import { supabase, type Creator } from '@/lib/supabase';

const LS_KEY = 'minicookies_creators';

/**
 * Stable id for the built-in sandbox creator. The Model Portal falls back to
 * it when no roster creator is selected, so preview pages are never blocked.
 */
export const SANDBOX_CREATOR_ID = 'sandbox-preview-model';

const LS_COLUMNS: (keyof Omit<Creator, 'id'>)[] = [
  'display_name',
  'handle',
  'email',
  'onboarding_progress',
  'stage',
  'created_at',
];

/**
 * Reads the localStorage creator roster. Rows are normalized so a partial
 * record never breaks rendering.
 */
function readLocal(): Creator[] {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((row) => row && typeof row === 'object' && typeof row.id === 'string' && row.id !== '')
      .map((row: Record<string, unknown>) => ({
        id: String(row.id),
        display_name: String(row.display_name ?? 'Unnamed Creator'),
        handle: String(row.handle ?? '@unknown'),
        email: String(row.email ?? ''),
        onboarding_progress:
          typeof row.onboarding_progress === 'number' ? row.onboarding_progress : 0,
        stage: row.stage === 'Trial' || row.stage === 'Active' || row.stage === 'Paused'
          ? row.stage
          : 'Pre-Onboarding',
        created_at: typeof row.created_at === 'string' ? row.created_at : new Date(0).toISOString(),
      }));
  } catch {
    return [];
  }
}

function writeLocal(creators: Creator[]) {
  try {
    window.localStorage.setItem(
      LS_KEY,
      JSON.stringify(creators.map((creator) => Object.fromEntries(LS_COLUMNS.map((col) => [col, creator[col]]))))
    );
  } catch {
    // Storage unavailable (private mode/quota) — keep going with in-memory state.
  }
}

export function isSupabaseConfigured(): boolean {
  const url = (import.meta.env.VITE_SUPABASE_URL || import.meta.env.SUPABASE_URL) as string | undefined;
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.SUPABASE_ANON_KEY) as
    | string
    | undefined;
  return Boolean(url && key);
}

function mergeRoster(remote: Creator[]): Creator[] {
  const local = readLocal();
  if (local.length === 0) return remote;
  const byId = new Map(remote.map((creator) => [creator.id, creator]));
  for (const creator of local) {
    const existing = byId.get(creator.id);
    if (existing) continue;
    byId.set(creator.id, creator);
  }
  return Array.from(byId.values()).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function loadCreators(): Promise<{ creators: Creator[]; source: 'supabase' | 'local' | 'merged' }> {
  if (!isSupabaseConfigured()) return { creators: readLocal(), source: 'local' };
  const { data, error } = await supabase.from('creators').select('*').order('created_at', { ascending: true });
  if (error || !data) return { creators: readLocal(), source: 'local' };
  const remote = data as Creator[];
  return { creators: mergeRoster(remote), source: remote.length > 0 ? 'supabase' : 'merged' };
}

export interface NewCreatorInput {
  display_name: string;
  handle: string;
  email: string;
  onboarding_progress: number;
  stage: Creator['stage'];
}

export async function insertCreator(input: NewCreatorInput): Promise<Creator | null> {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('creators').insert(input).select().single();
    if (!error && data) return data as Creator;
  }
  const creator: Creator = {
    id: 'local-' + (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)),
    created_at: new Date().toISOString(),
    ...input,
  };
  writeLocal([...readLocal(), creator]);
  return creator;
}

export async function updateCreator(
  id: string,
  patch: Partial<NewCreatorInput>
): Promise<Creator | null> {
  if (isSupabaseConfigured() && !id.startsWith('local-')) {
    const { data, error } = await supabase.from('creators').update(patch).eq('id', id).select().single();
    if (!error && data) return data as Creator;
  }
  const next = readLocal()
    .map((creator) => (creator.id === id ? { ...creator, ...patch } : creator))
    .find((creator) => creator.id === id);
  if (next) writeLocal(readLocal().filter((c) => c.id !== next.id).concat(next));
  return next ?? null;
}
