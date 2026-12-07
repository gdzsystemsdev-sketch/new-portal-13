import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, CalendarPlus, CircleCheck as CheckCircle2, ChevronDown, Circle, CloudUpload, FileText, CircleHelp as HelpCircle, Loader as Loader2, Trash2, X } from 'lucide-react';
import {
  PATH_META,
  MAX_SETUP_FILE_BYTES,
  blankSandboxState,
  checklistSteps,
  ensureModelOnboarding,
  fmtFileSize,
  readSetupFile,
  saveModelOnboarding,
  stepStatus,
  SETUP_PATHS,
  type ModelOnboardingPatch,
  type ModelOnboardingState,
  type SetupPath,
  type UploadedFile,
} from '@/lib/modelOnboarding';
import { SANDBOX_CREATOR_ID } from '@/lib/creatorStore';
import { useModelPortal } from '@/components/ModelPortalProvider';

const COUNTRIES = [
  'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Spain',
  'Italy', 'Netherlands', 'Sweden', 'Norway', 'Denmark', 'Switzerland', 'Austria', 'Belgium',
  'Ireland', 'Poland', 'Portugal', 'Czech Republic', 'Romania', 'Mexico', 'Brazil',
  'Argentina', 'Colombia', 'Chile', 'Japan', 'South Korea', 'Thailand', 'Philippines',
  'Other / Prefer not to say',
];

const FIELD_CLASS =
  'min-h-[52px] w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3.5 text-base text-white placeholder:text-[#555555] outline-none transition-colors focus:border-[#FF1493]/60';

function SaveError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="mt-3 text-sm text-red-400">{message}</p>;
}

/* ---------- Step 1 card: path selector ---------- */

function PathCard({
  path,
  active,
  onPick,
}: {
  path: SetupPath;
  active: boolean;
  onPick: (path: SetupPath) => void;
}) {
  const meta = PATH_META[path];
  return (
    <button
      onClick={() => onPick(path)}
      className={
        'flex w-full items-center gap-4 rounded-2xl border p-5 text-left transition-colors min-h-[56px] ' +
        (active
          ? 'border-[#FF1493] bg-[#FF1493]/10'
          : 'border-white/10 bg-[#0A0A0A] hover:border-white/25')
      }
    >
      <span
        className={
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ' +
          (active ? 'border-[#FF1493] bg-[#FF1493] text-white' : 'border-white/20 text-transparent')
        }
      >
        <CheckCircle2 size={16} />
      </span>
      <span className="min-w-0">
        <span className="block text-base font-semibold text-white">{meta.title}</span>
        <span className="mt-1 block text-sm leading-snug text-[#888888]">{meta.description}</span>
      </span>
    </button>
  );
}

/* ---------- Upload zone ---------- */

