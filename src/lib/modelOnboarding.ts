import { supabase } from '@/lib/supabase';
import { SANDBOX_CREATOR_ID } from '@/lib/creatorStore';

export const SETUP_PATHS = ['new_accounts', 'existing_accounts', 'hybrid'] as const;
export type SetupPath = (typeof SETUP_PATHS)[number];

export interface UploadedFile {
  name: string;
  type: string;
  size: number;
  content: string;
}

export interface ModelOnboardingState {
  id: string;
  creator_id: string;
  setup_path: SetupPath | '';
  stage_name: string;
  handle: string;
  country: string;
  geo_block: boolean;
  existing_platforms: string;
  login_emails: string;
  id_document: UploadedFile | null;
  verification_selfie: UploadedFile | null;
  photos: UploadedFile[];
  videos: UploadedFile[];
  scripts_reviewed: boolean;
  first_shift_date: string;
  first_shift_time: string;
  created_at: string;
  updated_at: string;
}

export type ModelOnboardingPatch = Partial<
  Omit<ModelOnboardingState, 'id' | 'creator_id' | 'created_at' | 'updated_at'>
>;

export function blankSandboxState(): ModelOnboardingState {
  const now = new Date().toISOString();
  return {
    id: 'sandbox',
    creator_id: SANDBOX_CREATOR_ID,
    setup_path: '',
    stage_name: '',
    handle: '',
    country: '',
    geo_block: false,
    existing_platforms: '',
    login_emails: '',
    id_document: null,
    verification_selfie: null,
    photos: [],
    videos: [],
    scripts_reviewed: false,
    first_shift_date: '',
    first_shift_time: '',
    created_at: now,
    updated_at: now,
  };
}

// In-memory state for the sandbox preview — intentionally never persisted.
let sandboxState: ModelOnboardingState | null = null;

export async function loadModelOnboarding(creatorId: string): Promise<ModelOnboardingState | null> {
  if (creatorId === SANDBOX_CREATOR_ID) return sandboxState;
  const { data, error } = await supabase
    .from('model_onboarding')
    .select('*')
    .eq('creator_id', creatorId)
    .maybeSingle();
  if (error || !data) return null;
  return data as ModelOnboardingState;
}

export async function ensureModelOnboarding(creatorId: string): Promise<ModelOnboardingState | null> {
  if (creatorId === SANDBOX_CREATOR_ID) {
    if (!sandboxState) sandboxState = blankSandboxState();
    return sandboxState;
  }
  const existing = await loadModelOnboarding(creatorId);
  if (existing) return existing;
  const { data, error } = await supabase
    .from('model_onboarding')
    .insert({ creator_id: creatorId })
    .select()
    .single();
  if (error || !data) return null;
  return data as ModelOnboardingState;
}

export async function saveModelOnboarding(
  creatorId: string,
  patch: ModelOnboardingPatch
): Promise<ModelOnboardingState | null> {
  if (creatorId === SANDBOX_CREATOR_ID) {
    if (!sandboxState) sandboxState = blankSandboxState();
    sandboxState = { ...sandboxState, ...patch, updated_at: new Date().toISOString() };
    return sandboxState;
  }
  const { data, error } = await supabase
    .from('model_onboarding')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('creator_id', creatorId)
    .select()
    .single();
  if (error || !data) return null;
  return data as ModelOnboardingState;
}

export const MAX_SETUP_FILE_BYTES = 25 * 1024 * 1024;

export async function readSetupFile(file: File): Promise<UploadedFile> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return {
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    content: btoa(binary),
  };
}

export function fmtFileSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function fmtSetupDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return date;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function fmtSetupTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  if (!h && !m) return time;
  const hour = h || 0;
  const suffix = hour < 12 ? 'AM' : 'PM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return display + ':' + String(m || 0).padStart(2, '0') + ' ' + suffix;
}

export interface ChecklistStep {
  key: string;
  number: number;
  title: string;
  teaser: string;
  cta: string;
}

