import { useEffect, useState } from 'react';
import { CalendarRange, ChevronDown, UserRound, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { supabase, type Creator } from '@/lib/supabase';
import { NAV_ITEMS } from '@/lib/pages';
import { MODEL_PAGES } from '@/lib/modelPages';
import { SANDBOX_CREATOR_ID } from '@/lib/creatorStore';
import type { PortalRole } from '@/components/TopNav';

interface NavDrawerProps {
  open: boolean;
  role: PortalRole;
  onClose: () => void;
  onOpenMeetings: () => void;
  modelCreatorId: string | null;
  onModelCreatorChange: (creatorId: string | null) => void;
}

const pillClass =
  'w-full appearance-none rounded-lg border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#FF1493]/60';

export default function NavDrawer({
  open,
  role,
  onClose,
  onOpenMeetings,
  modelCreatorId,
  onModelCreatorChange,
}: NavDrawerProps) {
  const [creators, setCreators] = useState<Creator[]>([]);

  useEffect(() => {
    if (!open || creators.length > 0) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('creators')
        .select('*')
        .order('created_at', { ascending: true });
      if (!cancelled) setCreators(data ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, creators.length]);

  if (!open) return null;

  const items = role === 'admin' ? NAV_ITEMS : MODEL_PAGES;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className="absolute left-0 top-0 flex h-full w-72 flex-col border-r border-white/10 bg-[#0A0A0A] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <span className="text-lg font-semibold tracking-tight text-white">
            Mini Cookies<span className="text-[#FF1493]">.</span>
          </span>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-2 text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {role === 'model' && (
          <div className="border-b border-white/10 px-4 py-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-[#666666]">
              <UserRound size={11} />
              Viewing as
            </p>
            <div className="relative">
              <select
                className={pillClass + ' pr-8' + (modelCreatorId ? '' : ' text-[#888888]')}
                value={modelCreatorId ?? ''}
                onChange={(e) => onModelCreatorChange(e.target.value || null)}
              >
                <option value="" className="bg-[#111111]">
                  Guest (no creator selected)
                </option>
                <option value={SANDBOX_CREATOR_ID} className="bg-[#111111]">
                  Sandbox Model (preview, nothing saved)
                </option>
                {creators.map((creator) => (
                  <option key={creator.id} value={creator.id} className="bg-[#111111] text-white">
                    {creator.display_name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#888888]"
              />
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ' +
                      (isActive
                        ? 'bg-[#FF1493]/15 font-medium text-[#FF1493]'
                        : 'text-[#888888] hover:bg-white/5 hover:text-white')
                    }
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    {item.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>

          <div className="my-3 border-t border-white/10" />

          <button
            onClick={() => {
              onClose();
              onOpenMeetings();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
          >
            <CalendarRange size={16} strokeWidth={1.8} className="text-[#FF1493]" />
            Meetings
          </button>
        </nav>
      </aside>
    </div>
  );
}