function UploadZone({
  label,
  hint,
  accept,
  multiple,
  files,
  busy,
  onPick,
}: {
  label: string;
  hint: string;
  accept: string;
  multiple: boolean;
  files: UploadedFile[];
  busy: boolean;
  onPick: (files: FileList | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onPick(e.dataTransfer.files);
        }}
        className={
          'flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center transition-colors ' +
          (dragging ? 'border-[#FF1493] bg-[#FF1493]/10' : 'border-white/15 bg-black/40 hover:border-white/30')
        }
      >
        {busy ? (
          <Loader2 size={22} className="animate-spin text-[#FF1493]" />
        ) : (
          <CloudUpload size={22} className="text-[#FF1493]" />
        )}
        <p className="text-sm font-medium text-white">{label}</p>
        <p className="text-xs text-[#888888]">{hint}</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            onPick(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((file, index) => (
            <li
              key={file.name + index}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111111] px-4 py-3"
            >
              <span className="flex min-w-0 items-center gap-2">
                <FileText size={15} className="shrink-0 text-[#FF1493]" />
                <span className="truncate text-sm text-white">{file.name}</span>
                <span className="shrink-0 text-xs text-[#666666]">{fmtFileSize(file.size)}</span>
              </span>
              <CheckCircle2 size={17} className="shrink-0 text-emerald-400" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Step modal shell ---------- */

function StepModal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0A0A0A] p-6 pb-10 shadow-2xl sm:max-w-md sm:rounded-3xl sm:pb-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-white">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#888888]">{subtitle}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-xl p-2.5 text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

/* ---------- The page ---------- */

export default function ModelOnboarding() {
  const { creatorId, onOpenMeetings } = useModelPortal();

  const [state, setState] = useState<ModelOnboardingState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [openStep, setOpenStep] = useState<string | null>(null);
  const [savingStep, setSavingStep] = useState(false);
  const [readingFiles, setReadingFiles] = useState(false);

  // Per-step local drafts
  const [stageName, setStageName] = useState('');
  const [handle, setHandle] = useState('');
  const [country, setCountry] = useState('');
  const [geoBlock, setGeoBlock] = useState(false);
  const [existingPlatforms, setExistingPlatforms] = useState('');
  const [loginEmails, setLoginEmails] = useState('');
  const [idDoc, setIdDoc] = useState<UploadedFile | null>(null);
  const [selfie, setSelfie] = useState<UploadedFile | null>(null);
  const [photos, setPhotos] = useState<UploadedFile[]>([]);
  const [videos, setVideos] = useState<UploadedFile[]>([]);
  const [shiftDate, setShiftDate] = useState('');
  const [shiftTime, setShiftTime] = useState('');

  // No creator selected falls back to the built-in sandbox model so the page
  // is always usable; sandbox state is kept in memory, never persisted.
  const effectiveCreatorId = creatorId ?? SANDBOX_CREATOR_ID;

  const load = useCallback(async () => {
    setLoading(true);
    const saved = await ensureModelOnboarding(effectiveCreatorId);
    setState(saved ?? blankSandboxState());
    setLoading(false);
  }, [effectiveCreatorId]);

  useEffect(() => {
    load();
  }, [load]);

  const hydrateDrafts = (s: ModelOnboardingState | null) => {
    setStageName(s?.stage_name ?? '');
    setHandle(s?.handle ?? '');
    setCountry(s?.country ?? '');
    setGeoBlock(s?.geo_block ?? false);
    setExistingPlatforms(s?.existing_platforms ?? '');
    setLoginEmails(s?.login_emails ?? '');
    setIdDoc(s?.id_document ?? null);
    setSelfie(s?.verification_selfie ?? null);
    setPhotos(s?.photos ?? []);
    setVideos(s?.videos ?? []);
    setShiftDate(s?.first_shift_date ?? '');
    setShiftTime(s?.first_shift_time ?? '');
  };

  const save = async (patch: ModelOnboardingPatch): Promise<boolean> => {
    setSaveError(null);
    const saved = await saveModelOnboarding(effectiveCreatorId, patch);
    if (!saved) {
      setSaveError('Could not save. Check your connection and try again.');
      return false;
    }
    setState(saved);
    return true;
  };

  const steps = useMemo(() => checklistSteps(state?.setup_path ?? ''), [state?.setup_path]);
  const statuses = useMemo(
    () => steps.map((s) => stepStatus(s.key, state, state?.setup_path ?? '')),
    [steps, state]
  );
  const doneCount = statuses.filter((s) => s.done).length;
  const pct = steps.length === 0 ? 0 : Math.round((doneCount / steps.length) * 100);

  const openDraft = (key: string) => {
    hydrateDrafts(state);
    setSaveError(null);
    setOpenStep(key);
  };

  const commit = async (patch: ModelOnboardingPatch, closeAfter: boolean) => {
    setSavingStep(true);
    const ok = await save(patch);
    setSavingStep(false);
    if (ok && closeAfter) setOpenStep(null);
    return ok;
  };

  const acceptFiles = async (
    incoming: FileList | null,
    multiple: boolean,
    onDone: (files: UploadedFile[]) => void,
    current: UploadedFile[]
  ) => {
    if (!incoming || incoming.length === 0) return;
    setSaveError(null);
    setReadingFiles(true);
    const picked: UploadedFile[] = [];
    const list = multiple ? Array.from(incoming) : [incoming[0]];
    for (const file of list) {
      if (file.size > MAX_SETUP_FILE_BYTES) {
        setSaveError(file.name + ' is larger than 25 MB. Please pick a smaller file.');
        continue;
      }
      try {
        picked.push(await readSetupFile(file));
      } catch {
        setSaveError('Could not read ' + file.name + '. Please try again.');
      }
    }
    setReadingFiles(false);
    if (picked.length > 0) onDone(multiple ? [...current, ...picked] : picked);
  };

  /* ---------- Loading ---------- */

  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-3xl border border-white/10 bg-[#0A0A0A]">
        <Loader2 size={22} className="animate-spin text-[#888888]" />
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-3xl border border-white/10 bg-[#0A0A0A] p-10 text-center">
        <p className="text-base text-[#888888]">Could not load your setup. Please refresh the page.</p>
      </div>
    );
  }

  const stepSubtitle = (key: string): string => {
    switch (key) {
      case 'identity':
        return 'This is how fans will find you. You can change it later, but picking one you love makes everything easier.';
      case 'geo':
        return 'Tell us where you are based. If you want extra privacy, you can block your local region from seeing your streams.';
      case 'account_info':
        if (state.setup_path === 'new_accounts')
          return 'Because we are building your brand-new accounts, we need to verify who you are. Upload a clear photo of your ID and a quick selfie holding it.';
        if (state.setup_path === 'existing_accounts')
          return 'Share the platforms you already use and the login emails for each, so our team can connect and manage them with you.';
        return 'Upload your ID and selfie for the new accounts we will create, and share the handles and login emails of accounts you already have.';
      case 'photos':
        return 'Upload 10–15 of your best photos. These are used to build your profiles. Phone photos are perfect — just make sure the lighting is good.';
      case 'videos':
        return 'Upload a few short clips, both safe-for-work and NSFW. These help our team set up and promote your profiles.';
      case 'scripts':
        return 'Our team wrote custom conversation scripts for your chats. Give them a read so you know the tone we use with fans.';
      case 'shift':
        return 'Pick a date and a start time for your first stream. Our team will be there to support you the whole way.';
      default:
        return '';
    }
  };

  const openStepDef = steps.find((s) => s.key === openStep) ?? null;

  return (
    <div className="mx-auto max-w-xl space-y-8">
      {/* Welcome & progress */}
      <section className="rounded-3xl border border-white/10 bg-[#0A0A0A] p-6 sm:p-8">
        <h1 className="text-[26px] font-bold leading-tight text-white sm:text-[28px]">
          Welcome to Mini Cookies!
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#888888]">
          Complete your quick setup checklist below so we can launch your accounts.
        </p>
        <div className="mt-6 flex items-end justify-between">
          <span className="text-lg font-bold text-white">{pct}% Complete</span>
          <span className="text-sm text-[#888888]">
            {doneCount} of {steps.length} steps done
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#FF1493] transition-all duration-500"
            style={{ width: pct + '%' }}
          />
        </div>
      </section>

      {/* Step 1: path selector */}
      <section>
        <h2 className="text-xl font-bold text-white">Step 1: Choose Your Account Setup</h2>
        <div className="mt-4 space-y-4">
          {SETUP_PATHS.map((path) => (
            <PathCard
              key={path}
              path={path}
              active={state.setup_path === path}
              onPick={(next) => commit({ setup_path: next }, false)}
            />
          ))}
        </div>
        {saveError && <SaveError message={saveError} />}
      </section>

      {/* Step 2: checklist */}
      <section>
        <h2 className="text-xl font-bold text-white">Step 2: Your Setup Checklist</h2>
        <p className="mt-2 text-sm text-[#888888]">
          Tap a step, fill in the simple form, and it turns green. Take your time.
        </p>
        <div className="mt-4 space-y-4">
          {steps.map((step, index) => {
            const status = statuses[index];
            return (
              <button
                key={step.key}
                onClick={() => openDraft(step.key)}
                className={
                  'flex w-full items-center gap-4 rounded-2xl border p-5 text-left transition-colors min-h-[56px] ' +
                  (status.done
                    ? 'border-emerald-400/40 bg-emerald-400/5'
                    : 'border-white/10 bg-[#0A0A0A] hover:border-[#FF1493]/50')
                }
              >
                {status.done ? (
                  <CheckCircle2 size={26} className="shrink-0 text-emerald-400" />
                ) : (
                  <Circle size={26} className="shrink-0 text-[#555555]" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold text-white">
                    {step.number}. {step.title}
                  </span>
                  {status.done ? (
                    <span className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-emerald-300">
                      <BadgeCheck size={14} />
                      {status.detail}
                    </span>
                  ) : (
                    <span className="mt-1.5 block text-sm leading-snug text-[#888888]">
                      {step.teaser}
                    </span>
                  )}
                </span>
                <span
                  className={
                    'shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium ' +
                    (status.done
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                      : 'border-[#FF1493]/40 bg-[#FF1493]/10 text-[#FF1493]')
                  }
                >
                  {status.done ? 'Done' : 'Pending'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Help card */}
      <section className="rounded-3xl border border-white/10 bg-[#0A0A0A] p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF1493]/15 text-[#FF1493]">
            <HelpCircle size={22} />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-white">Stuck or have a question?</h2>
            <p className="mt-2 text-base leading-relaxed text-[#888888]">
              That is completely normal. Book a quick call with your manager and we will walk you
              through anything, step by step.
            </p>
            <button
              onClick={onOpenMeetings}
              className="mt-5 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90"
            >
              <CalendarPlus size={18} />
              Talk to My Manager
            </button>
          </div>
        </div>
      </section>

      {/* Step modals */}
      {openStepDef && (
        <StepModal
          title={openStepDef.number + '. ' + openStepDef.title}
          subtitle={stepSubtitle(openStepDef.key)}
          onClose={() => setOpenStep(null)}
        >
          {/* 1 — Identity */}
          {openStepDef.key === 'identity' && (
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-base font-semibold text-[#888888]">Stage Name</label>
                <input
                  className={FIELD_CLASS}
                  placeholder="e.g. Sara"
                  value={stageName}
                  onChange={(e) => setStageName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-2 block text-base font-semibold text-[#888888]">Username</label>
                <div className="flex items-center rounded-xl border border-white/10 bg-black/50 focus-within:border-[#FF1493]/60">
                  <span className="pl-4 text-base text-[#888888]">@</span>
                  <input
                    className="min-h-[52px] w-full bg-transparent px-2 py-3.5 text-base text-white placeholder:text-[#555555] outline-none"
                    placeholder="sara_baby"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                  />
                </div>
              </div>
              <button
                onClick={() =>
                  commit(
                    { stage_name: stageName.trim(), handle: handle.trim() ? '@' + handle.trim().replace(/^@+/, '') : '' },
                    true
                  )
                }
                disabled={savingStep || !stageName.trim() || !handle.trim()}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {savingStep && <Loader2 size={16} className="animate-spin" />}
                Save My Name
              </button>
            </div>
          )}

          {/* 2 — Geo */}
          {openStepDef.key === 'geo' && (
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-base font-semibold text-[#888888]">
                  Country / Region
                </label>
                <div className="relative">
                  <select
                    className={FIELD_CLASS + ' appearance-none pr-10'}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  >
                    <option value="" className="bg-[#111111]">
                      Select your country
                    </option>
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c} className="bg-[#111111]">
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#888888]"
                  />
                </div>
              </div>
              <button
                onClick={() => setGeoBlock((prev) => !prev)}
                className={
                  'flex min-h-[56px] w-full items-center justify-between rounded-xl border px-5 py-3.5 text-left transition-colors ' +
                  (geoBlock
                    ? 'border-[#FF1493] bg-[#FF1493]/10'
                    : 'border-white/10 bg-black/40 hover:border-white/25')
                }
              >
                <span>
                  <span className="block text-base font-semibold text-white">
                    Block my local region
                  </span>
                  <span className="mt-0.5 block text-sm text-[#888888]">
                    People near you will not see your streams
                  </span>
                </span>
                <span
                  className={
                    'flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ' +
                    (geoBlock ? 'justify-end bg-[#FF1493]' : 'justify-start bg-white/15')
                  }
                >
                  <span className="h-5 w-5 rounded-full bg-white" />
                </span>
              </button>
              <button
                onClick={() => commit({ country, geo_block: geoBlock }, true)}
                disabled={savingStep || !country}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {savingStep && <Loader2 size={16} className="animate-spin" />}
                Save Privacy Settings
              </button>
            </div>
          )}

          {/* 3 — Account info / ID verification */}
          {openStepDef.key === 'account_info' && state.setup_path === '' && (
            <div className="text-center">
              <p className="text-base leading-relaxed text-[#888888]">
                Choose a setup option in Step 1 first, then come back here.
              </p>
              <button
                onClick={() => setOpenStep(null)}
                className="mt-6 flex min-h-[56px] w-full items-center justify-center rounded-xl border border-white/10 bg-[#111111] px-6 text-base font-semibold text-white transition-colors hover:border-white/25"
              >
                Got It
              </button>
            </div>
          )}

          {openStepDef.key === 'account_info' &&
            (state.setup_path === 'new_accounts' || state.setup_path === 'hybrid') && (
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-base font-semibold text-[#888888]">
                    Photo of your ID / Passport
                  </label>
                  <UploadZone
                    label={idDoc ? idDoc.name : 'Upload your ID'}
                    hint="A clear photo of your government ID or passport"
                    accept="image/*,application/pdf"
                    multiple={false}
                    files={idDoc ? [idDoc] : []}
                    busy={readingFiles}
                    onPick={(files) => acceptFiles(files, false, (f) => setIdDoc(f[0]), [])}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-base font-semibold text-[#888888]">
                    Verification Selfie
                  </label>
                  <UploadZone
                    label={selfie ? selfie.name : 'Upload your selfie'}
                    hint="A quick selfie holding your ID next to your face"
                    accept="image/*"
                    multiple={false}
                    files={selfie ? [selfie] : []}
                    busy={readingFiles}
                    onPick={(files) => acceptFiles(files, false, (f) => setSelfie(f[0]), [])}
                  />
                </div>
                {state.setup_path === 'hybrid' && (
                  <div>
                    <label className="mb-2 block text-base font-semibold text-[#888888]">
                      Existing platform handles (optional)
                    </label>
                    <textarea
                      className={FIELD_CLASS + ' min-h-[96px] resize-y'}
                      placeholder="e.g. @sara on Chaturbate, @saraX on Telegram"
                      value={existingPlatforms}
                      onChange={(e) => setExistingPlatforms(e.target.value)}
                    />
                  </div>
                )}
                <button
                  onClick={() =>
                    commit(
                      {
                        id_document: idDoc,
                        verification_selfie: selfie,
                        ...(state.setup_path === 'hybrid' ? { existing_platforms: existingPlatforms.trim() } : {}),
                      },
                      true
                    )
                  }
                  disabled={savingStep || readingFiles || !idDoc || !selfie}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingStep && <Loader2 size={16} className="animate-spin" />}
                  Save Account Info
                </button>
              </div>
            )}

          {openStepDef.key === 'account_info' && state.setup_path === 'existing_accounts' && (
            <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-base font-semibold text-[#888888]">
                    Your existing platform handles
                  </label>
                  <textarea
                    className={FIELD_CLASS + ' min-h-[110px] resize-y'}
                    placeholder={'e.g. Stripchat: @sara\nChaturbate: @sara_baby'}
                    value={existingPlatforms}
                    onChange={(e) => setExistingPlatforms(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-base font-semibold text-[#888888]">
                    Login emails for each platform
                  </label>
                  <textarea
                    className={FIELD_CLASS + ' min-h-[96px] resize-y'}
                    placeholder={'e.g. sara@example.com (Stripchat)\nsara.baby@example.com (Chaturbate)'}
                    value={loginEmails}
                    onChange={(e) => setLoginEmails(e.target.value)}
                  />
                </div>
                <button
                  onClick={() =>
                    commit(
                      { existing_platforms: existingPlatforms.trim(), login_emails: loginEmails.trim() },
                      true
                    )
                  }
                  disabled={savingStep || !existingPlatforms.trim() || !loginEmails.trim()}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingStep && <Loader2 size={16} className="animate-spin" />}
                  Save Account Info
                </button>
              </div>
            )}

          {/* 4 — Photos */}
          {openStepDef.key === 'photos' && (
            <div className="space-y-5">
              <UploadZone
                label="Upload starter photos"
                hint="Pick 10–15 photos from your phone — multiple selection supported"
                accept="image/*"
                multiple
                files={photos}
                busy={readingFiles}
                onPick={(files) => acceptFiles(files, true, (f) => setPhotos((prev) => [...prev, ...f]), photos)}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-[#888888]">
                  {photos.length} photo{photos.length === 1 ? '' : 's'} ready
                </span>
                {photos.length > 0 && (
                  <button
                    onClick={() => setPhotos((prev) => prev.slice(0, -1))}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111111] px-4 py-2.5 text-sm text-[#888888] transition-colors hover:text-white"
                  >
                    <Trash2 size={14} />
                    Remove Last
                  </button>
                )}
              </div>
              <button
                onClick={() => commit({ photos }, true)}
                disabled={savingStep || readingFiles || photos.length === 0}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {savingStep && <Loader2 size={16} className="animate-spin" />}
                Done With Photos
              </button>
            </div>
          )}

          {/* 5 — Videos */}
          {openStepDef.key === 'videos' && (
            <div className="space-y-5">
              <UploadZone
                label="Upload starter videos"
                hint="A few short clips, SFW and NSFW — up to 25 MB each"
                accept="video/*"
                multiple
                files={videos}
                busy={readingFiles}
                onPick={(files) => acceptFiles(files, true, (f) => setVideos((prev) => [...prev, ...f]), videos)}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-[#888888]">
                  {videos.length} video{videos.length === 1 ? '' : 's'} ready
                </span>
                {videos.length > 0 && (
                  <button
                    onClick={() => setVideos((prev) => prev.slice(0, -1))}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111111] px-4 py-2.5 text-sm text-[#888888] transition-colors hover:text-white"
                  >
                    <Trash2 size={14} />
                    Remove Last
                  </button>
                )}
              </div>
              <button
                onClick={() => commit({ videos }, true)}
                disabled={savingStep || readingFiles || videos.length === 0}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {savingStep && <Loader2 size={16} className="animate-spin" />}
                Done With Videos
              </button>
            </div>
          )}

          {/* 6 — Scripts */}
          {openStepDef.key === 'scripts' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-white/10 bg-[#111111] p-5">
                <div className="flex items-center gap-2">
                  <FileText size={17} className="text-[#FF1493]" />
                  <p className="text-base font-semibold text-white">Custom Chat Scripts</p>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#888888]">
                  Your scripts are in your Resource Library. Open the Library from the menu, read the
                  scripts our team prepared, and come back to confirm below.
                </p>
              </div>
              <button
                onClick={() => commit({ scripts_reviewed: !state.scripts_reviewed }, !state.scripts_reviewed)}
                disabled={savingStep}
                className={
                  'flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 ' +
                  (state.scripts_reviewed
                    ? 'border border-white/10 bg-[#111111] text-white'
                    : 'bg-[#FF1493] text-white')
                }
              >
                {savingStep && <Loader2 size={16} className="animate-spin" />}
                {state.scripts_reviewed ? 'Undo Review Confirmation' : "I've Reviewed My Scripts"}
              </button>
            </div>
          )}

          {/* 7 — First shift */}
          {openStepDef.key === 'shift' && (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-base font-semibold text-[#888888]">
                  Preferred date
                </label>
                <input
                  type="date"
                  className={FIELD_CLASS}
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-2 block text-base font-semibold text-[#888888]">
                  Start time
                </label>
                <input
                  type="time"
                  className={FIELD_CLASS}
                  value={shiftTime}
                  onChange={(e) => setShiftTime(e.target.value)}
                />
              </div>
              <button
                onClick={() =>
                  commit({ first_shift_date: shiftDate, first_shift_time: shiftTime }, true)
                }
                disabled={savingStep || !shiftDate}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CalendarPlus size={17} />
                {savingStep && <Loader2 size={16} className="animate-spin" />}
                Confirm My Shift
              </button>
            </div>
          )}

          {openStepDef.key !== 'identity' && <SaveError message={saveError} />}
        </StepModal>
      )}
    </div>
  );
}