export function checklistSteps(setupPath: SetupPath | ''): ChecklistStep[] {
  const accountInfoTeaser =
    setupPath === 'new_accounts'
      ? 'Upload your ID and a quick verification selfie — we handle the rest'
      : setupPath === 'existing_accounts'
        ? 'Enter your existing platform handles and login emails'
        : setupPath === 'hybrid'
          ? 'Upload your ID for new accounts and share your existing handles'
          : 'Choose a setup option above first';

  return [
    {
      key: 'identity',
      number: 1,
      title: 'Preferred Stage Name & Username',
      teaser: 'Pick the name and @handle your fans will know you by',
      cta: 'Save My Name',
    },
    {
      key: 'geo',
      number: 2,
      title: 'Country & Geo-Blocking Privacy',
      teaser: 'Choose your country and optionally block local traffic',
      cta: 'Save Privacy Settings',
    },
    {
      key: 'account_info',
      number: 3,
      title: 'Account Info / ID Verification',
      teaser: accountInfoTeaser,
      cta: 'Save Account Info',
    },
    {
      key: 'photos',
      number: 4,
      title: 'Starter Photos (10–15 Photos)',
      teaser: 'Upload from your phone photo roll — you can add more later',
      cta: 'Done With Photos',
    },
    {
      key: 'videos',
      number: 5,
      title: 'Starter Videos (SFW & NSFW Clips)',
      teaser: 'Upload a few clips — short phone videos are perfect',
      cta: 'Done With Videos',
    },
    {
      key: 'scripts',
      number: 6,
      title: 'Review Your Custom Scripts',
      teaser: 'Read the conversation scripts our team wrote for you',
      cta: "I've Reviewed My Scripts",
    },
    {
      key: 'shift',
      number: 7,
      title: 'Book Your First Shift',
      teaser: 'Pick a date and time for your very first stream',
      cta: 'Confirm My Shift',
    },
  ];
}

export interface StepStatus {
  done: boolean;
  detail: string;
}

export function stepStatus(
  key: string,
  state: ModelOnboardingState | null,
  setupPath: SetupPath | ''
): StepStatus {
  if (!state) return { done: false, detail: '' };
  switch (key) {
    case 'identity': {
      if (state.stage_name.trim() && state.handle.trim())
        return { done: true, detail: state.stage_name + ' · ' + state.handle };
      return { done: false, detail: '' };
    }
    case 'geo': {
      if (!state.country.trim()) return { done: false, detail: '' };
      return {
        done: true,
        detail: state.country + ' · ' + (state.geo_block ? 'Local traffic blocked' : 'Local traffic visible'),
      };
    }
    case 'account_info': {
      if (setupPath === 'existing_accounts') {
        const done = state.existing_platforms.trim() !== '' && state.login_emails.trim() !== '';
        return { done, detail: done ? state.existing_platforms : '' };
      }
      if (setupPath === 'new_accounts' || setupPath === 'hybrid') {
        const done = state.id_document !== null && state.verification_selfie !== null;
        const docs: string[] = [];
        if (state.id_document) docs.push('ID');
        if (state.verification_selfie) docs.push('Selfie');
        if (setupPath === 'hybrid' && state.existing_platforms.trim())
          docs.push('Existing: ' + state.existing_platforms);
        return { done, detail: docs.length > 0 ? docs.join(' + ') : '' };
      }
      return { done: false, detail: '' };
    }
    case 'photos': {
      const count = (state.photos ?? []).length;
      return { done: count > 0, detail: count > 0 ? count + ' photo' + (count === 1 ? '' : 's') + ' uploaded' : '' };
    }
    case 'videos': {
      const count = (state.videos ?? []).length;
      return { done: count > 0, detail: count > 0 ? count + ' video' + (count === 1 ? '' : 's') + ' uploaded' : '' };
    }
    case 'scripts':
      return {
        done: state.scripts_reviewed,
        detail: state.scripts_reviewed ? 'Reviewed' : '',
      };
    case 'shift': {
      if (!state.first_shift_date) return { done: false, detail: '' };
      return {
        done: true,
        detail: fmtSetupDate(state.first_shift_date) + (state.first_shift_time ? ' · ' + fmtSetupTime(state.first_shift_time) : ''),
      };
    }
    default:
      return { done: false, detail: '' };
  }
}

export const PATH_META: Record<SetupPath, { title: string; description: string }> = {
  new_accounts: {
    title: 'I Need Brand New Accounts',
    description: 'We create and verify all your streaming & social accounts for you',
  },
  existing_accounts: {
    title: 'I Already Have Accounts',
    description: 'Connect your existing usernames so our team can manage & grow them',
  },
  hybrid: {
    title: 'Mix of Both (Hybrid)',
    description: 'Keep your existing accounts and let us set up new ones on extra platforms',
  },
};
